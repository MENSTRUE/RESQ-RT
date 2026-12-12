#include "rt_watchdog.h"

void rt_watchdog_init(rt_watchdog_t *wd, uint64_t timeout_ns, uint64_t now_ns) {
    if (!wd) return;
    wd->timeout_ns = timeout_ns;
    wd->last_pet_ns = now_ns;
    wd->miss_count = 0;
}

void rt_watchdog_pet(rt_watchdog_t *wd, uint64_t now_ns) {
    if (!wd) return;
    wd->last_pet_ns = now_ns;
}

int rt_watchdog_check(rt_watchdog_t *wd, uint64_t now_ns) {
    if (!wd) return -1;
    if (now_ns > wd->last_pet_ns && (now_ns - wd->last_pet_ns) > wd->timeout_ns) {
        wd->miss_count++;
        return 1;
    }
    return 0;
}
