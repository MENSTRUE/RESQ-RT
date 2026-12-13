#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <stdint.h>
#include <time.h>
#include "rt_event.h"
#include "rt_queue.h"
#include "rt_watchdog.h"

#ifdef __QNXNTO__
#include <sched.h>
#include <sys/neutrino.h>
#include <sys/syspage.h>
#endif

static uint64_t rt_now_ns(void) {
#ifdef __QNXNTO__
    uint64_t cps = SYSPAGE_ENTRY(qtime)->cycles_per_sec;
    return (uint64_t)(((__uint128_t)ClockCycles() * 1000000000ULL) / cps);
#else
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (uint64_t)ts.tv_sec * 1000000000ULL + (uint64_t)ts.tv_nsec;
#endif
}

static const char *prio_to_str(rt_priority_t p) {
    switch (p) {
        case PRIO_CRITICAL: return "PRIO_CRITICAL";
        case PRIO_HIGH:     return "PRIO_HIGH";
        case PRIO_NORMAL:   return "PRIO_NORMAL";
        default:            return "PRIO_LOW";
    }
}

int rt_deadline_missed(uint64_t now_ns, uint64_t deadline_ns) {
    return (now_ns > deadline_ns) ? 1 : 0;
}

int main(void) {
#ifdef __QNXNTO__
    /* Lock process to deterministic FIFO real-time priority on QNX Neutrino 8.0 */
    struct sched_param sp;
    sp.sched_priority = 20;
    sched_setscheduler(0, SCHED_FIFO, &sp);
    const char *runtime_env = "QNX_SDP_8.0";
#else
    const char *runtime_env = "HOST_POSIX_SIM";
#endif

    rt_prio_queue_t q;
    rt_watchdog_t wd;
    rt_event_t ev;

    uint64_t t0 = rt_now_ns();
    rt_queue_init(&q);
    rt_watchdog_init(&wd, 5000000ULL, t0);

    rt_queue_push(&q, (rt_event_t){.seq_id = 101, .priority = PRIO_NORMAL,   .deadline_ns = t0 + 2000000ULL, .payload_code = 8850});
    rt_queue_push(&q, (rt_event_t){.seq_id = 102, .priority = PRIO_CRITICAL, .deadline_ns = t0 + 1000000ULL, .payload_code = 9941});
    rt_queue_push(&q, (rt_event_t){.seq_id = 103, .priority = PRIO_HIGH,     .deadline_ns = t0 + 1500000ULL, .payload_code = 9420});

    /* Drain queue in strict deterministic priority order (PRIO_CRITICAL first) */
    while (rt_queue_pop_highest(&q, &ev) == 0) {
        uint64_t now = rt_now_ns();
        uint64_t dispatch_ns = now - t0;
        int d_miss = rt_deadline_missed(now, ev.deadline_ns);
        int w_miss = rt_watchdog_check(&wd, now);
        double conf = (double)ev.payload_code / 10000.0;

        /* NDJSON output for direct piping to RESQ-RT AI Gateway */
        printf("{\"seq_id\":%u,\"priority\":\"%s\",\"confidence\":%.4f,\"dispatch_ns\":%llu,\"deadline_miss\":%d,\"wd_miss\":%d,\"runtime\":\"%s\"}\n",
               ev.seq_id, prio_to_str(ev.priority), conf,
               (unsigned long long)dispatch_ns, d_miss, w_miss, runtime_env);
        rt_watchdog_pet(&wd, now);
    }
    return 0;
}
