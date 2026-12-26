/* macOS display receiver. Portable validation and export, no transport or host identifiers. */
#ifndef SL_RECEIVER_CORE
#define SL_RECEIVER_CORE
#include <stdbool.h>
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include <string.h>

static inline bool sl_space(unsigned char c) {
    return c == ' ' || (c >= '\t' && c <= '\r');
}

/* Accept the same short LAN addresses as the Windows launcher. Parse the complete
   string before constructing a URL. The input is never used as a file path. */
static inline bool sl_origin(const char *raw, size_t length, char out[48]) {
    if (!raw || !out || !length || length > 1024 || memchr(raw, 0, length)) return false;
    while (length && sl_space((unsigned char)*raw)) { raw++; length--; }
    while (length && sl_space((unsigned char)raw[length - 1])) length--;
    if (!length || length >= 65) return false;
    if (length >= 7 && (raw[0] == 'h' || raw[0] == 'H') &&
        (raw[1] == 't' || raw[1] == 'T') && (raw[2] == 't' || raw[2] == 'T') &&
        (raw[3] == 'p' || raw[3] == 'P') && memcmp(raw + 4, "://", 3) == 0) {
        raw += 7; length -= 7;
    }
    if (length && raw[length - 1] == '/') length--;
    unsigned ip[4] = {0}, port = 42880;
    size_t i = 0;
    for (size_t octet = 0; octet < 4; octet++) {
        size_t start = i;
        while (i < length && raw[i] >= '0' && raw[i] <= '9') {
            if (i - start >= 3) return false;
            ip[octet] = ip[octet] * 10 + (unsigned)(raw[i++] - '0');
        }
        if (i == start || (i - start > 1 && raw[start] == '0') || ip[octet] > 255) return false;
        if (octet < 3 && (i >= length || raw[i++] != '.')) return false;
    }
    if (!(ip[0] == 10 || (ip[0] == 172 && ip[1] >= 16 && ip[1] <= 31) ||
          (ip[0] == 192 && ip[1] == 168))) return false;
    if (i < length) {
        if (raw[i++] != ':' || length - i != 5) return false;
        port = 0;
        while (i < length) {
            if (raw[i] < '0' || raw[i] > '9') return false;
            port = port * 10 + (unsigned)(raw[i++] - '0');
        }
        if (port < 42880 || port > 42885) return false;
    }
    int n = snprintf(out, 48, "http://%u.%u.%u.%u:%u/", ip[0], ip[1], ip[2], ip[3], port);
    return n > 0 && n < 48;
}

enum SLCode {
    SL_OPEN, SL_BAD_ADDRESS, SL_CONNECT, SL_BLOCKED, SL_LOADED,
    SL_RESET, SL_WEB_STOPPED, SL_FAILED, SL_HTTP, SL_COUNT
};
enum { SL_LIMIT = 64, SL_BYTES = 8192 };
typedef struct { enum SLCode kind; int detail; unsigned elapsed; } SLItem;
typedef struct { SLItem events[SL_LIMIT]; unsigned head, count; } SLEvents;

static inline int sl_error(long value) {
    /* NSURLError values only. Unknown numbers could carry private information. */
    switch (value) {
        case -1000: case -1001: case -1003: case -1004: case -1005:
        case -1006: case -1009: case -1011: case -1022: case -1200:
            return (int)value;
        default: return 0;
    }
}
static inline void sl_add(SLEvents *store, enum SLCode kind, long detail, unsigned elapsed) {
    if (!store || (unsigned)kind >= SL_COUNT) return;
    int safe = 0;
    if (kind == SL_HTTP && detail >= 100 && detail <= 599) safe = (int)detail;
    if (kind == SL_FAILED) safe = sl_error(detail);
    store->events[store->head] = (SLItem){kind, safe, elapsed < 86400 ? elapsed : 86400};
    store->head = (store->head + 1) % SL_LIMIT;
    if (store->count < SL_LIMIT) store->count++;
}
static inline bool sl_export(const SLEvents *store, char out[SL_BYTES], unsigned major) {
    static const char *const names[] = {
        "OPEN", "BAD_ADDRESS", "CONNECT", "BLOCKED", "LOADED",
        "RESET", "WEB_STOPPED", "FAILED", "HTTP"
    };
#if defined(__arm64__) || defined(__aarch64__)
    const char *arch = "arm64";
#elif defined(__x86_64__) || defined(_M_X64)
    const char *arch = "x86_64";
#else
    const char *arch = "other";
#endif
    if (!store || !out) return false;
    int used = snprintf(out, SL_BYTES,
        "Star Latitude Display 0.2 (macOS, test build)\n"
        "macOS major = %u\narchitecture = %s\n"
        "LOADED means the page loaded. It does not confirm pairing.\n"
        "Elapsed seconds since launch | event | allowlisted code\n",
        major < 100 ? major : 0, arch);
    if (used < 0 || used >= SL_BYTES) return false;
    for (unsigned i = 0; i < store->count; i++) {
        const SLItem v = store->events[(store->head + SL_LIMIT - store->count + i) % SL_LIMIT];
        if ((unsigned)v.kind >= SL_COUNT) return false;
        int n = snprintf(out + used, SL_BYTES - (size_t)used, "+%u | %s | %d\n",
                          v.elapsed, names[v.kind], v.detail);
        if (n < 0 || n >= SL_BYTES - used) return false;
        used += n;
    }
    return true;
}
#endif
