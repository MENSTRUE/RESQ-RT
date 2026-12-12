#ifndef RESQ_RT_EVENT_H
#define RESQ_RT_EVENT_H
#include <stdint.h>

typedef enum {
    PRIO_LOW = 0,
    PRIO_NORMAL = 1,
    PRIO_HIGH = 2,
    PRIO_CRITICAL = 3
} rt_priority_t;

typedef struct {
    uint32_t seq_id;
    rt_priority_t priority;
    uint64_t deadline_ns;
    int32_t payload_code;
} rt_event_t;

int rt_deadline_missed(uint64_t now_ns, uint64_t deadline_ns);
#endif
