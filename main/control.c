#include "control.h"
#include "esp_https_server.h"
#include "esp_ota_ops.h"
#include "esp_system.h"
#include "esp_timer.h"
#include "lwip/sockets.h"
#include "mdns.h"
#include <string.h>

extern const uint8_t panel_start[] asm("_binary_panel_gz_start");
extern const uint8_t panel_end[] asm("_binary_panel_gz_end");
static char auth[96], certificate[1200], private_key[600];
static char body[5200]; // Jeden wątek obsługi HTTPS.
static esp_timer_handle_t watchdog;
// "Basic " i base64 z "choinka:" oraz hasła. Panel wymaga co najmniej 8 znaków, czyli 30 bajtów.
enum { AUTH_MIN=29 };

static void reboot(void *arg) { esp_restart(); }
void reboot_pending_watch(void) {
  esp_ota_img_states_t state;
  if (esp_ota_get_state_partition(esp_ota_get_running_partition(), &state)==ESP_OK &&
      state==ESP_OTA_IMG_PENDING_VERIFY) {
    esp_timer_create_args_t timer={.callback=reboot,.name="ota-check"};
    ESP_ERROR_CHECK(esp_timer_create(&timer,&watchdog));
    ESP_ERROR_CHECK(esp_timer_start_once(watchdog,120000000));
  }
}
static bool allowed(httpd_req_t *req) {
  char value[sizeof auth]={0};
  if(httpd_req_get_hdr_value_str(req,"Authorization",value,sizeof value)!=ESP_OK)
    return false;
  volatile unsigned diff=0;
  for(size_t i=0;i<sizeof value;i++) diff|=value[i]^auth[i];
  if(diff) return false;
  if(req->method==HTTP_GET) return true;
  return httpd_req_get_hdr_value_str(req,"X-Choinka",value,sizeof value)==ESP_OK &&
         !strcmp(value,"1");
}
static esp_err_t fail(httpd_req_t *req) {
  httpd_resp_send_err(req,HTTPD_400_BAD_REQUEST,"Odrzucono dane");
  return ESP_FAIL;
}
static esp_err_t acknowledge_restart(httpd_req_t *req){
  // Daj klientowi TLS czas na odebranie pełnej odpowiedzi przed restartem.
  httpd_resp_set_hdr(req,"Connection","close");
  httpd_resp_sendstr(req,"OK");
  vTaskDelay(pdMS_TO_TICKS(4000));
  esp_restart();
  return ESP_OK;
}
static esp_err_t update(httpd_req_t *req){
  const esp_partition_t *part=esp_ota_get_next_update_partition(NULL);
  esp_ota_handle_t h;
  size_t left=req->content_len;
  if(!part || left<1024 || left>part->size ||
     esp_ota_begin(part,OTA_WITH_SEQUENTIAL_WRITES,&h)!=ESP_OK)return fail(req);
  while(left){
    int len=httpd_req_recv(req,body,left>4096?4096:left);
    if(len<=0 || esp_ota_write(h,body,len)!=ESP_OK){
      esp_ota_abort(h);
      return fail(req);
    }
    left-=len;
  }
  esp_app_desc_t desc;
  if(esp_ota_end(h)!=ESP_OK || esp_ota_get_partition_description(part,&desc)!=ESP_OK ||
     strncmp(desc.project_name,"choinka",sizeof desc.project_name) ||
     esp_ota_set_boot_partition(part)!=ESP_OK)return fail(req);
  return acknowledge_restart(req);
}
static esp_err_t handle(httpd_req_t *req){
  // Odpowiedź ma kilka małych części. Bez tej opcji każda czeka na potwierdzenie klienta.
  int on=1;
  setsockopt(httpd_req_to_sockfd(req),IPPROTO_TCP,TCP_NODELAY,&on,sizeof on);
  if(!allowed(req)){
    httpd_resp_set_status(req,"401 Unauthorized");
    httpd_resp_set_hdr(req,"WWW-Authenticate","Basic realm=\"Choinka\"");
    httpd_resp_sendstr(req,"Zaloguj sie");
    return ESP_FAIL;
  }
  httpd_resp_set_hdr(req,"Cache-Control","no-store");
  httpd_resp_set_hdr(req,"X-Frame-Options","DENY");
  if(req->method==HTTP_GET){
    httpd_resp_set_type(req,"text/html; charset=utf-8");
    httpd_resp_set_hdr(req,"Content-Encoding","gzip");
    return httpd_resp_send(req,(const char*)panel_start,panel_end-panel_start);
  }
  if(!strcmp(req->uri,"/ota"))return update(req);
  if(!req->content_len || req->content_len>=sizeof body)return fail(req);
  size_t pos=0;
  while(pos<req->content_len){
    int len=httpd_req_recv(req,body+pos,req->content_len-pos);
    if(len<=0)return fail(req);
    pos+=len;
  }
  body[pos]=0;
  char out[256]={0};
  bool restart=!strcmp(body,"RESTART");
  bool ok=restart || execute_command(body,out,sizeof out);
  memset(body,0,sizeof body);
  if(!ok)return fail(req);
  if(restart)return acknowledge_restart(req);
  return httpd_resp_sendstr(req,out[0]?out:"OK");
}
bool control_start(nvs_handle_t store) {
  size_t a=sizeof auth,c=sizeof certificate,k=sizeof private_key;
  if(nvs_get_str(store,"auth",auth,&a)!=ESP_OK || a<=AUTH_MIN ||
     nvs_get_str(store,"cert",certificate,&c)!=ESP_OK ||
     nvs_get_str(store,"key",private_key,&k)!=ESP_OK)return false;
  httpd_ssl_config_t cfg=HTTPD_SSL_CONFIG_DEFAULT();
  cfg.servercert=(const uint8_t*)certificate;
  cfg.servercert_len=c;
  cfg.prvtkey_pem=(const uint8_t*)private_key;
  cfg.prvtkey_len=k;
  cfg.httpd.max_open_sockets=3;
  cfg.httpd.lru_purge_enable=true;
  cfg.httpd.stack_size=12288;
  httpd_handle_t server=NULL;
  if(httpd_ssl_start(&server,&cfg)!=ESP_OK)return false;
  httpd_uri_t routes[]={{.uri="/",.method=HTTP_GET,.handler=handle},
                        {.uri="/cmd",.method=HTTP_POST,.handler=handle},
                        {.uri="/ota",.method=HTTP_POST,.handler=handle}};
  for(unsigned i=0;i<3;i++)
    if(httpd_register_uri_handler(server,&routes[i])!=ESP_OK)return false;
  if(mdns_init()==ESP_OK){
    mdns_hostname_set("choinka");
    mdns_service_add("Choinka","_https","_tcp",443,NULL,0);
  }
  if(watchdog && esp_ota_mark_app_valid_cancel_rollback()==ESP_OK)esp_timer_stop(watchdog);
  return true;
}
