#ifndef RESQ_RT_WATCHDOG_H
#define RESQ_RT_WATCHDOG_H
#include <stdint.h>

typedef struct {
    uint64_t timeout_ns;
    uint64_t last_pet_ns;
    uint32_t miss_count;
} rt_watchdog_t;

void rt_watchdog_init(rt_watchdog_t *wd, uint64_t timeout_ns, uint64_t now_ns);
void rt_watchdog_pet(rt_watchdog_t *wd, uint64_t now_ns);
int rt_watchdog_check(rt_watchdog_t *wd, uint64_t now_ns);
#endif
