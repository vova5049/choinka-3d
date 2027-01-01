#include "driver/gpio.h"
#include "esp_log.h"
#include "driver/usb_serial_jtag.h"
#include "esp_netif_sntp.h"
#include "esp_timer.h"
#include "esp_wifi.h"
#include "ha.h"
#include "led_strip.h"
#include "nvs_flash.h"
#include "render.h"
#include "movie.h"
#include "budget.h"
#include "control.h"
#include "esp_app_desc.h"
#include "esp_mac.h"
#include "esp_ota_ops.h"
#include "esp_rom_crc.h"
#include "esp_system.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static nvs_handle_t store;
static Scene scene, next_scene;
static unsigned map_leds; // diody w zapisanej mapie, 0 = mapa domyślna
static Movie movie;
static Light state = {1, 110, 0};
static SemaphoreHandle_t lock;
static led_strip_handle_t strip;
static int bit, inv, count, scan_first, scan_size;
static int64_t until, effect_start;
typedef struct {
  char ssid[33], wifi[65], old_password[97]; // hasło MQTT z wersji do 2.4.4
} Network;
static Network net;
typedef struct {
  char uri[128], user[33], id[33], password[97];
  uint32_t ca; // suma certyfikatu CA, z którym zapisano adres
} Broker;
static Broker broker;
static char broker_ca[2048];
static SemaphoreHandle_t commands;
static esp_netif_t *station;
static uint16_t idle_ma;
static uint8_t front;
static bool leds_saved; // długość taśmy zapisana przez Auto 1 A
static RGB pixels[MAX_LED];
static uint8_t gain[MAX_LED];
static unsigned last_pwm,lit,frames;
static _Atomic bool web_ready;
static _Atomic bool have_ip;
static _Atomic int clock_ready;
static char line[5200];

void tree_set(int on, int brightness, int effect) {
  xSemaphoreTake(lock, portMAX_DELAY);
  if (on >= 0)
    state.on = !!on;
  if (brightness >= 0 && brightness <= 255)
    state.level = brightness;
  if ((effect >= 0 && effect < TREE_EFFECT_COUNT) || (on == 1 && !state.on))
    effect_start = esp_timer_get_time();
  if (effect >= 0 && effect < TREE_EFFECT_COUNT)
    state.effect = effect;
  ha_state(state.on, state.level, state.effect);
  xSemaphoreGive(lock);
}

