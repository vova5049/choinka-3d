#include "ha.h"
#include "spatial.h"

#include <stdbool.h>
#include <stdio.h>
#include <string.h>

#include "esp_log.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "mqtt_client.h"

void tree_set(int on, int brightness, int effect);

// Identyfikator pochodzi z ustawień. Tworzy tematy MQTT i nazwę encji.
static char device_id[33];
static char topic_set[64], topic_state[64], topic_brightness_set[64], topic_brightness_state[64],
    topic_effect_set[64], topic_effect_state[64], topic_availability[64], topic_discovery[96];
#define TOPIC_HA_STATUS "homeassistant/status"

static const char *const effects[] = {"Fala", "Tęcza", "Śnieg", "Napis", "Stały", "Pierścienie", "Spirala", "Radar", "Echo", "Kurtyna", "Pokaz 3D", "Skos", "Głębia", "Kula", "Sześcian", "Torus", "Bryły 3D", "Serce", "Błyskawica", "Nuta", "Gwiazda", "Choinka", "Śnieżynka", "Ogień", "Wiatrak", "Kometa", "Promienie", "Pasy", "Łuk tęczy", "Kręgi", "Fale", "Deszcz", "Galeria"};
#define EFFECT_COUNT ((int)(sizeof(effects) / sizeof(effects[0])))

_Static_assert(EFFECT_COUNT == TREE_EFFECT_COUNT, "MQTT effect count");

static char discovery[2048];
static bool prepare(const char *id)
{
    if (id == NULL || id[0] == '\0' || strlen(id) >= sizeof(device_id)) {
        return false;
    }
    strcpy(device_id, id);
#define TOPIC(name, suffix) snprintf(name, sizeof(name), "%s" suffix, device_id)
    TOPIC(topic_set, "/set");
    TOPIC(topic_state, "/state");
    TOPIC(topic_brightness_set, "/brightness/set");
    TOPIC(topic_brightness_state, "/brightness/state");
    TOPIC(topic_effect_set, "/effect/set");
    TOPIC(topic_effect_state, "/effect/state");
    TOPIC(topic_availability, "/availability");
#undef TOPIC
    snprintf(topic_discovery, sizeof(topic_discovery), "homeassistant/light/%s/config", device_id);
    int size = snprintf(discovery, sizeof(discovery),
        "{\"name\":null,\"unique_id\":\"%s\",\"default_entity_id\":\"light.%s\","
        "\"device\":{\"identifiers\":[\"%s\"],\"name\":\"Choinka\"},"
        "\"command_topic\":\"%s\",\"state_topic\":\"%s\","
        "\"brightness_command_topic\":\"%s\",\"brightness_state_topic\":\"%s\",\"brightness_scale\":255,"
        "\"effect_command_topic\":\"%s\",\"effect_state_topic\":\"%s\",\"effect_list\":[",
        device_id, device_id, device_id, topic_set, topic_state, topic_brightness_set,
        topic_brightness_state, topic_effect_set, topic_effect_state);
    for (int i = 0; i < EFFECT_COUNT && size < (int)sizeof(discovery); ++i) {
        size += snprintf(discovery + size, sizeof(discovery) - size, "%s\"%s\"", i ? "," : "", effects[i]);
    }
    if (size < (int)sizeof(discovery)) {
        size += snprintf(discovery + size, sizeof(discovery) - size,
                         "],\"availability_topic\":\"%s\",\"retain\":false,\"qos\":1}", topic_availability);
    }
    return size < (int)sizeof(discovery);
}

typedef struct {
    bool known;
    int on;
    int brightness;
    int effect;
} light_state_t;

static const char *const TAG = "ha";
static portMUX_TYPE state_lock = portMUX_INITIALIZER_UNLOCKED;
static esp_mqtt_client_handle_t mqtt;
static TaskHandle_t publisher;
static light_state_t light_state;
static bool connected;
static bool announce;

static void publish_retained(esp_mqtt_client_handle_t client, const char *topic,
                             const char *payload)
{
    if (esp_mqtt_client_enqueue(client, topic, payload, 0, 1, 1, false) < 0) {
        ESP_LOGW(TAG, "Could not queue %s", topic);
    }
}

static void publish_task(void *arg)
{
    (void)arg;
    for (;;) {
        ulTaskNotifyTake(pdTRUE, portMAX_DELAY);

        portENTER_CRITICAL(&state_lock);
        const bool online = connected;
        const bool send_discovery = announce;
        const light_state_t state = light_state;
        esp_mqtt_client_handle_t client = mqtt;
        announce = false;
        portEXIT_CRITICAL(&state_lock);

        if (!online) {
            continue;
        }
        if (send_discovery) {
            publish_retained(client, topic_discovery, discovery);
        }
        if (state.known) {
            char brightness[4];
            snprintf(brightness, sizeof(brightness), "%d", state.brightness);
            publish_retained(client, topic_state, state.on ? "ON" : "OFF");
            publish_retained(client, topic_brightness_state, brightness);
            publish_retained(client, topic_effect_state, effects[state.effect]);
        }
        if (send_discovery) {
            publish_retained(client, topic_availability, "online");
        }
    }
}

void ha_state(int on, int brightness, int effect)
{
    if ((on != 0 && on != 1) || brightness < 0 || brightness > 255 ||
        effect < 0 || effect >= EFFECT_COUNT) {
        return;
    }

    portENTER_CRITICAL(&state_lock);
    const bool changed = !light_state.known || light_state.on != on ||
                         light_state.brightness != brightness || light_state.effect != effect;
    light_state = (light_state_t){.known = true, .on = on, .brightness = brightness, .effect = effect};
    const TaskHandle_t task = publisher;
    portEXIT_CRITICAL(&state_lock);

    if (changed && task != NULL) {
        xTaskNotifyGive(task);
    }
}

