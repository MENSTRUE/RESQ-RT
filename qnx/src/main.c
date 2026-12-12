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
    rt_event_t ev;

    rt_queue_init(&q);
    rt_watchdog_init(&wd, 5000000ULL, 0ULL);

    rt_queue_push(&q, (rt_event_t){.seq_id = 1, .priority = PRIO_NORMAL, .deadline_ns = 2000000ULL, .payload_code = 10});
    rt_queue_push(&q, (rt_event_t){.seq_id = 2, .priority = PRIO_CRITICAL, .deadline_ns = 1000000ULL, .payload_code = 20});

    if (rt_queue_pop_highest(&q, &ev) == 0) {
        printf("Popped seq=%u prio=%d deadline_miss=%d wd_miss=%d\n",
               ev.seq_id, (int)ev.priority,
               rt_deadline_missed(1500000ULL, ev.deadline_ns),
               rt_watchdog_check(&wd, 7000000ULL));
    }
    return 0;
}
