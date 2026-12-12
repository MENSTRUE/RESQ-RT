#include <assert.h>
#include <stdio.h>
#include "rt_event.h"
#include "rt_queue.h"
#include "rt_watchdog.h"

int rt_deadline_missed(uint64_t now_ns, uint64_t deadline_ns) {
    return (now_ns > deadline_ns) ? 1 : 0;
}

int main(void) {
    rt_prio_queue_t q;
    rt_watchdog_t wd;
    rt_event_t out;

    rt_queue_init(&q);
    rt_watchdog_init(&wd, 5000000ULL, 0ULL);

    assert(rt_queue_push(&q, (rt_event_t){.seq_id = 1, .priority = PRIO_NORMAL, .deadline_ns = 2000000ULL, .payload_code = 101}) == 0);
    assert(rt_queue_push(&q, (rt_event_t){.seq_id = 2, .priority = PRIO_CRITICAL, .deadline_ns = 1000000ULL, .payload_code = 102}) == 0);
    assert(rt_queue_push(&q, (rt_event_t){.seq_id = 3, .priority = PRIO_CRITICAL, .deadline_ns = 1200000ULL, .payload_code = 103}) == 0);

    assert(rt_queue_pop_highest(&q, &out) == 0 && out.seq_id == 2);
    assert(rt_deadline_missed(1500000ULL, out.deadline_ns) == 1);
    assert(rt_watchdog_check(&wd, 6000000ULL) == 1);

    rt_watchdog_pet(&wd, 6000000ULL);
    assert(rt_watchdog_check(&wd, 8000000ULL) == 0);

    printf("SIM_PASS: priority order, deadline check, and watchdog verified\n");
    return 0;
}