static bool matches(const char *value, int length, const char *expected)
{
    return value != NULL && length > 0 && (size_t)length == strlen(expected) &&
           memcmp(value, expected, (size_t)length) == 0;
}

static int parse_brightness(const char *data, int length)
{
    if (data == NULL || length < 1 || length > 3) {
        return -1;
    }

    int brightness = 0;
    for (int i = 0; i < length; ++i) {
        if (data[i] < '0' || data[i] > '9') {
            return -1;
        }
        brightness = 10 * brightness + (data[i] - '0');
    }
    return brightness <= 255 ? brightness : -1;
}

static void on_message(esp_mqtt_event_handle_t event)
{
    // All supported commands fit in one MQTT event.
    if (event->current_data_offset != 0 || event->data_len != event->total_data_len) {
        return;
    }

    const char *data = event->data;
    const int length = event->data_len;
    if (matches(event->topic, event->topic_len, TOPIC_HA_STATUS)) {
        if (matches(data, length, "online")) {
            portENTER_CRITICAL(&state_lock);
            announce = true;
            portEXIT_CRITICAL(&state_lock);
            xTaskNotifyGive(publisher);
        }
        return;
    }
    if (event->retain) {
        return;
    }

    if (matches(event->topic, event->topic_len, topic_set)) {
        if (matches(data, length, "ON")) {
            tree_set(1, -1, -1);
        } else if (matches(data, length, "OFF")) {
            tree_set(0, -1, -1);
        }
    } else if (matches(event->topic, event->topic_len, topic_brightness_set)) {
        const int brightness = parse_brightness(data, length);
        if (brightness >= 0) {
            tree_set(-1, brightness, -1);
        }
    } else if (matches(event->topic, event->topic_len, topic_effect_set)) {
        for (int effect = 0; effect < EFFECT_COUNT; ++effect) {
            if (matches(data, length, effects[effect])) {
                tree_set(-1, -1, effect);
                return;
            }
        }
    }
}

static void on_event(void *arg, esp_event_base_t base, int32_t event_id, void *event_data)
{
    (void)arg;
    (void)base;
    esp_mqtt_event_handle_t event = event_data;
    switch (event_id) {
    case MQTT_EVENT_CONNECTED: {
        const esp_mqtt_topic_t topics[] = {
            {.filter = topic_set, .qos = 1},
            {.filter = topic_brightness_set, .qos = 1},
            {.filter = topic_effect_set, .qos = 1},
            {.filter = TOPIC_HA_STATUS, .qos = 1},
        };
        if (esp_mqtt_client_subscribe_multiple(event->client, topics,
                                               sizeof(topics) / sizeof(topics[0])) < 0) {
            ESP_LOGW(TAG, "Could not subscribe to MQTT topics");
        }
        portENTER_CRITICAL(&state_lock);
        connected = true;
        announce = true;
        portEXIT_CRITICAL(&state_lock);
        xTaskNotifyGive(publisher);
        break;
    }
    case MQTT_EVENT_DISCONNECTED:
        portENTER_CRITICAL(&state_lock);
        connected = false;
        portEXIT_CRITICAL(&state_lock);
        break;
    case MQTT_EVENT_DATA:
        on_message(event);
        break;
    default:
        break;
    }
}

void ha_start(const char *uri, const char *user, const char *password, const char *ca,
              const char *id)
{
    if (mqtt != NULL || uri == NULL || uri[0] == '\0') {
        return;
    }
    const bool tls = strncmp(uri, "mqtts://", sizeof("mqtts://") - 1) == 0;
    if ((tls && (ca == NULL || ca[0] == '\0')) || !prepare(id)) {
        ESP_LOGE(TAG, "TLS requires a CA certificate");
        return;
    }

    const esp_mqtt_client_config_t config = {
        .broker.address.uri = uri,
        .broker.verification.certificate = tls ? ca : NULL,
        .task.stack_size = 10240,
        .credentials.client_id = device_id,
        .credentials.username = user && user[0] ? user : NULL,
        .credentials.authentication.password = password && password[0] ? password : NULL,
        .session.last_will = {
            .topic = topic_availability,
            .msg = "offline",
            .msg_len = sizeof("offline") - 1,
            .qos = 1,
            .retain = 1,
        },
    };
    esp_mqtt_client_handle_t client = esp_mqtt_client_init(&config);
    if (client == NULL) {
        ESP_LOGE(TAG, "Could not initialize MQTT");
        return;
    }

    if (publisher == NULL) {
        TaskHandle_t task;
        if (xTaskCreate(publish_task, "ha_publish", 4096, NULL, 3, &task) != pdPASS) {
            esp_mqtt_client_destroy(client);
            ESP_LOGE(TAG, "Could not create MQTT publisher task");
            return;
        }
        portENTER_CRITICAL(&state_lock);
        publisher = task;
        portEXIT_CRITICAL(&state_lock);
    }

    portENTER_CRITICAL(&state_lock);
    mqtt = client;
    portEXIT_CRITICAL(&state_lock);

    esp_err_t err = esp_mqtt_client_register_event(client, ESP_EVENT_ANY_ID, on_event, NULL);
    if (err == ESP_OK) {
        err = esp_mqtt_client_start(client);
    }
    if (err != ESP_OK) {
        portENTER_CRITICAL(&state_lock);
        mqtt = NULL;
        portEXIT_CRITICAL(&state_lock);
        esp_mqtt_client_destroy(client);
        ESP_LOGE(TAG, "Could not start MQTT (%s)", esp_err_to_name(err));
    }
}

int ha_online(void)
{
    portENTER_CRITICAL(&state_lock);
    int online = connected;
    portEXIT_CRITICAL(&state_lock);
    return online;
}
