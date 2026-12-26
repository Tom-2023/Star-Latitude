/* Star Latitude display receiver.
   Apple builds import the installed SDK. The Windows test build uses only this
   small 64-bit declaration surface and resolves the classes on the user's Mac.
   No framework implementations or SDK binaries are redistributed. */
#ifndef SL_PLATFORM_H
#define SL_PLATFORM_H
#if __has_include(<AppKit/AppKit.h>)
#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>
#else
#import <objc/NSObject.h>

typedef struct { double x, y; } NSPoint;
typedef struct { double width, height; } NSSize;
typedef struct { NSPoint origin; NSSize size; } NSRect;
typedef struct { NSInteger majorVersion, minorVersion, patchVersion; } NSOperatingSystemVersion;
typedef NSInteger WKNavigationActionPolicy;
typedef NSInteger WKNavigationResponsePolicy;
@protocol NSApplicationDelegate <NSObject> @end
@protocol WKNavigationDelegate <NSObject> @end
@class NSError, NSURL, NSMenu, NSWindow, NSNotification, WKNavigation;
@interface NSString : NSObject
+ (instancetype)stringWithUTF8String:(const char*)data;
- (const char *)UTF8String;
- (NSUInteger)lengthOfBytesUsingEncoding:(NSUInteger)encoding;
- (BOOL)isEqualToString:(NSString *)string;
- (BOOL)writeToURL:(NSURL *)url atomically:(BOOL)atomic encoding:(NSUInteger)encoding error:(NSError **)error;
@end
@interface NSURL : NSObject
+ (instancetype)URLWithString:(NSString *)text;
- (NSString *)absoluteString;
@end
@interface NSURLRequest : NSObject
+ (instancetype)requestWithURL:(NSURL *)url cachePolicy:(NSUInteger)policy timeoutInterval:(double)timeout;
- (NSURL *)URL;
- (NSString *)HTTPMethod;
@end
@interface NSURLResponse : NSObject
- (NSURL *)URL;
@end
@interface NSHTTPURLResponse : NSURLResponse
- (NSInteger)statusCode;
@end
@interface NSError : NSObject
- (NSInteger)code;
@end
@interface NSProcessInfo : NSObject
+ (NSProcessInfo *)processInfo;
- (double)systemUptime;
- (NSOperatingSystemVersion)operatingSystemVersion;
@end
@interface NSMenuItem : NSObject
@property(nonatomic,weak) id target;
@property(nonatomic,strong) NSMenu *submenu;
@end
@interface NSMenu : NSObject
- (instancetype)initWithTitle:(NSString *)title;
- (void)addItem:(NSMenuItem *)item;
- (NSMenuItem *)addItemWithTitle:(NSString *)title action:(SEL)action keyEquivalent:(NSString *)key;
@end
@interface NSApplication : NSObject
+ (NSApplication *)sharedApplication;
@property(nonatomic,weak) id<NSApplicationDelegate> delegate;
@property(nonatomic,strong) NSMenu *mainMenu;
- (BOOL)setActivationPolicy:(NSInteger)policy;
- (void)activateIgnoringOtherApps:(BOOL)activate;
- (void)run;
- (void)terminate:(id)sender;
@end
@interface NSView : NSObject
- (instancetype)initWithFrame:(NSRect)frame;
- (NSRect)bounds;
@property(nonatomic) NSRect frame;
@property(nonatomic) NSUInteger autoresizingMask;
- (void)addSubview:(NSView *)view;
- (void)layout;
- (void)drawRect:(NSRect)dirtyRect;
- (void)removeFromSuperview;
@end
@interface NSWindow : NSObject
- (instancetype)initWithContentRect:(NSRect)rect styleMask:(NSUInteger)mask backing:(NSUInteger)mode defer:(BOOL)defer;
@property(nonatomic) NSUInteger collectionBehavior;
@property(nonatomic) NSSize minSize;
@property(nonatomic,copy) NSString *title;
@property(nonatomic) BOOL releasedWhenClosed;
@property(nonatomic,strong) NSView *contentView;
- (void)center;
- (BOOL)makeFirstResponder:(id)view;
- (void)makeKeyAndOrderFront:(id)sender;
- (NSUInteger)styleMask;
- (void)toggleFullScreen:(id)sender;
@end
@interface NSColor : NSObject
+ (NSColor *)colorWithSRGBRed:(double)r green:(double)g blue:(double)b alpha:(double)a;
- (void)setFill;
@end
@interface NSBezierPath : NSObject
+ (void)fillRect:(NSRect)rect;
@end
@interface NSFont : NSObject
+ (NSFont *)systemFontOfSize:(double)size weight:(double)weight;
+ (NSFont *)monospacedDigitSystemFontOfSize:(double)size weight:(double)weight;
@end
@interface NSControl : NSView
@property(nonatomic,strong) NSFont *font;
@property(nonatomic,weak) id target;
@property(nonatomic) SEL action;
@property(nonatomic) NSUInteger controlSize;
@property(nonatomic,copy) NSString *stringValue;
@end
@interface NSButton : NSControl
+ (instancetype)buttonWithTitle:(NSString *)text target:(id)target action:(SEL)action;
@property(nonatomic) NSUInteger bezelStyle;
@end
@interface NSTextField : NSControl
+ (instancetype)labelWithString:(NSString *)value;
+ (instancetype)wrappingLabelWithString:(NSString *)value;
@property(nonatomic,strong) NSColor *textColor;
@property(nonatomic,copy) NSString *placeholderString;
@end
@interface NSText : NSView
- (void)copy:(id)sender;
- (void)paste:(id)sender;
- (void)selectAll:(id)sender;
@end
@interface NSSavePanel : NSWindow
+ (NSSavePanel *)savePanel;
@property(nonatomic,copy) NSString *nameFieldStringValue;
@property(nonatomic,copy) NSString *message;
- (NSInteger)runModal;
- (NSURL *)URL;
@end
@interface NSAlert : NSObject
@property(nonatomic,copy) NSString *messageText;
@property(nonatomic,copy) NSString *informativeText;
- (NSInteger)runModal;
@end
@interface WKFrameInfo : NSObject
- (BOOL)isMainFrame;
@end
@interface WKNavigationAction : NSObject
- (WKFrameInfo *)targetFrame;
- (NSURLRequest *)request;
@end
@interface WKNavigationResponse : NSObject
- (BOOL)isForMainFrame;
- (NSURLResponse *)response;
@end
@interface WKWebsiteDataStore : NSObject
+ (instancetype)nonPersistentDataStore;
@end
@interface WKPreferences : NSObject
@property(nonatomic) BOOL javaScriptCanOpenWindowsAutomatically;
@end
@interface WKWebViewConfiguration : NSObject
@property(nonatomic,strong) WKWebsiteDataStore *websiteDataStore;
- (WKPreferences *)preferences;
@end
@interface WKWebView : NSView
- (instancetype)initWithFrame:(NSRect)frame configuration:(WKWebViewConfiguration *)configuration;
@property(nonatomic,weak) id<WKNavigationDelegate> navigationDelegate;
- (WKNavigation *)loadRequest:(NSURLRequest *)request;
- (void)stopLoading;
@end
#endif
#endif
