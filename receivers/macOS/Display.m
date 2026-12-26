/* Test receiver for Mac, built from Windows or via the native macOS SDK.
   No telemetry secret input, URL history, microphone access or native JS bridge. */
#import "SLPlatform.h"
#include "ReceiverCore.h"

static NSRect frame(double x, double y, double width, double height) {
    return (NSRect){{x, y}, {width, height}};
}
static NSColor *ink(double r, double g, double b) {
    return [NSColor colorWithSRGBRed:r green:g blue:b alpha:1];
}
static void paint(NSRect rect, NSColor *color) {
    [color setFill];
    [NSBezierPath fillRect:rect];
}
static NSTextField *caption(NSView *container, NSRect rect, NSString *text,
                            double size, double weight, NSColor *color) {
    NSTextField *field = [NSTextField wrappingLabelWithString:text];
    field.font = [NSFont systemFontOfSize:size weight:weight];
    field.textColor = color;
    field.frame = rect;
    [container addSubview:field];
    return field;
}
static void button(NSView *container, NSRect rect, NSString *text, id target, SEL action) {
    NSButton *button = [NSButton buttonWithTitle:text target:target action:action];
    button.controlSize = 3; // large
    button.bezelStyle = 1; // macOS 12 rounded
    button.frame = rect;
    [container addSubview:button];
}

@interface SLBackdrop : NSView @end
@implementation SLBackdrop
- (void)drawRect:(NSRect)rect {
    paint(rect, ink(.036,.085,.125));
    NSRect box = self.bounds;
    double x = (box.size.width - 446) / 2.0, y = (box.size.height - 310) / 2.0;
    paint(frame(x, y+271, 446, 1),ink(.14,.26,.31));
    paint(frame(x, y+271, 66, 2),ink(.41,.84,.8));
    for (unsigned i=0; i<4; ++i)
        paint(frame(x+420+7*i,y+284,3,8+3*i),ink(.25,.45+.08*i,.53+.05*i));
}
@end

@interface SLDisplay : NSObject <NSApplicationDelegate,WKNavigationDelegate> {
    SLEvents _history;
    double _opened;
}
@property(nonatomic,strong) NSWindow *window;
@property(nonatomic,strong) WKWebView *panel;
@property(nonatomic,strong) NSURL *origin;
@property(nonatomic,strong) NSTextField *input;
@property(nonatomic,strong) NSTextField *message;
@end

