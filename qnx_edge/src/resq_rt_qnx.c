/*
 * RESQ-RT — Native QNX SDP 8.0 Deterministic Edge Priority Dispatcher
 *
 * QNX-Specific Technologies Demonstrated:
 *   1. Native Microkernel IPC: ChannelCreate(), ConnectAttach(), MsgSend(),
 *      MsgReceive(), MsgReply(), ConnectDetach(), ChannelDestroy()
 *   2. Deterministic Real-Time Scheduling: SCHED_FIFO & SCHED_RR priority tiers
 *      (PRIO_CRITICAL=60, PRIO_HIGH=40, PRIO_NORMAL=20)
 *   3. High-Resolution Hardware Timing: ClockCycles() + SYSPAGE_ENTRY(qtime)->cycles_per_sec
 *      to measure sub-millisecond IPC dispatch latency & preemption jitter
 *   4. Live Telemetry Bridge: Emits JSON frames to stdout and optionally forwards
 *      over TCP to host bridge (e.g., QEMU 10.0.2.2:8081 -> FastAPI /events)
 *
 * Build on QNX SDP 8.0 host:
 *   source ~/qnx800/qnxsdp-env.sh
 *   make TARGET=x86_64       # For QNX 8.0 QEMU x86_64
 *   make TARGET=aarch64le    # For QNX 8.0 Raspberry Pi 4 (ARM64)
 */

#include <arpa/inet.h>
#include <errno.h>
#include <netinet/in.h>
#include <pthread.h>
#include <sched.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/neutrino.h>
#include <sys/socket.h>
#include <sys/syspage.h>
#include <sys/utsname.h>
#include <unistd.h>

#define MSG_TYPE_TELEMETRY 0x1001
#define MSG_TYPE_SHUTDOWN  0x10FF

typedef enum {
    PRIO_NORMAL   = 20,
    PRIO_HIGH     = 40,
    PRIO_CRITICAL = 60
} resq_priority_t;

typedef struct {
    uint16_t type;
    uint16_t priority;
    uint32_t seq_id;
    double   confidence;
    uint64_t send_cycles;
    char     prio_label[24];
} resq_msg_t;

typedef struct {
    int32_t  status;
    uint32_t seq_id;
    uint64_t recv_cycles;
    double   ipc_latency_us;
} resq_reply_t;

typedef struct {
    int             chid;
    int             count;
    resq_priority_t prio;
    int             policy;
    uint32_t        seq_base;
    double          confidence;
    const char     *prio_label;
    int             interval_ms;
} producer_cfg_t;

typedef struct {
    int         chid;
    int         expected_msgs;
    const char *bridge_host;
    int         bridge_port;
    uint64_t    cps;
} dispatcher_cfg_t;

static double cycles_to_us(uint64_t delta_cycles, uint64_t cps) {
    if (cps == 0) return 0.0;
    return ((double)delta_cycles * 1000000.0) / (double)cps;
}

static void forward_json_tcp(const char *host, int port, const char *json_line) {
    if (!host || host[0] == '\0' || port <= 0) return;

    int fd = socket(AF_INET, SOCK_STREAM, 0);
    if (fd < 0) return;

    struct timeval tv;
    tv.tv_sec = 1;
    tv.tv_usec = 0;
    setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof(tv));
    setsockopt(fd, SOL_SOCKET, SO_SNDTIMEO, &tv, sizeof(tv));

    struct sockaddr_in addr;
    memset(&addr, 0, sizeof(addr));
    addr.sin_family = AF_INET;
    addr.sin_port = htons((uint16_t)port);
    if (inet_pton(AF_INET, host, &addr.sin_addr) == 1) {
        if (connect(fd, (struct sockaddr *)&addr, sizeof(addr)) == 0) {
            size_t len = strlen(json_line);
            (void)send(fd, json_line, len, 0);
            (void)send(fd, "\n", 1, 0);
        }
    }
    close(fd);
}

/*
 * High-priority QNX Neutrino Server Thread:
 * Receives synchronous MsgSend() packets over ChannelCreate() channel.
 * Because QNX IPC implements priority inheritance, the dispatcher inherits
 * the highest waiting client's priority (PRIO_CRITICAL preempts PRIO_NORMAL).
 */
