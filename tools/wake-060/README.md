# 伊森离线增强 · Optional offline speech enhancement

> 仅供 0.6.0 和 0.6.1 的历史构建复查。0.6.2 及更高版本通过伊森助手下载到独立用户目录，请勿把旧脚本或模型放进程序目录。旧版更新受阻时请参阅[升级说明](../../docs/UPDATES.md)。

Windows x64 的可选本地组件。默认无需安装，未开启增强时只走原有 Windows 语音路径。用户开启后，识别助手按当前会话复核姓名和少量常用中文口令。它不会独立打开麦克风，也不上传语音。主程序仍控制麦克风权限、工作范围、唤醒时限和动作执行。

## 下载或离线导入

使用 64 位 PowerShell，在本项目根目录执行。把示例中的 `D:\StarLatitude\voice` 换成包含本版 `StarLatitude.Voice.exe` 的现有目录。安装脚本只写入该目录下新建的 `wake-kws` 文件夹，不会启动程序、加载下载的库或修改系统设置。

```powershell
.\tools\wake-060\Get-WakeModel.ps1 -OutputParent 'D:\StarLatitude\voice' -Download
```

也可以由用户自行从上游下载两份固定版本的原始归档，然后在断网环境导入。请保留文件格式，无需安装 Python。

```powershell
.\tools\wake-060\Get-WakeModel.ps1 -OutputParent 'D:\StarLatitude\voice' -ModelArchive '.\sherpa-onnx-kws-zipformer-zh-en-3M-2025-12-20.tar.bz2' -RuntimeArchive '.\sherpa_onnx_core-2.0.4-py3-none-win_amd64.whl'
```

脚本先核对两个归档的 SHA-256，再提取并核对六个指定文件，共约 28 MiB。已有目录完整则复用，有差异则停止，原文件保留。助手每次开启增强时也会校验文件。安装后重新开启语音控制并勾选离线增强。想退回原有方式时取消勾选即可。文件不齐或版本不符会提示增强不可用并使用 Windows 识别。

## 使用边界

- 仍需对应语言的 Windows 本地语音识别支持。这是同一次发言的关键词复核，不能代替通用听写。
- 中文增强支持“伊森”、桌面常用导航和游戏起落架短句。口令单说时仍须先唤醒，或由用户主动开始听取指令。切换场景后不跨用词表。
- 英文增强只补充带称呼的 `Hey Eason`、`Hi Eason`、`Hello Eason` 等。单独的 Eason 留给 Windows 语法识别，降低普通对话里 reason、season 的误唤风险。
- 请尽量一次只说一个动作。否定句、疑问句和复合句的语音识别有局限，测试或嘈杂环境下请先关闭实际游戏控制。此组件不提供任何安全承诺。

## Sources and validation

[Model archive](https://github.com/k2-fsa/sherpa-onnx/releases/download/kws-models/sherpa-onnx-kws-zipformer-zh-en-3M-2025-12-20.tar.bz2) · [Runtime archive](https://pypi.org/project/sherpa-onnx-core/2.0.4/#files) · [sherpa-onnx project license](https://github.com/k2-fsa/sherpa-onnx/blob/v2.0.4/LICENSE) · [ONNX Runtime license](https://github.com/microsoft/onnxruntime/blob/main/LICENSE) · [Pretrained models](https://k2-fsa.github.io/sherpa/onnx/kws/pretrained_models/index.html)

The optional model and runtime binaries are not part of the public build. The code license does not establish redistribution rights for all model weights. Review the terms of each upstream artifact before use or redistribution.

On Windows x64, set `-OutputParent` to the directory containing the current voice helper. Run one command above for an explicit download or local import. Both archives and all six extracted files must match the pinned SHA-256 digests. No Python installation, cloud recognition or background microphone is required. If validation fails, existing files are left alone and Windows recognition remains available. A spoken command without a name is never marked as an addressed request. English enhancement handles named greetings. Mandarin also checks a small set of full desktop and gear phrases in the current context.

The following optional test uses in-memory synthetic speech, never accesses a physical microphone or keyboard and never launches the desktop app. The tests require the Windows SDK and corresponding local speech packages.

```powershell
$env:SL_WAKE_DIR = 'D:\StarLatitude\voice\wake-kws'
$env:SL_WAKE_PCM = '1'
$env:SL_WAKE_ACTIONS = '1'
node --test tools/wake-060/test-offline.cjs
```
