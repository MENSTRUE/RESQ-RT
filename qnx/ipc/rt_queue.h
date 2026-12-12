#ifndef RESQ_RT_QUEUE_H
#define RESQ_RT_QUEUE_H
#include <stddef.h>
#include "rt_event.h"

#define RT_QUEUE_CAP 64

typedef struct {
    rt_event_t items[RT_QUEUE_CAP];
    size_t count;
} rt_prio_queue_t;

void rt_queue_init(rt_prio_queue_t *q);
int rt_queue_push(rt_prio_queue_t *q, rt_event_t ev);
int rt_queue_pop_highest(rt_prio_queue_t *q, rt_event_t *out);
#endif