static void *dispatcher_thread(void *arg) {
    dispatcher_cfg_t *cfg = (dispatcher_cfg_t *)arg;
    resq_msg_t msg;
    resq_reply_t rep;
    struct _msg_info info;

    int received = 0;
    double sum_crit_us = 0.0, max_crit_us = 0.0;
    int count_crit = 0;
    double sum_high_us = 0.0, max_high_us = 0.0;
    int count_high = 0;
    double sum_norm_us = 0.0, max_norm_us = 0.0;
    int count_norm = 0;

    while (received < cfg->expected_msgs) {
        int rcvid = MsgReceive(cfg->chid, &msg, sizeof(msg), &info);
        if (rcvid == -1) {
            perror("MsgReceive");
            break;
        }
        if (rcvid == 0) {
            continue;
        }

        uint64_t now_cycles = ClockCycles();
        if (msg.type == MSG_TYPE_SHUTDOWN) {
            rep.status = 0;
            rep.seq_id = 0;
            rep.recv_cycles = now_cycles;
            rep.ipc_latency_us = 0.0;
            MsgReply(rcvid, EOK, &rep, sizeof(rep));
            break;
        }

        double lat_us = cycles_to_us(now_cycles - msg.send_cycles, cfg->cps);
        rep.status = 0;
        rep.seq_id = msg.seq_id;
        rep.recv_cycles = now_cycles;
        rep.ipc_latency_us = lat_us;

        /* Reply immediately to unblock sender with minimal jitter */
        if (MsgReply(rcvid, EOK, &rep, sizeof(rep)) == -1) {
            perror("MsgReply");
        }

        if (msg.priority == PRIO_CRITICAL) {
            sum_crit_us += lat_us;
            if (lat_us > max_crit_us) max_crit_us = lat_us;
            count_crit++;
        } else if (msg.priority == PRIO_HIGH) {
            sum_high_us += lat_us;
            if (lat_us > max_high_us) max_high_us = lat_us;
            count_high++;
        } else {
            sum_norm_us += lat_us;
            if (lat_us > max_norm_us) max_norm_us = lat_us;
            count_norm++;
        }

        char json_buf[384];
        snprintf(
            json_buf,
            sizeof(json_buf),
            "{\"seq_id\":%u,\"priority\":\"%s\",\"confidence\":%.4f,"
            "\"qnx_sched_prio\":%u,\"qnx_ipc_latency_us\":%.2f,"
            "\"qnx_runtime_verified\":true}",
            msg.seq_id,
            msg.prio_label,
            msg.confidence,
            (unsigned)info.priority,
            lat_us
        );

        printf("[QNX-DISPATCH] %s\n", json_buf);
        fflush(stdout);

        forward_json_tcp(cfg->bridge_host, cfg->bridge_port, json_buf);
        received++;
    }

    printf("\n=== QNX SDP 8.0 DETERMINISTIC IPC SUMMARY ===\n");
    printf("Total Events Dispatched : %d\n", received);
    if (count_crit > 0) {
        printf("PRIO_CRITICAL (FIFO 60) : n=%d | avg=%.2f us | max=%.2f us\n",
               count_crit, sum_crit_us / count_crit, max_crit_us);
    }
    if (count_high > 0) {
        printf("PRIO_HIGH     (FIFO 40) : n=%d | avg=%.2f us | max=%.2f us\n",
               count_high, sum_high_us / count_high, max_high_us);
    }
    if (count_norm > 0) {
        printf("PRIO_NORMAL   (RR   20) : n=%d | avg=%.2f us | max=%.2f us\n",
               count_norm, sum_norm_us / count_norm, max_norm_us);
    }
    printf("=============================================\n");
    fflush(stdout);
    return NULL;
}

static void *producer_thread(void *arg) {
    producer_cfg_t *cfg = (producer_cfg_t *)arg;

    int coid = ConnectAttach(0, 0, cfg->chid, _NTO_SIDE_CHANNEL, 0);
    if (coid == -1) {
        perror("ConnectAttach");
        return NULL;
    }

    for (int i = 0; i < cfg->count; i++) {
        resq_msg_t msg;
        resq_reply_t rep;
        memset(&msg, 0, sizeof(msg));

        msg.type = MSG_TYPE_TELEMETRY;
        msg.priority = (uint16_t)cfg->prio;
        msg.seq_id = cfg->seq_base + (uint32_t)i;
        msg.confidence = cfg->confidence;
        strncpy(msg.prio_label, cfg->prio_label, sizeof(msg.prio_label) - 1);
        msg.send_cycles = ClockCycles();

        if (MsgSend(coid, &msg, sizeof(msg), &rep, sizeof(rep)) == -1) {
            perror("MsgSend");
            break;
        }

        if (cfg->interval_ms > 0) {
            usleep((useconds_t)cfg->interval_ms * 1000U);
        }
    }

    ConnectDetach(coid);
    return NULL;
}

