# 伊森语音控制 · Voice control

适用星纬 0.5.0。听见登舰欢迎语不代表开了麦。新装默认打开内置声音，**语音控制和常驻监听默认关闭**。只听简报、警报和欢迎语无需授权麦克风。

## 先试麦，再授权

1. 在电脑打开「语音控制」，检查本地语音包，选普通话或英语。说的语言要和识别语言一致。Windows 若缺对应语言的语音组件，请先安装。系统默认输入、指定麦克风和手机传音可能支持不同的语言。请以本机检查结果为准。
2. 选输入，点「测试麦克风」。10 秒内只看电平，不识别指令。选择手机并不会开始收音。手机试麦时只发送电平，电脑收到的不是语音片段。
3. 选「按键唤醒」或「常驻唤醒」，点「确认设置 → 同意并开启」。建议先在安全位置试一句只读查询。想停用可直接关闭。
4. 按键模式可用实体键盘或配好的桌面控制台。在游戏前台默认用小键盘加号或 Shift 加等号，可自定义最多三个键。常驻模式先叫「伊森」或 “Eason”。听见应答后，6 秒内说一条指令，也可以连说「伊森，放下起落架」。一次只说一件事。超时后按键模式停听，常驻模式继续等待唤醒词。
5. 常驻模式在游戏中步行或入座时都可能使用麦克风和 CPU。仅离开驾驶席不足以保证停麦。电脑锁屏、挂起或输入变化时检查连接和权限。周围谈话及扬声器回放有误触发风险，按键唤醒更适合嘈杂环境。

### 选用手机麦克风

- **唤醒与收音**　手机与副屏不设唤醒按钮。开启常驻后可喊「伊森」，按键模式使用电脑键盘或已配置的桌面控制台。
- **从手机收音**　安卓 0.2.1-beta.12 和鸿蒙 0.1.6 调试版选「手机仪表盘」，用应用扫码，电脑上允许触控并选择手机输入。麦克风选「仅本次使用」「始终允许」或「取消授权」。始终允许只记住使用前台仪表时的授权选择，系统权限到期需重新确认。仅本次随本次连接结束。切后台会停麦。安卓和鸿蒙的仪表顶部不显示常驻麦克风栏。按系统返回可暂停收音、管理麦克风或断开配对。系统权限可到手机系统设置撤销。
- **其他接收器**　鸿蒙 0.1.6 指定设备调试版请先选授权方式，再用应用扫码。iPhone、iPad、浏览器、纯副屏和手输电脑地址的连接都使用电脑麦克风。旧安卓 beta.9 的专用码仅供兼容。详见[接收器说明](RECEIVERS.md)。
- **结束与恢复**　手机锁屏、离开前台、掉线或撤回权限会停麦。安卓旋转后自动恢复待命，不会自动复录。收音中按系统返回键可立即停止，常驻监听请在电脑重新确认。仪表可继续显示。若连接已丢失，先重新配对。不要分享配对码、链接或日志里的私有信息。

## 常用说法

下表是两种识别语言的例句。请按照游戏回传判断是否完成。显示资料只打开星纬本地页面，不修改装配、购买物品或接受任务。

| 用途 | 中文 | English |
|---|---|---|
| 星图、距离 | 打开星图、显示剩余距离 | open map, show distance |
| 舱图、楼层 | 舰内导航、下一层、第二层 | ship layout, next deck, second floor |
| 船价与出厂火炮 | 北极星多少钱、北极星的武器配置 | how much is the Polaris, show Polaris weapons |
| 量子引擎 | 二级量子引擎哪里买 | find size two quantum drive |
| 矿种和地点 | 查看矿表、量子矿在哪挖 | show mineral list, where to mine Quantainium |
| 工程与任务 | 打开工程面板、任务详情 | engineering panel, mission details |
| 任务回看 | 重播围攻奥里森 | replay Siege of Orison |
| 驾驶操作 | 放下起落架、打开护盾、展开机翼 | gear down, turn on shields, open the wings |
| 炮位操作 | 打开交替射击、打开夜视 | turn on staggered fire, enable night vision |