@implementation SLDisplay
- (void)record:(enum SLCode)event code:(long)detail {
    double elapsed = NSProcessInfo.processInfo.systemUptime - _opened;
    sl_add(&_history,event,detail,(unsigned)(elapsed <= 0 ? 0 : elapsed >= 86400 ? 86400 : elapsed));
}
- (void)applicationDidFinishLaunching:(NSNotification *)note {
    _opened = NSProcessInfo.processInfo.systemUptime;
    [self record:SL_OPEN code:0];
    NSApplication *app = [NSApplication sharedApplication];
    NSMenu *menu = [NSMenu new];
    NSMenuItem *main = [NSMenuItem new], *edit = [NSMenuItem new];
    [menu addItem:main]; [menu addItem:edit];
    NSMenu *actions = [[NSMenu alloc] initWithTitle:@"星纬副屏"];
    [actions addItemWithTitle:@"断开并更换主机" action:@selector(disconnect:) keyEquivalent:@"d"].target = self;
    [actions addItemWithTitle:@"导出脱敏诊断…" action:@selector(exportLog:) keyEquivalent:@"l"].target = self;
    [actions addItemWithTitle:@"退出星纬副屏" action:@selector(terminate:) keyEquivalent:@"q"].target = app;
    main.submenu = actions;
    NSMenu *edits = [[NSMenu alloc] initWithTitle:@"编辑"];
    [edits addItemWithTitle:@"拷贝" action:@selector(copy:) keyEquivalent:@"c"];
    [edits addItemWithTitle:@"粘贴" action:@selector(paste:) keyEquivalent:@"v"];
    [edits addItemWithTitle:@"全选" action:@selector(selectAll:) keyEquivalent:@"a"];
    edit.submenu = edits;
    app.mainMenu = menu;
    self.window = [[NSWindow alloc] initWithContentRect:frame(0,0,840,552)
                     styleMask:15 backing:2 defer:NO];
    self.window.collectionBehavior = 1u<<7; // primary full screen
    self.window.minSize = (NSSize){540,410};
    self.window.title = @"星纬    /    DISPLAY";
    self.window.releasedWhenClosed = NO;
    [self.window center];
    [self showHome:nil];
    [self.window makeKeyAndOrderFront:nil];
    [app activateIgnoringOtherApps:YES];
}
- (void)showHome:(NSString *)status {
    self.origin = nil;
    self.panel.navigationDelegate = nil;
    [self.panel stopLoading];
    self.panel = nil;
    SLBackdrop *home = [[SLBackdrop alloc] initWithFrame:self.window.contentView.bounds];
    self.window.contentView = home;
    NSSize size = home.bounds.size;
    NSView *form = [[NSView alloc] initWithFrame:frame((size.width-446)/2,(size.height-310)/2,446,310)];
    form.autoresizingMask = 1|4|8|32; // keep all margins flexible
    [home addSubview:form];
    caption(form,frame(0,280,380,21),@"STAR LATITUDE     /     DISPLAY      •      macOS",13,.23,ink(.54,.86,.86));
    caption(form,frame(-1,207,446,46),@"这台 Mac 作为副屏",32,.3,ink(.97,.99,1));
    self.message = caption(form,frame(0,148,446,52),status ?:
      @"打开游戏电脑的「手机与平板」，选择副屏布局。请在同一可信局域网内输入电脑显示的地址。",15,0,
      status ? ink(1,.78,.5) : ink(.76,.87,.93));
    self.input = [[NSTextField alloc] initWithFrame:frame(0,100,446,38)];
    self.input.placeholderString = @"192.168.1.20:42880";
    self.input.font = [NSFont monospacedDigitSystemFontOfSize:22 weight:0];
    self.input.target = self;
    self.input.action = @selector(connect:);
    [form addSubview:self.input];
    button(form,frame(-6,41,161,43),@"连接并全屏",self,@selector(connect:));
    button(form,frame(164,41,177,43),@"导出脱敏诊断…",self,@selector(exportLog:));
    caption(form,frame(0,0,446,24),@"⌘ D   更换主机       ⌘ L   导出诊断       ⌘ Q   退出",13,0,ink(.69,.8,.86));
    [self.window makeFirstResponder:self.input];
}
- (void)disconnect:(id)sender {
    [self record:SL_RESET code:0];
    [self showHome:nil];
}
- (void)exportLog:(id)sender {
    NSSavePanel *save = [NSSavePanel savePanel];
    save.nameFieldStringValue = @"StarLatitude-display-diagnostics.txt";
    save.message = @"仅保存系统主版本、架构和最近 64 条连接事件。不含地址、口令或配对码，不自动发送。";
    if ([save runModal] != 1 || !save.URL) return;
    char summary[SL_BYTES];
    NSOperatingSystemVersion version = NSProcessInfo.processInfo.operatingSystemVersion;
    BOOL ok = sl_export(&_history,summary,(unsigned)version.majorVersion) &&
        [[NSString stringWithUTF8String:summary] writeToURL:save.URL atomically:YES encoding:4 error:NULL];
    if (!ok) {
        NSAlert *notice = [NSAlert new];
        notice.messageText = @"未能保存诊断文件";
        notice.informativeText = @"请换一个可写入的文件夹重试。";
        [notice runModal];
    }
}
- (void)connect:(id)sender {
    if (self.panel) return;
    NSString *text = self.input.stringValue;
    char normalized[48];
    NSURL *url = nil;
    if (sl_origin(text.UTF8String,[text lengthOfBytesUsingEncoding:4],normalized))
        url = [NSURL URLWithString:[NSString stringWithUTF8String:normalized]];
    if (!url) {
        [self record:SL_BAD_ADDRESS code:0];
        self.message.stringValue = @"请核对游戏电脑显示的局域网地址和端口。这里不用粘贴口令或配对码。";
        self.message.textColor = ink(1,.78,.5);
        self.input.stringValue = @"";
        return;
    }
    self.input.stringValue = @"";
    self.origin = url;
    [self record:SL_CONNECT code:0];
    WKWebViewConfiguration *settings = [WKWebViewConfiguration new];
    settings.websiteDataStore = [WKWebsiteDataStore nonPersistentDataStore];
    settings.preferences.javaScriptCanOpenWindowsAutomatically = NO;
    WKWebView *view = [[WKWebView alloc] initWithFrame:self.window.contentView.bounds configuration:settings];
    self.panel = view;
    view.navigationDelegate = self;
    view.autoresizingMask = 2|16;
    self.window.contentView = view;
    [self.window makeFirstResponder:view];
    if (!(self.window.styleMask & (1u<<14))) [self.window toggleFullScreen:nil];
    [view loadRequest:[NSURLRequest requestWithURL:url cachePolicy:1 timeoutInterval:12]];
}
- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action
       decisionHandler:(void (^)(WKNavigationActionPolicy))decision {
    BOOL permitted = view == self.panel && [action.targetFrame isMainFrame] &&
        [action.request.HTTPMethod isEqualToString:@"GET"] &&
        [action.request.URL.absoluteString isEqualToString:self.origin.absoluteString];
    if (view == self.panel && !permitted) [self record:SL_BLOCKED code:0];
    decision(permitted ? 1 : 0);
}
- (void)webView:(WKWebView *)view decidePolicyForNavigationResponse:(WKNavigationResponse *)reply
       decisionHandler:(void (^)(WKNavigationResponsePolicy))decision {
    if (view != self.panel) { decision(0); return; }
    NSURLResponse *response = reply.response;
    BOOL same = [reply isForMainFrame] && [response.URL.absoluteString isEqualToString:self.origin.absoluteString];
    NSInteger status = [response isKindOfClass:[NSHTTPURLResponse class]] ?
        ((NSHTTPURLResponse *)response).statusCode : 0;
    [self record:same ? SL_HTTP : SL_BLOCKED code:same ? status : 0];
    BOOL permitted = same && status >= 200 && status < 300;
    decision(permitted ? 1 : 0);
    if (!permitted && view == self.panel)
        [self showHome:@"这个地址没有返回副屏页面。请确认主机地址和端口，保持配对页打开。"];
}
- (void)webView:(WKWebView *)view didFinishNavigation:(WKNavigation *)navigation {
    if (view == self.panel) [self record:SL_LOADED code:0];
}
- (void)failed:(WKWebView *)view error:(NSError *)error {
    if (view != self.panel || error.code == -999) return;
    [self record:SL_FAILED code:error.code];
    [self showHome:@"连接失败。请核对 Wi-Fi、局域网权限和主机地址，保持配对页打开。可按 ⌘ L 导出诊断。"];
}
- (void)webView:(WKWebView *)view didFailProvisionalNavigation:(WKNavigation *)nav withError:(NSError *)error {
    [self failed:view error:error];
}
- (void)webView:(WKWebView *)view didFailNavigation:(WKNavigation *)nav withError:(NSError *)error {
    [self failed:view error:error];
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)view {
    if (view != self.panel) return;
    [self record:SL_WEB_STOPPED code:0];
    [self showHome:@"副屏页面已停止运行，请重新连接。"];
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender { return YES; }
@end

int main(void) {
    @autoreleasepool {
        NSApplication *app = [NSApplication sharedApplication];
        static SLDisplay *receiver;
        receiver = [SLDisplay new];
        app.delegate = receiver;
        [app setActivationPolicy:0];
        [app run];
    }
    return 0;
}
