/* Test the same address parser and diagnostic journal compiled into Display.app. */
#include "ReceiverCore.h"
#include <assert.h>

int main(void) {
    const char *const good[] = {
        "192.168.1.2", "http://172.31.6.10:42885/", "10.0.1.2:42883",
        "HTTP://10.0.0.1:42881/", "  192.168.5.10:42884 \n", "172.16.0.1:42882",
        "172.31.255.254", "10.255.255.255:42880"
    };
    const char *const bad[] = {
        "192.168.001.2", "localhost", "https://192.168.1.2:42880/", "http://10.0.0.1:42888",
        "10.0.0.1/foo", "10.1.0.1#pair=fake", "192.168.0.44:22", "127.0.0.1",
        "192.168.1.1:42883 --new-window", "10.1.1.256", "172.15.1.3", "172.32.2.3",
        "10.1.0.1@10.2.2.2", "10.01.1.7", "8.8.8.8", "10.0.0.2:42880/?", "file:///a",
        "", "http://", "\n\t", "192.168.0.2:042880", "192.168.0.2:42886", "10.0.0.0:",
        "10.0.1", "10.0.0.1//", "http://operator:code@10.0.0.1", "10.10.1.1\n:42880",
        "[::1]", "http://10.1.2.3:%34%32%38%38%30", "10.0.0.1:42880?secret=123"
    };
    char result[48], padded[1025];
    size_t i;
    for (i = 0; i < sizeof(good)/sizeof(*good); ++i) {
        assert(sl_origin(good[i],strlen(good[i]),result));
        if (!i) assert(!strcmp(result,"http://192.168.1.2:42880/"));
        if (i==1) assert(!strcmp(result,"http://172.31.6.10:42885/"));
    }
    for (i = 0; i < sizeof(bad)/sizeof(*bad); ++i)
        assert(!sl_origin(bad[i],strlen(bad[i]),result));
    memset(padded,' ',sizeof padded); memcpy(padded,"10.0.0.1",8);
    assert(!sl_origin(padded,sizeof padded,result));
    assert(!sl_origin("10.0.0.1\0abc",12,result));
    assert(!sl_origin(NULL,1,result));
    assert(!sl_origin("10.0.0.1",8,NULL));

    SLEvents journal={0};
    for (unsigned j=0; j<145; ++j) sl_add(&journal,SL_CONNECT,42880,j);
    sl_add(&journal,SL_FAILED,987654,146);
    sl_add(&journal,SL_FAILED,-1001,147);
    sl_add(&journal,SL_HTTP,200,148);
    sl_add(&journal,SL_HTTP,42882,149);
    sl_add(&journal,SL_BLOCKED,42882,1000000);
    sl_add(&journal,(enum SLCode)99,777777,1);
    char report[SL_BYTES];
    assert(sl_export(&journal,report,14));
    assert(journal.count==SL_LIMIT);
    unsigned total=0;
    const char *pos=report;
    while ((pos=strstr(pos,"\n+"))!=NULL) { pos+=2; ++total; }
    assert(total==SL_LIMIT);
    assert(strstr(report,"+86 | CONNECT | 0\n"));
    assert(!strstr(report,"+85 | CONNECT |"));
    assert(strstr(report,"+146 | FAILED | 0\n+147 | FAILED | -1001\n"));
    assert(strstr(report,"+148 | HTTP | 200\n+149 | HTTP | 0\n+86400 | BLOCKED | 0\n"));
    assert(!strstr(report,"4288")&&!strstr(report,"987654")&&!strstr(report,"777777"));
    assert(!strstr(report,"http://")&&!strstr(report,"10.0.0.1"));
    assert(!sl_export(&journal,NULL,14));
    assert(!sl_export(NULL,report,14));
    puts("42 address checks + diagnostics allowlist / 64-record wrap passed");
    return 0;
}