- 只读查询可在游戏正常步行或已识别的席位使用。矿表可按船采、车采、手采筛选，点矿种进入分布。点「矿表」回到原筛选。页面上的丰度、价格和装备来自参考快照，缺记录无法证明游戏中不存在。
- 船价只查购买，不含租赁。武器只查对应型号的出厂火炮，变体缺表不借基础型的数据，不列个人改装、导弹或鱼雷。量子引擎按尺寸查，当前参考表 S4 尚无确认的在售记录。
- 楼层依赖舰内图及当前页面。不存在的楼层、没有对应资料的船型、不可用的模式和缺权限的操作可能不会执行。查询遇到紧急警告、换船、断连或切入后台会关闭。
- 在游戏设置把「本地服务访问」设为「外部」，「游戏遥测」「游戏遥测操作」都选「是」。驾驶员可以请求起落架、耦合、灯光、垂直起降、舱门、门锁和塔台，以及游戏当前开放的供电、飞行辅助、机翼和模式切换。炮位火控单独检查炮位身份和开关回传。
- 换座、切船、回传缺失、状态已满足或控制凭证失效时，不自动补发。呼叫塔台的请求已发送也不代表塔台批准。不会代替玩家开火、接受合约或驾驶。

## English quick start

Playback is enabled for built-in sounds on a fresh install. Voice control and wake-word listening are off. Open Voice Control, check the Windows speech language, choose an input and test levels for ten seconds. Select a mode, then Review settings → Allow and enable. Press the voice key or say “Eason” in wake-word mode. Speak one command within six seconds. Use the English column above with English recognition.

Say Eason or use Numpad + or Shift + = in the foreground game after enabling the chosen wake mode. No on-screen wake button is required. Android beta.12 and the HarmonyOS 0.1.6 test build use the native phone dashboard QR. Select Once, Always while using the dashboard or Cancel. OS microphone access is still required. Leaving the foreground stops capture. Use the PC microphone for browsers, iOS or display-only mode.

Wake-word mode may remain active when walking or seated. Turn it off to stop listening. Read-only lookups never purchase or equip anything. Deck availability depends on the current location and map. Flight and turret actions require the correct seat, live state and the game's permission. Check the actual game response.

## 数据与实现

星纬在 Windows 本机按固定句式识别，不保存录音、转写和指令历史。`voice-input-v1.json` 只存版本、语言、三项开关和可选输入标识。手机收音与仪表传输分开，仪表仍使用局域网 HTTP 和 WebSocket，只在可信专用网络使用。手机原生语音走独立的加密连接。技术细节见[手机麦克风](PHONE-MIC-050.md)。

| 位置 | 作用 |
|---|---|
| `star-big-title-0.3.0/build/VoiceInput.cs` 及配套输入模块 | `--probe` 核对语言，`--devices` 枚举设备，`--meter` 试麦，`--input` 本地固定语法，兼容 `--listen`。 |
| `star-big-title-0.3.0/src/voice-commands.cjs`、`voice-library.cjs`、`voice-engine.cjs`、`voice-service.cjs` | 词表白名单、进程与输入选择、权限、唤醒时限和回执。 |
| 同目录 `release.cjs`、`settings/voice.js`、`settings/voice.css` | 主程序、授权和示例。前端仅列精选例句，不将完整词表打进网页。 |
| `MERIDIAN-1.2/app/src/voice-guard.cjs`、`voice-actions.cjs`、`panel-session.cjs` | 复核游戏状态、岗位、采样和控制权限。 |
| 同目录 `voice-view-relay.cjs`、`renderer/v5/voice-views.js`、`voice-catalog.js`、`voice-catalog-data.cjs` | 查询只传受限意图和标准标识。页面回执与游戏动作确认分离。 |

## 离线回归

从工程根目录执行。使用隔离目录并将 `TEMP`、`TMP` 和 `SL_QA_CAPTURE` 指到其中。下列检查以模拟状态、模拟对端或本地资源运行，无需真实麦克风。手机验证范围见[手机麦克风](PHONE-MIC-050.md)。

```powershell
node --test --test-skip-pattern="native offline language metadata|Windows device enumeration|authentic replies" tools/test-phone-mic.cjs tools/test-phone-mic-v2.cjs tools/test-voice-devices.cjs tools/test-voice-input.cjs
node tools/test-microphone-settings.cjs
node tools/test-voice-catalog.cjs
```

## 平台依据

微软文档涵盖 [语言包与支持语言](https://learn.microsoft.com/en-us/windows/apps/develop/input/specify-the-speech-recognizer-language)、[固定识别语法](https://learn.microsoft.com/en-us/windows/apps/develop/input/define-custom-recognition-constraints)、[连续会话事件](https://learn.microsoft.com/en-us/windows/apps/develop/input/enable-continuous-dictation) 和 [系统设置深链](https://learn.microsoft.com/en-us/windows/apps/develop/launch/launch-settings-app)。使用固定命令语法，不启用自由听写。
