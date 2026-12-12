#include <stdio.h>
#include "rt_event.h"

int rt_deadline_missed(uint64_t now_ns, uint64_t deadline_ns) {
    return (now_ns > deadline_ns) ? 1 : 0;
}

int main(void) {
    rt_event_t ev = { .seq_id = 1, .priority = PRIO_CRITICAL, .deadline_ns = 1000000ULL, .payload_code = 200 };
    printf("RESQ-RT core init: seq=%u prio=%d miss=%d\n",
           ev.seq_id, (int)ev.priority, rt_deadline_missed(1500000ULL, ev.deadline_ns));
    return 0;
}
