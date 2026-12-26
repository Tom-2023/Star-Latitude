// Receiver-only macOS target. No access to game files or executable commands.
import AppKit
import WebKit

func address(_ raw: String) -> URL? {
    guard raw.utf8.count <= 1024 else { return nil }
    var s = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
    guard s.count < 65 else { return nil }
    if s.hasPrefix("http://") { s.removeFirst(7) }
    if s.hasSuffix("/") { s.removeLast() }
    let parts = s.split(separator: ":", omittingEmptySubsequences: false)
    guard parts.count == 1 || parts.count == 2 else { return nil }
    let port = parts.count == 2 ? String(parts[1]) : "42880"
    guard let value = Int(port), String(value) == port, (42880...42885).contains(value) else { return nil }
    let ip = parts[0].split(separator: ".", omittingEmptySubsequences: false)
    guard ip.count == 4, ip.allSatisfy({ x in
        guard let octet = UInt8(x) else { return false }
        return String(octet) == String(x)
    }), let second = Int(ip[1]) else { return nil }
    guard ip[0] == "10" || (ip[0] == "172" && (16...31).contains(second)) ||
        (ip[0] == "192" && second == 168) else { return nil }
    return URL(string: "http://\(parts[0]):\(value)/")
}

// This is an allowlist, never a filtered copy of the page, an NSError or its URL.
private final class DiagnosticJournal {
    enum Event: String {
        case open = "OPEN", badAddress = "BAD_ADDRESS", connect = "CONNECT", blocked = "BLOCKED"
        case loaded = "LOADED", reset = "RESET", webStopped = "WEB_STOPPED"
        case failed = "FAILED", http = "HTTP"
    }
    private let started = ProcessInfo.processInfo.systemUptime
    private var records = [String]()
    func note(_ event: Event, _ value: Int = 0) {
        let seconds = min(86400,max(0,Int(ProcessInfo.processInfo.systemUptime - started)))
        var safe = 0
        if event == .failed && [-1000,-1001,-1003,-1004,-1005,-1006,-1009,-1011,-1022,-1200].contains(value) {
            safe = value
        }
        if event == .http && (100...599).contains(value) { safe = value }
        if records.count >= 64 { records.removeFirst() }
        records.append("+\(seconds) | \(event.rawValue) | \(safe)")
    }
    func text() -> String {
        #if arch(arm64)
        let cpu = "arm64"
        #else
        let cpu = "x86_64"
        #endif
        let major = ProcessInfo.processInfo.operatingSystemVersion.majorVersion
        return (["Star Latitude Display 0.2 (macOS, Swift build)", "macOS major = \(major)",
                 "architecture = \(cpu)", "LOADED means the page loaded. It does not confirm pairing.",
                 "Elapsed seconds since launch | event | allowlisted code"] + records).joined(separator:"\n") + "\n"
    }
}

