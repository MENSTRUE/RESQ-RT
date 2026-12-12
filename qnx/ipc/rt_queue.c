#include "rt_queue.h"

void rt_queue_init(rt_prio_queue_t *q) {
    if (q) q->count = 0;
}

int rt_queue_push(rt_prio_queue_t *q, rt_event_t ev) {
    if (!q || q->count >= RT_QUEUE_CAP) return -1;
    q->items[q->count++] = ev;
    return 0;
}

int rt_queue_pop_highest(rt_prio_queue_t *q, rt_event_t *out) {
    if (!q || !out || q->count == 0) return -1;
    size_t best_idx = 0;
    for (size_t i = 1; i < q->count; ++i) {
        if (q->items[i].priority > q->items[best_idx].priority ||
            (q->items[i].priority == q->items[best_idx].priority &&
             q->items[i].seq_id < q->items[best_idx].seq_id)) {
            best_idx = i;
        }
    }
    *out = q->items[best_idx];
    for (size_t i = best_idx; i + 1 < q->count; ++i) {
        q->items[i] = q->items[i + 1];
    }
    q->count--;
    return 0;
}
