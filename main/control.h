#pragma once
#include <stdbool.h>
#include "nvs.h"
bool execute_command(char *cmd, char *reply, size_t cap);
bool control_start(nvs_handle_t store);
void reboot_pending_watch(void);