final class Display: NSObject, NSApplicationDelegate, WKNavigationDelegate {
    private let journal = DiagnosticJournal()
    private var window: NSWindow!
    private var origin: URL?
    private var panel: WKWebView?
    private let input = NSTextField(string: "")
    private let message = NSTextField(wrappingLabelWithString: "只在可信局域网内连接。主机上选择副屏布局，再打开配对码。")
    func applicationDidFinishLaunching(_ note: Notification) {
        journal.note(.open)
        let menu = NSMenu()
        let item = NSMenuItem()
        menu.addItem(item)
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "断开并更换主机", action: #selector(disconnect), keyEquivalent: "d").target = self
        appMenu.addItem(withTitle: "导出脱敏诊断…", action: #selector(exportLog), keyEquivalent: "l").target = self
        appMenu.addItem(withTitle: "退出星纬副屏", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        item.submenu = appMenu
        let edit = NSMenuItem()
        menu.addItem(edit)
        let edits = NSMenu(title: "编辑")
        edits.addItem(withTitle: "拷贝", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edits.addItem(withTitle: "粘贴", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edits.addItem(withTitle: "全选", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        edit.submenu = edits
        NSApp.mainMenu = menu
        window = NSWindow(contentRect:NSRect(x:0,y:0,width:840,height:552),
                          styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.collectionBehavior = [.fullScreenPrimary]
        window.minSize = NSSize(width:540,height:410)
        window.title = "星纬   /   DISPLAY"
        window.isReleasedWhenClosed = false
        window.center()
        reset()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
    }
    @objc func exportLog() {
        let save = NSSavePanel()
        save.nameFieldStringValue = "StarLatitude-display-diagnostics.txt"
        save.message = "仅保存系统主版本、架构和最近 64 条连接事件。不含地址、口令或配对码，不自动发送。"
        guard save.runModal() == .OK, let url = save.url else { return }
        do { try journal.text().write(to:url,atomically:true,encoding:.utf8) }
        catch {
            let alert = NSAlert()
            alert.messageText = "未能保存诊断文件"
            alert.informativeText = "请换一个可写入的文件夹重试。"
            alert.runModal()
        }
    }
    @objc func disconnect() {
        journal.note(.reset)
        reset()
    }
    private func reset() {
        input.stringValue = ""
        message.stringValue = "只在可信局域网内连接。主机上选择副屏布局，再打开配对码。"
        origin = nil
        panel?.navigationDelegate = nil
        panel?.stopLoading()
        panel = nil
        let home = NSView(frame:window.contentView!.bounds)
        home.wantsLayer = true
        home.layer?.backgroundColor = NSColor(srgbRed:0.04,green:0.10,blue:0.14,alpha:1).cgColor
        let title = NSTextField(labelWithString:"这台 Mac 作为副屏")
        title.textColor = .white
        title.font = NSFont.systemFont(ofSize:30,weight:.semibold)
        input.placeholderString = "192.168.1.20:42880"
        input.font = NSFont.monospacedDigitSystemFont(ofSize:21,weight:.regular)
        input.target = self
        input.action = #selector(connect)
        let button = NSButton(title:"连接并全屏",target:self,action:#selector(connect))
        button.bezelStyle = .rounded
        button.controlSize = .large
        message.font = NSFont.systemFont(ofSize:14)
        message.textColor = NSColor(srgbRed:0.76,green:0.88,blue:0.95,alpha:1)
        let status = NSTextField(labelWithString:"STAR LATITUDE    /    DISPLAY      ·      ⌘ D  更换主机")
        status.textColor = NSColor(srgbRed:0.48,green:0.87,blue:0.84,alpha:1)
        let save = NSButton(title:"导出脱敏诊断…  ⌘L",target:self,action:#selector(exportLog))
        save.bezelStyle = .rounded
        save.controlSize = .large
        let actions = NSStackView(views:[button,save])
        actions.orientation = .horizontal
        actions.spacing = 16
        let stack = NSStackView(views:[status,title,message,input,actions])
        stack.orientation = .vertical
        stack.alignment = .leading
        stack.spacing = 18
        stack.translatesAutoresizingMaskIntoConstraints = false
        home.addSubview(stack)
        NSLayoutConstraint.activate([stack.centerXAnchor.constraint(equalTo:home.centerXAnchor),
            stack.centerYAnchor.constraint(equalTo:home.centerYAnchor),
            stack.widthAnchor.constraint(equalToConstant:414), message.widthAnchor.constraint(equalTo:stack.widthAnchor),
            input.widthAnchor.constraint(equalTo:stack.widthAnchor)])
        window.contentView = home
        window.makeFirstResponder(input)
    }
    @objc func connect() {
        guard panel == nil else { return }
        guard let url = address(input.stringValue) else {
            journal.note(.badAddress)
            input.stringValue = ""
            message.stringValue = "请核对游戏电脑显示的副屏地址。这里不用粘贴口令或配对码。"
            return
        }
        input.stringValue = ""
        journal.note(.connect)
        origin = url
        let settings = WKWebViewConfiguration()
        settings.websiteDataStore = .nonPersistent()
        settings.preferences.javaScriptCanOpenWindowsAutomatically = false
        let view = WKWebView(frame:window.contentView!.bounds,configuration:settings)
        view.navigationDelegate = self
        view.autoresizingMask = [.width,.height]
        panel = view
        window.contentView = view
        window.makeFirstResponder(view)
        if !window.styleMask.contains(.fullScreen) { window.toggleFullScreen(nil) }
        view.load(URLRequest(url:url,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:12))
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard webView === panel, action.targetFrame?.isMainFrame == true, let url = action.request.url,
              url.scheme == "http", url.host == origin?.host, url.port == origin?.port, url.user == nil,
              url.password == nil, url.path == "/", url.query == nil, action.request.httpMethod == "GET",
              url.absoluteString == origin?.absoluteString else {
            if webView === panel { journal.note(.blocked) }
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }
    func webView(_ webView: WKWebView, decidePolicyFor reply: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        guard webView === panel else { decisionHandler(.cancel); return }
        let same = reply.isForMainFrame && reply.response.url?.absoluteString == origin?.absoluteString
        let status = (reply.response as? HTTPURLResponse)?.statusCode ?? 0
        journal.note(same ? .http : .blocked, same ? status : 0)
        let permitted = same && (200..<300).contains(status)
        decisionHandler(permitted ? .allow : .cancel)
        if !permitted && webView === panel {
            reset()
            message.stringValue = "这个地址没有返回副屏页面。请确认主机地址和端口，保持配对页打开。"
        }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if webView === panel { journal.note(.loaded) }
    }
    private func failed(_ webView: WKWebView, _ error: Error) {
        guard webView === panel, (error as NSError).code != NSURLErrorCancelled else { return }
        journal.note(.failed, (error as NSError).code)
        reset()
        message.stringValue = "连接失败。请核对 Wi-Fi、局域网权限和主机地址，保持配对页打开。可按 ⌘ L 导出诊断。"
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        failed(webView,error)
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        failed(webView,error)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        guard webView === panel else { return }
        journal.note(.webStopped)
        reset()
        message.stringValue = "副屏页面已停止运行，请重新连接。"
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}
let app = NSApplication.shared
let receiver = Display()
app.delegate = receiver
app.setActivationPolicy(.regular)
app.run()
