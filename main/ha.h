#pragma once

// An empty URI leaves MQTT disabled. Keep the CA PEM valid for the client lifetime.
void ha_start(const char *uri, const char *user, const char *password, const char *ca,
              const char *id);

// Report the complete state, including before ha_start().
void ha_state(int on, int brightness, int effect);
int ha_online(void);