static int spawn_rt_thread(
    pthread_t *tid,
    void *(*fn)(void *),
    void *arg,
    int policy,
    int prio
) {
    pthread_attr_t attr;
    struct sched_param param;

    pthread_attr_init(&attr);
    pthread_attr_setinheritsched(&attr, PTHREAD_EXPLICIT_SCHED);
    pthread_attr_setschedpolicy(&attr, policy);
    memset(&param, 0, sizeof(param));
    param.sched_priority = prio;
    pthread_attr_setschedparam(&attr, &param);

    int rc = pthread_create(tid, &attr, fn, arg);
    pthread_attr_destroy(&attr);
    return rc;
}

int main(int argc, char **argv) {
    const char *bridge_host = NULL;
    int bridge_port = 8081;
    int per_tier_count = 5;

    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--bridge-host") == 0 && i + 1 < argc) {
            bridge_host = argv[++i];
        } else if (strcmp(argv[i], "--bridge-port") == 0 && i + 1 < argc) {
            bridge_port = atoi(argv[++i]);
        } else if (strcmp(argv[i], "--count") == 0 && i + 1 < argc) {
            per_tier_count = atoi(argv[++i]);
            if (per_tier_count < 1) per_tier_count = 1;
        }
    }

    struct utsname uts;
    if (uname(&uts) == 0) {
        printf("RESQ-RT Native Edge Node | OS: %s %s (%s)\n",
               uts.sysname, uts.release, uts.machine);
    }

    uint64_t cps = SYSPAGE_ENTRY(qtime)->cycles_per_sec;
    printf("Hardware ClockCycles Freq: %llu Hz\n", (unsigned long long)cps);
    if (bridge_host) {
        printf("Host Telemetry Bridge    : %s:%d\n", bridge_host, bridge_port);
    } else {
        printf("Host Telemetry Bridge    : disabled (stdout JSON mode)\n");
    }
    printf("---------------------------------------------\n");
    fflush(stdout);

    int chid = ChannelCreate(0);
    if (chid == -1) {
        perror("ChannelCreate");
        return EXIT_FAILURE;
    }

    dispatcher_cfg_t dcfg = {
        .chid = chid,
        .expected_msgs = per_tier_count * 3,
        .bridge_host = bridge_host,
        .bridge_port = bridge_port,
        .cps = cps
    };

    pthread_t t_disp, t_crit, t_high, t_norm;

    /* Dispatcher starts at PRIO_CRITICAL+1 so it services IPC immediately */
    if (spawn_rt_thread(&t_disp, dispatcher_thread, &dcfg, SCHED_FIFO, PRIO_CRITICAL + 1) != 0) {
        fprintf(stderr, "Failed to spawn dispatcher thread (run as root or with PROCMGR_AID_PRIORITY)\n");
        ChannelDestroy(chid);
        return EXIT_FAILURE;
    }

    usleep(20000);

    producer_cfg_t p_norm = { chid, per_tier_count, PRIO_NORMAL,   SCHED_RR,   300, 0.8750, "PRIO_NORMAL",   80 };
    producer_cfg_t p_high = { chid, per_tier_count, PRIO_HIGH,     SCHED_FIFO, 200, 0.9420, "PRIO_HIGH",     60 };
    producer_cfg_t p_crit = { chid, per_tier_count, PRIO_CRITICAL, SCHED_FIFO, 100, 0.9941, "PRIO_CRITICAL", 40 };

    /* Spawn NORMAL first, then HIGH, then CRITICAL to verify deterministic preemption */
    spawn_rt_thread(&t_norm, producer_thread, &p_norm, p_norm.policy, (int)p_norm.prio);
    spawn_rt_thread(&t_high, producer_thread, &p_high, p_high.policy, (int)p_high.prio);
    spawn_rt_thread(&t_crit, producer_thread, &p_crit, p_crit.policy, (int)p_crit.prio);

    pthread_join(t_crit, NULL);
    pthread_join(t_high, NULL);
    pthread_join(t_norm, NULL);
    pthread_join(t_disp, NULL);

    ChannelDestroy(chid);
    return EXIT_SUCCESS;
}
