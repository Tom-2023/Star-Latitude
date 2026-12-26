# 星纬副屏 · macOS 开发说明

正式的本机开发路径保留 Swift。测试者使用带 macOS SDK 的 Xcode 环境，在此目录执行 `sh build.sh`。这会在 `../../out/macOS` 下生成通用应用。执行 `sh build.sh --objc` 会改用相同的系统 SDK，在独立的 objc 子目录编译与 Windows 交叉构建相同的 Objective-C 源码。两种本地开发构建都只做临时签名。对外正式分发仍需[开发者签名与 Apple 公证](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution)。

## 代码边界与测试

- `Display.swift` 为本机 Swift 入口，`Display.m` 为同功能 Objective-C 入口。两者均使用 AppKit 和 [WKWebView](https://developer.apple.com/documentation/webkit/wkwebview)。网页由游戏电脑提供，原生层不接触游戏遥测口令，不注入脚本，也不上传日志。
- `SLPlatform.h` 在 Mac 使用实际系统头文件。Windows 测试构建只有本项目需要的 64 位 Objective-C 声明，不捆绑 Apple 框架或 SDK。
- `ReceiverCore.h` 供 Objective-C 使用，包含内网地址校验与日志白名单。Swift 端保留独立实现。拒绝连接外部地址、非指定端口、额外路径、用户信息和查询参数。主文档只能导航到已确认的同一根地址。没有为任意网络加载放宽 ATS。
- `Info.plist` 只声明[局域网用途](https://developer.apple.com/documentation/bundleresources/information-property-list/nslocalnetworkusagedescription)和三个内网地址段。图标 `Display.icns` 封装主项目 256 像素原版图。
- Windows 工作树根目录用 `python tools/build-mac-receiver.py` 离线编译测试包。构建依赖、摘要和目录要求见脚本。执行 `python tools/test-mac-receiver.py` 核对压缩包权限、二进制结构、签名摘要、地址输入与脱敏日志。Windows 端结果不能代替 Mac 实机验证。
- 真机需在 Intel 和 Apple 芯片各测一次启动、连接授权、全屏切换、主机断线、换主机、重新连接、保存与取消导出。对照测试见 `试用说明.md`。发布前另需由 Mac 执行 `codesign --verify --deep --strict --verbose=2` 核对应用，并在设置不变的干净环境测试下载后的首次启动。