static void wifi_event(void *arg, esp_event_base_t base, int32_t id,
                       void *data) {
  if (base==IP_EVENT) { have_ip=true; return; }
  if (id == WIFI_EVENT_STA_START || id == WIFI_EVENT_STA_DISCONNECTED) {
    have_ip=false;
    esp_wifi_connect();
  }
}
static void network(void *arg) {
  // XIAO ESP32-C6: wybierz wbudowaną antenę ceramiczną.
  gpio_set_direction(GPIO_NUM_3, GPIO_MODE_OUTPUT);
  gpio_set_level(GPIO_NUM_3, 0);
  vTaskDelay(pdMS_TO_TICKS(100));
  gpio_set_direction(GPIO_NUM_14, GPIO_MODE_OUTPUT);
  gpio_set_level(GPIO_NUM_14, 0);
  ESP_ERROR_CHECK(esp_netif_init());
  ESP_ERROR_CHECK(esp_event_loop_create_default());
  station=esp_netif_create_default_wifi_sta();
  esp_netif_set_hostname(station,"choinka");
  wifi_init_config_t init = WIFI_INIT_CONFIG_DEFAULT();
  ESP_ERROR_CHECK(esp_wifi_init(&init));
  ESP_ERROR_CHECK(esp_wifi_set_storage(WIFI_STORAGE_RAM));
  ESP_ERROR_CHECK(esp_event_handler_register(WIFI_EVENT, ESP_EVENT_ANY_ID,
                                             wifi_event, NULL));
  ESP_ERROR_CHECK(esp_event_handler_register(IP_EVENT, IP_EVENT_STA_GOT_IP,
                                             wifi_event, NULL));
  wifi_config_t cfg = {0};
  cfg.sta.threshold.authmode=WIFI_AUTH_WPA2_PSK;
  memcpy(cfg.sta.ssid, net.ssid, sizeof cfg.sta.ssid);
  memcpy(cfg.sta.password, net.wifi, sizeof cfg.sta.password);
  ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_STA));
  ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_STA, &cfg));
  ESP_ERROR_CHECK(esp_wifi_start());
  // Uśpienie radia dawało około 400 ms opóźnienia. Film i skan wymagają szybkich odpowiedzi.
  ESP_ERROR_CHECK(esp_wifi_set_ps(WIFI_PS_NONE));
  while (!have_ip) vTaskDelay(pdMS_TO_TICKS(250));
  web_ready=control_start(store);
  esp_sntp_config_t ntp = ESP_NETIF_SNTP_DEFAULT_CONFIG("pool.ntp.org");
  ESP_ERROR_CHECK(esp_netif_sntp_init(&ntp));
  while (esp_netif_sntp_sync_wait(pdMS_TO_TICKS(30000)) != ESP_OK) {
  }
  clock_ready = 1;
  if (broker.uri[0]) ha_start(broker.uri, broker.user, broker.password, broker_ca, broker.id);
  vTaskDelete(NULL);
}
static bool save(const char *key, const void *data, size_t size) {
  return nvs_set_blob(store, key, data, size) == ESP_OK &&
         nvs_commit(store) == ESP_OK;
}
static bool hexread(const char *s, void *out, size_t len) {
  if (!s || strlen(s) != 2 * len)
    return false;
  const char *digits = "0123456789abcdef";
  for (size_t i = 0; i < len; i++) {
    const char *a = strchr(digits, s[2 * i]), *b = strchr(digits, s[2 * i + 1]);
    if (!a || !b)
      return false;
    ((uint8_t *)out)[i] = (a - digits) * 16 + (b - digits);
  }
  return true;
}
static bool field(char *s, char *dst, size_t cap) {
  return s && strlen(s) >= 2 && strlen(s) < 2 * cap &&
         hexread(s, dst, strlen(s) / 2);
}
static uint32_t map_id(void) { return esp_rom_crc32_le(scene.n,scene.xyz[0],3*scene.n); }
static uint32_t text_id(const char *s) { return esp_rom_crc32_le(0,(const uint8_t*)s,strlen(s)); }
static void read_network(Network *out) {
  size_t size=sizeof *out;
  if(nvs_get_blob(store,"net",out,&size)!=ESP_OK || size!=sizeof *out)*out=(Network){0};
}
// Wersje do 2.4.4 trzymały hasło MQTT przy ustawieniach Wi-Fi.
static void read_broker(Broker *out) {
  size_t size=sizeof *out;
  *out=(Broker){0};
  esp_err_t e=nvs_get_blob(store,"broker",out,&size);
  if(e==ESP_OK && size==sizeof *out)return;
  if(e!=ESP_OK || size!=offsetof(Broker,password)){
    *out=(Broker){0};
    return;
  }
  Network old;
  read_network(&old);
  if(out->user[0])memcpy(out->password,old.old_password,sizeof out->password);
  char ca[sizeof broker_ca]={0};
  size=sizeof ca-1;
  nvs_get_blob(store,"ca",ca,&size);
  out->ca=text_id(ca);
}
static bool command(char *s, char *reply, size_t cap) {
  int n, b, v;
  if (!strncmp(s,"RGB ",4)) {
    if (!movie_decode(&movie,s+4,hexread)) return false;
    bit=-3;
    until=esp_timer_get_time()+800000;
    return true;
  }
  if (!strcmp(s, "STATUS")) {
    wifi_ap_record_t ap;
    int wifi = net.ssid[0] && esp_wifi_sta_get_ap_info(&ap) == ESP_OK;
    esp_netif_ip_info_t ip={0};
    if(have_ip)esp_netif_get_ip_info(station,&ip);
    const esp_app_desc_t *app=esp_app_get_description();
    const uint8_t *id=app->app_elf_sha256;
    snprintf(reply,cap,"@INFO %d %d %d %d %u " IPSTR " %u %u %s %02x%02x%02x%02x %s %u %u",
             !!net.ssid[0], wifi, clock_ready, ha_online(), scene.n,IP2STR(&ip.ip),
             idle_ma,web_ready,app->version,id[0],id[1],id[2],id[3],
             esp_ota_get_running_partition()->label,front,
             leds_saved ? strip_leds : 0);
    return true;
  }
  if(!strcmp(s,"POWER")){
    snprintf(reply,cap,"@POWER %u %u %u %u",budget_ma(idle_ma),last_pwm,lit,frames);
    return true;
  }
  if(!strcmp(s,"FRONT 0") || !strcmp(s,"FRONT 1")){
    uint8_t value=s[6]-'0';
    if(nvs_set_u8(store,"front",value)!=ESP_OK || nvs_commit(store)!=ESP_OK)return false;
    front=value;
    return true;
  }
  // AUTO1A [długość taśmy]
  if(!strcmp(s,"AUTO1A") || !strncmp(s,"AUTO1A ",7)){
    int leds=s[6] ? atoi(s+7) : MAX_LED;
    if(leds<1 || leds>MAX_LED)return false;
    leds=strip_leds_for(leds,map_leds);
    if(nvs_set_u16(store,"leds",leds)!=ESP_OK ||
       nvs_set_u16(store,"idle",AUTO_IDLE)!=ESP_OK || nvs_commit(store)!=ESP_OK)return false;
    strip_leds=leds;
    leds_saved=true;
    idle_ma=AUTO_IDLE;
    return true;
  }
  if(!strncmp(s,"IDLE ",5)){
    char *end;
    long ma=strtol(s+5,&end,10);
    if(end==s+5 || *end || ma<0 || ma>1000)return false;
    uint16_t value=ma;
    if(nvs_set_u16(store,"idle",value)!=ESP_OK || nvs_commit(store)!=ESP_OK)return false;
    idle_ma=value;
    return true;
  }
  if (!strcmp(s, "HELLO"))
    return true;
  if (sscanf(s, "FIND %d", &n) == 1 && n >= 0 && n < MAX_LED) {
    count = n;
    bit = -2;
    until = esp_timer_get_time() + 5000000;
    return true;
  }
  if (!strcmp(s, "END")) {
    until = 0;
    return true;
  }
  // SCAN liczba bit negacja [pierwsza rozmiar]. Bit dotyczy numeru w grupie.
  int first = 0, size = 0;
  int got = sscanf(s, "SCAN %d %d %d %d %d", &n, &b, &v, &first, &size);
  if (got == 3) size = n;
  if ((got == 3 || got == 5) && n > 0 && n <= MAX_LED && b >= -1 && b <= 9 &&
      (v == 0 || v == 1) && first >= 0 && first < n && size > 0 && size <= n) {
    count = n;
    scan_first = first;
    scan_size = size;
    bit = b;
    inv = v;
    until = esp_timer_get_time() + 5000000;
    return true;
  }
  if (sscanf(s, "LIGHT %d %d %d", &n, &b, &v) == 3 && n >= 0 && n <= 1 &&
      b >= 0 && b <= 255 && v >= 0 && v < TREE_EFFECT_COUNT) {
    until = 0;
    tree_set(n, b, v);
    return true;
  }
  bool wide = !strncmp(s,"MAP7 ",5);
  bool timed = wide || !strncmp(s, "MAP6 ", 5);
  bool smooth = timed || !strncmp(s, "MAP5 ", 5);
  bool styled = smooth || !strncmp(s, "MAP4 ", 5);
  bool scroll = styled || !strncmp(s, "MAP3 ", 5);
  bool glyphs = scroll || !strncmp(s, "MAP2 ", 5);
  if (glyphs || !strncmp(s, "MAP ", 4)) {
    char *a = strtok(s + (glyphs ? 5 : 4), " "), *text = strtok(NULL, " ");
    if (!a || !text || strlen(a) % 6 || strlen(text) % 2)
      return false;
    n = strlen(a) / 6;
    uint8_t cols = 5;
    if (scroll) {
      if (text[0] != '0' || (text[1] != '5' && text[1] != '7' && text[1] != '9' && !(wide && (text[1]=='a' || text[1]=='6' || text[1]=='8'))))
        return false;
      cols = text[1]=='a'?10:text[1]-'0';
      text += 2;
    }
    uint8_t gap = 1, style = 0;
    if (styled) {
      if (text[0] < '0' || text[0] > '6' || text[1] < '0' || text[1] > '4')
        return false;
      gap = text[0] - '0';
      style = text[1] - '0';
      text += 2;
    }
    uint8_t mode = 0;
    if (smooth) {
      if (text[0] != '0' || text[1] < '0' || text[1] > '2') return false;
      mode = text[1] - '0';
      text += 2;
    }
    uint8_t speed = 18;
    if (timed) {
      if (!text[0] || !text[1]) return false;
      char field[3] = {text[0],text[1],0};
      if (!hexread(field,&speed,1) || speed<6 || speed>45) return false;
      text += 2;
    }
    uint8_t width=5;
    if(wide) {
      if(!text[0] || !text[1])return false;
      char field[3]={text[0],text[1],0};
      if(!hexread(field,&width,1) || width<5 || width>10)return false;
      text+=2;
    }
    b = strlen(text) / 2;
    if (!n || n > MAX_LED || !b || b > (wide?260:255))
      return false;
    next_scene = (Scene){.n = n, .width = b};
    if (!hexread(a, next_scene.xyz, 3 * n) ||
        !hexread(text, next_scene.columns, b))
      return false;
    if (glyphs) {
      int bytes = b - 10 * cols;
      if (bytes < 5 || bytes > 160 || bytes % 5)
        return false;
      next_scene.columns[WIDTH_INDEX]=width;
      next_scene.columns[SPEED_INDEX] = speed;
      next_scene.columns[MODE_INDEX] = mode;
      next_scene.columns[GAP_INDEX] = gap + 1;
      next_scene.columns[STYLE_INDEX] = style;
      int code=cols==10 ? 3 : cols==6 ? 4 : cols==8 ? 5 : (cols-5)/2;
      next_scene.width = 256 + 64*code + bytes/5;
    }
    // Dłuższa mapa obniża limit Auto jeszcze przed zapisem mapy.
    if(strip_grows(n)){
      if(nvs_set_u16(store,"leds",n)!=ESP_OK || nvs_commit(store)!=ESP_OK)return false;
      strip_leds=n;
    }
    if (!save("scene", &next_scene, sizeof next_scene))
      return false;
    scene = next_scene;
    map_leds=scene.n;
    // Stare wzmocnienie nie pasuje do nowej mapy. Zapis w NVS ma sumę mapy, więc sam traci ważność.
    memset(gain,GAIN_ONE,sizeof gain);
    if(nvs_erase_key(store,"gain")==ESP_OK)nvs_commit(store);
    until = 0;
    return true;
  }
  if (!strncmp(s,"GAIN ",5)) {
    static struct { uint32_t map; uint8_t gain[MAX_LED]; } next;
    size_t len=strlen(s+5);
    if(len!=2u*scene.n || !hexread(s+5,next.gain,scene.n))return false;
    for(unsigned i=0;i<scene.n;i++)if(next.gain[i]<16)return false;
    next.map=map_id();
    if(!save("gain",&next,sizeof next))return false;
    memcpy(gain,next.gain,scene.n);
    return true;
  }
  // NET sieć|- hasło|- hasło MQTT|-. Hasło MQTT zapisuje się razem z adresem brokera.
  if (!strncmp(s, "NET ", 4)) {
    Network tmp;
    Broker mqtt;
    read_network(&tmp);
    read_broker(&mqtt);
    char *ssid=strtok(s+4," "),*wifi=strtok(NULL," "),*pass=strtok(NULL," ");
    if(!ssid || !wifi || !pass)return false;
    if(strcmp(ssid,"-") || strcmp(wifi,"-")){
      memset(tmp.ssid,0,sizeof tmp.ssid);
      memset(tmp.wifi,0,sizeof tmp.wifi);
      if(!field(ssid,tmp.ssid,sizeof tmp.ssid) ||
         !field(wifi,tmp.wifi,sizeof tmp.wifi) || strlen(tmp.wifi)<8)return false;
    }
    if(!tmp.ssid[0])return false;
    if(strcmp(pass,"-")){
      memset(mqtt.password,0,sizeof mqtt.password);
      if(!mqtt.user[0] || !field(pass,mqtt.password,sizeof mqtt.password))return false;
    }
    if(mqtt.uri[0] && !save("broker",&mqtt,sizeof mqtt))return false;
    memset(tmp.old_password,0,sizeof tmp.old_password);
    return save("net", &tmp, sizeof tmp);
  }
  // MQTT adres użytkownik|- identyfikator|- certyfikat CA|- hasło|-  (szesnastkowo). "MQTT -" wyłącza.
  if (!strncmp(s, "MQTT ", 5)) {
    Broker tmp={0},old;
    static char ca[sizeof broker_ca];
    memset(ca,0,sizeof ca);
    read_broker(&old);
    char *uri=strtok(s+5," "),*user=strtok(NULL," "),*id=strtok(NULL," "),*pem=strtok(NULL," "),*pass=strtok(NULL," ");
    if(!uri)return false;
    if(strcmp(uri,"-")){
      if(!user || !id || !pem || !field(uri,tmp.uri,sizeof tmp.uri) ||
         (strncmp(tmp.uri,"mqtt://",7) && strncmp(tmp.uri,"mqtts://",8)) ||
         (strcmp(user,"-") && !field(user,tmp.user,sizeof tmp.user)) ||
         (strcmp(id,"-") && !field(id,tmp.id,sizeof tmp.id)) ||
         (strcmp(pem,"-") && !field(pem,ca,sizeof ca)))return false;
      if(!strncmp(tmp.uri,"mqtts://",8) && !ca[0])return false;
      if(tmp.user[0]){
        if(pass && strcmp(pass,"-")){
          if(!field(pass,tmp.password,sizeof tmp.password))return false;
        }else{
          // Zapisane hasło zostaje tylko przy tym samym adresie i użytkowniku.
          if(strcmp(tmp.uri,old.uri) || strcmp(tmp.user,old.user))return false;
          memcpy(tmp.password,old.password,sizeof tmp.password);
        }
      }
      if(!tmp.id[0]){
        uint8_t mac[6];
        esp_read_mac(mac,ESP_MAC_WIFI_STA);
        snprintf(tmp.id,sizeof tmp.id,"choinka_%02x%02x%02x",mac[3],mac[4],mac[5]);
      }
      for(char *c=tmp.id;*c;c++)
        if(!((*c>='a'&&*c<='z')||(*c>='0'&&*c<='9')||*c=='_'))return false;
    }
    // Adres, użytkownik, hasło i suma CA to jeden zapis. Po przerwie suma się nie zgadza i MQTT nie startuje.
    tmp.ca=text_id(ca);
    return save("ca",ca,strlen(ca)+1) && save("broker",&tmp,sizeof tmp);
  }
  return false;
}
// Hasło i certyfikat panelu. Tylko przez USB, czyli z dostępem do płytki.
static bool panel_access(char *s) {
  static char value[1200];
  const char *keys[]={"auth","cert","key"};
  const size_t limits[]={96,1200,600};
  char *part=strtok(s+6," ");
  for(int i=0;i<3;i++,part=strtok(NULL," ")){
    memset(value,0,sizeof value);
    if(!field(part,value,limits[i]) || nvs_set_str(store,keys[i],value)!=ESP_OK)return false;
  }
  memset(value,0,sizeof value);
  return nvs_commit(store)==ESP_OK;
}
bool execute_command(char *s,char *reply,size_t cap){
  xSemaphoreTake(commands,portMAX_DELAY);
  bool ok=command(s,reply,cap);
  xSemaphoreGive(commands);
  return ok;
}
static void frame(void) {
  xSemaphoreTake(commands,portMAX_DELAY);
  int64_t now = esp_timer_get_time();
  xSemaphoreTake(lock, portMAX_DELAY);
  Light l = state;
  int64_t start = effect_start;
  xSemaphoreGive(lock);
  int64_t elapsed = now > start ? now - start : 0;
  float t = (elapsed % 3600000000LL) * 1e-6f;
  Motion m = motion(l.effect,t);
  uint8_t level = scan_size ? scan_level(scan_size, idle_ma) : 0;
  for (int i = 0; i < MAX_LED; i++) {
    RGB rgb = {0};
    if (now < until) {
      if (bit == -3) {
        rgb=movie_pixel(&movie,i,l);
      } else if (bit == -2) {
        if (i == count)
          rgb = (RGB){50, 50, 50};
      } else {
        int k = i - scan_first;
        if (i < count && k >= 0 && k < scan_size &&
            ((bit < 0 ? 0 : ((k >> bit) & 1)) ^ inv))
          rgb = (RGB){level, level, level};
      }
    } else if (!front || i >= scene.n || facing(scene.xyz[i]))
{
      rgb = frame_pixel(&scene, l, i, t, &m);
      if (m.id >= HEART) rgb = boost(rgb,gain[i]);
    }
    pixels[i]=rgb;
  }
  // Pomiar musi świecić całą taśmą.
  if(front && (now>=until || bit==-3))front_only(pixels,&scene);
  limit_frame(pixels,MAX_LED,idle_ma,now>=until ? (unsigned)(l.level*m.level+.5f) : bit==-3 ? movie.level : 255);
  last_pwm=frame_sum(pixels,MAX_LED);
  lit=0;
  for(unsigned i=0;i<MAX_LED;i++)if(pixels[i].r|pixels[i].g|pixels[i].b)lit++;
  frames++;
  xSemaphoreGive(commands);
  for(unsigned i=0;i<MAX_LED;i++)
    led_strip_set_pixel(strip,i,pixels[i].r,pixels[i].g,pixels[i].b);
  ESP_ERROR_CHECK(led_strip_refresh(strip));
}
void app_main(void) {
  reboot_pending_watch();
  commands=xSemaphoreCreateMutex();
  lock = xSemaphoreCreateMutex();
  ESP_ERROR_CHECK(nvs_flash_init());
  ESP_ERROR_CHECK(nvs_open("tree", NVS_READWRITE, &store));
  size_t size = sizeof scene;
  if (nvs_get_blob(store, "scene", &scene, &size) != ESP_OK ||
      !scene_loaded(&scene,size))
  {
    scene = (Scene){.n=300};
    for(unsigned i=0;i<scene.n;i++){
      float y=(float)i/(scene.n-1), a=y*6.f*6.2831853f;
      float r=.035f+.465f*sqrtf(y);
      scene.xyz[i][0]=255*(.5f+r*sinf(a))+.5f;
      scene.xyz[i][1]=255*y+.5f;
      scene.xyz[i][2]=255*(.5f+r*cosf(a))+.5f;
    }
  }
  else map_leds=scene.n;
  memset(gain,GAIN_ONE,sizeof gain);
  static struct { uint32_t map; uint8_t gain[MAX_LED]; } kept;
  size=sizeof kept;
  if(nvs_get_blob(store,"gain",&kept,&size)==ESP_OK && size==sizeof kept && kept.map==map_id())
    memcpy(gain,kept.gain,scene.n);
  nvs_get_u16(store,"idle",&idle_ma);
  nvs_get_u8(store,"front",&front);
  uint16_t length=MAX_LED;
  if(nvs_get_u16(store,"leds",&length)==ESP_OK && length>0 && length<=MAX_LED){
    strip_leds=strip_leds_for(length,map_leds);
    leds_saved=true;
  }
  read_broker(&broker);
  size=sizeof broker_ca;
  if(nvs_get_blob(store,"ca",broker_ca,&size)!=ESP_OK)broker_ca[0]=0;
  broker_ca[sizeof broker_ca-1]=0;
  if(broker.uri[0] && broker.ca!=text_id(broker_ca))broker=(Broker){0};
  if(idle_ma==AUTO_IDLE)state=(Light){1,40,RINGS};
  led_strip_config_t leds = {.strip_gpio_num = 2,
                             .max_leds = MAX_LED,
                             .led_model = LED_MODEL_WS2812,
                             .color_component_format =
                                 LED_STRIP_COLOR_COMPONENT_FMT_GRB};
  led_strip_rmt_config_t rmt = {.clk_src = RMT_CLK_SRC_DEFAULT,
                                .resolution_hz = 10000000,
                                .mem_block_symbols = 96};
  ESP_ERROR_CHECK(led_strip_new_rmt_device(&leds, &rmt, &strip));
  usb_serial_jtag_driver_config_t usb = {.rx_buffer_size = 8192,
                                         .tx_buffer_size = 512};
  esp_log_level_set("*", ESP_LOG_NONE);
  if (!usb_serial_jtag_is_driver_installed())
    ESP_ERROR_CHECK(usb_serial_jtag_driver_install(&usb));
  tree_set(-1, -1, -1);
  size = sizeof net;
  if (nvs_get_blob(store, "net", &net, &size) == ESP_OK && size == sizeof net)
    xTaskCreate(network, "network", 6144, NULL, 4, NULL);
  size_t pos = 0;
  for (;;) {
    char buf[512];
    int len = usb_serial_jtag_read_bytes(buf, sizeof buf, 1);
    for (int i = 0; i < len; i++) {
      if (buf[i] == '\n') {
        bool ok = false;
        if (pos < sizeof line) {
          line[pos] = 0;
          char info[256]={0};
          if(!strcmp(line,"RESTART")){
            usb_serial_jtag_write_bytes("\n@TREE OK\n",10,pdMS_TO_TICKS(100));
            vTaskDelay(pdMS_TO_TICKS(300));
            esp_restart();
          }
          ok = !strncmp(line,"PANEL ",6) ? panel_access(line) : execute_command(line,info,sizeof info);
          if(info[0]){
            usb_serial_jtag_write_bytes("\n",1,pdMS_TO_TICKS(100));
            usb_serial_jtag_write_bytes(info,strlen(info),pdMS_TO_TICKS(100));
          }
        }
        memset(line, 0, sizeof line);
        pos = 0;
        frame();
        const char *reply = ok ? "\n@TREE OK\n" : "\n@TREE ERR\n";
        usb_serial_jtag_write_bytes(reply, strlen(reply), pdMS_TO_TICKS(100));
      } else if (pos < sizeof line)
        line[pos++] = buf[i];
    }
    if (len <= 0)
      frame();
  }
}
