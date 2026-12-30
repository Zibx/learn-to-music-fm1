/* SPDX-License-Identifier: MPL-2.0 */
/* The music course's half of the contract with fm1-base (device/unity.c, host/plat_host.c). */
#pragma once
#include <stdint.h>
#include "plat.h"

#define APP_NAME "FORMO"
#define APP_TAGLINE "learn to music"
#define APP_SPLASH                       /* the logo at boot (app_splash) */
void app_splash(void);
#define APP_BIG_FONT FONT_M
#define APP_BLOCK 256u
#define APP_CANVAS_PX (240u * 40u)       /* the screen goes out in strips of 40 rows, the keys read between them */
#define APP_OVERLOAD                     /* the render over 90 % of its time: the quietest released notes go */
void app_overload(void);

enum { OBJ_SETTINGS, OBJ_PANEL, OBJ_NOBJ };
#define APP_STORE_MAP {0xFC000u, 0xDC000u}

void app_init(void);
void app_render(int32_t *lr, uint32_t n, uint32_t master_q12);
void app_panic(void);
void app_ui_init(void);
void app_frame(void);
void app_input_only(void);
void app_say(const char *a, const char *b);

#define APP_HOST_EXPECT
int app_expect(const char *what, int *got);
