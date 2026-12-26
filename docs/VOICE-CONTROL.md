# 伊森语音控制 · Voice control

适用星纬 0.5.1。听见登舰欢迎语不代表开了麦。新装默认打开内置声音，**语音控制和常驻监听默认关闭**。只听简报、警报和欢迎语无需授权麦克风。

## 先试麦，再授权

1. 在电脑打开「语音控制」，检查本地语音包，选普通话或英语。说的语言要和识别语言一致。Windows 若缺对应语言的语音组件，请先安装。系统默认输入、指定麦克风和手机传音可能支持不同的语言。请以本机检查结果为准。
2. 选输入，点「测试麦克风」。10 秒内只看电平，不识别指令。选择手机并不会开始收音。手机试麦时只发送电平，电脑收到的不是语音片段。
3. 选「按键唤醒」或「常驻唤醒」，点「确认设置 → 同意并开启」。建议先在安全位置试一句只读查询。想停用可直接关闭。
4. 按键模式可用实体键盘或配好的桌面控制台。在游戏前台默认用小键盘加号或 Shift 加等号，可自定义最多三个键。常驻时可说「伊森」「你好 Eason」「在吗 Eson」「Hey Eson」。单说「你好」「在吗」「Hey」不会唤醒。听见应答后，6 秒内说一条指令，也可以连说「伊森，放下起落架」。一次只说一件事。超时后按键模式停听，常驻模式继续等待唤醒词。
5. 常驻模式在游戏中步行或入座时都可能使用麦克风和 CPU。仅离开驾驶席不足以保证停麦。电脑锁屏、挂起或输入变化时检查连接和权限。周围谈话及扬声器回放有误触发风险，按键唤醒更适合嘈杂环境。

### 选用手机麦克风

- **唤醒与收音**　手机与副屏不设唤醒按钮。开启常驻后可喊「伊森」，按键模式使用电脑键盘或已配置的桌面控制台。
- **从手机收音**　安卓 0.2.1-beta.12 和鸿蒙 0.1.6 调试版选「手机仪表盘」，用应用扫码，电脑上允许触控并选择手机输入。麦克风选「仅本次使用」「始终允许」或「取消授权」。始终允许只记住使用前台仪表时的授权选择，系统权限到期需重新确认。仅本次随本次连接结束。切后台会停麦。安卓和鸿蒙的仪表顶部不显示常驻麦克风栏。按系统返回可暂停收音、管理麦克风或断开配对。系统权限可到手机系统设置撤销。
- **其他接收器**　鸿蒙 0.1.6 指定设备调试版请先选授权方式，再用应用扫码。iPhone、iPad、浏览器、纯副屏和手输电脑地址的连接都使用电脑麦克风。旧安卓 beta.9 的专用码仅供兼容。详见[接收器说明](RECEIVERS.md)。
- **结束与恢复**　手机锁屏、离开前台、掉线或撤回权限会停麦。安卓旋转后自动恢复待命，不会自动复录。收音中按系统返回键可立即停止，常驻监听请在电脑重新确认。仪表可继续显示。若连接已丢失，先重新配对。不要分享配对码、链接或日志里的私有信息。

## 常用说法

在「语音控制 → 怎么说」里查口令。每个说法单独使用。操作后请看仪表回传，查资料只会打开星纬界面。

### 电源与飞行 · Power and flight

驾驶席 · 先接通主电源，再分别给各系统供电。

| 用途 | 中文 | English |
|---|---|---|
| 主电源 | 打开电源、关闭电源 | turn on main power, turn off main power |
| 引擎 | 打开引擎、关闭引擎 | turn on engines, turn off engines |
| 护盾 | 打开护盾、关闭护盾 | turn on shields, turn off shields |
| 武器电源 | 打开武器电源、关闭武器电源 | turn on weapon power, turn off weapon power |
| 起落架 | 放下起落架、收起起落架 | gear down, gear up |
| 飞行耦合 | 开启耦合、关闭耦合 | coupled mode on, coupled mode off |
| 灯光 | 打开灯光、关闭灯光 | lights on, lights off |
| 垂直起降 | 开启垂直起降、关闭垂直起降 | vertical mode on, vertical mode off |
| 机翼 | 展开机翼、收起机翼 | deploy wings, fold wings |
| 舱门 | 打开舱门、关闭舱门 | open the doors, close the doors |
| 门锁 | 锁定舱门、解锁舱门 | lock the doors, unlock the doors |
| 塔台 | 呼叫塔台、请求起飞、请求降落 | contact ATC, request takeoff, request landing |

### 量子与模式 · Quantum and modes

驾驶席 · 开关量子只切换导航模式。跃迁途中不执行。采矿、打捞需要对应船型。

| 用途 | 中文 | English |
|---|---|---|
| 量子导航 | 打开量子、关闭量子、进入量子导航模式、退出量子导航模式 | quantum mode, exit quantum mode |
| 飞行与巡航 | 切回飞行模式、切换巡航模式 | flight mode, cruise mode |
| 战斗与武器 | 切换战斗模式、切换武器模式 | combat mode, guns mode |
| 扫描 | 切换扫描模式 | scan mode |
| 采矿与打捞 | 切换采矿模式、切换打捞模式 | mining mode, salvage mode |
| 过载保护 | 打开过载保护、关闭过载保护 | turn on g safe, turn off g safe |
| 瞄准辅助 | 打开瞄准辅助、关闭瞄准辅助 | turn on enhanced stick precision, turn off enhanced stick precision |
| 近距辅助 | 打开近距辅助、关闭近距辅助 | turn on proximity assist, turn off proximity assist |
| 高级显示 | 打开高级抬头显示、关闭高级抬头显示 | turn on advanced hud, turn off advanced hud |

### 炮手与火控 · Gunnery

驾驶员和炮手均可尝试交替射击、前后置瞄准。其余火控开关需要对应炮位开放。打开面板不会切换游戏席位。

| 用途 | 中文 | English |
|---|---|---|
| 交替射击 | 开启交替射击、关闭交替射击、改为齐射 | turn on staggered fire, turn off staggered fire |
| 前后置瞄准 | 切换前置瞄准、切换后置瞄准 | lead pip, lag pip |
| 云台锁定 | 打开云台锁定、关闭云台锁定 | turn on gimbal lock, turn off gimbal lock |
| 增光与夜视 | 打开夜视、关闭夜视 | turn on night vision, turn off night vision |
| 精确瞄准线 | 打开精确瞄准线、关闭精确瞄准线 | turn on precision lines, turn off precision lines |
| 独立瞄准点 | 打开单独瞄准点、关闭单独瞄准点 | turn on single pips, turn off single pips |
| 准星淡出 | 打开瞄准点淡出、关闭瞄准点淡出 | turn on fading pips, turn off fading pips |
| 炮手面板 | 打开炮手面板、查看火控面板 | gunner panel |

### 星图与仪表 · Map and dashboard

这里切换的是星纬画面。查看地点不会修改游戏里的航线。

| 用途 | 中文 | English |
|---|---|---|
| 打开或收起星图 | 打开星图、关闭星图、打开地图、打开量子地图 | open map, close map |
| 星图定位 | 查看十八区、查看奥里森、查看戴玛尔 | show Area18, show Orison, show Daymar |
| 量子读数 | 切换量子单位、切换秒数、切换量子距离 | switch quantum units, show seconds, show quantum distance |
| 工程面板 | 打开工程面板 | engineering |
| 合约 | 打开任务面板、任务详情 | contracts |
| 返回 | 返回、回到仪表盘 | go back |

### 船内与步行 · Ship and station interiors

按当前地图可用的楼层和舱室切换。船名、地点和甲板名都可以在上面搜索。

| 用途 | 中文 | English |
|---|---|---|
| 舰内导航 | 打开舱位图、船内导航 | ship layout |
| 货物配载 | 查看货物、查看货网格、查看货仓 | cargo grid |
| 医疗舱和范围 | 查看医疗舱、查看医疗复活范围 | medical bay, respawn range |
| 武备 | 查看本舰武器 | armory |
| 步行导航 | 打开步行导航、十八区步行导航、奥里森步行导航 | walking map, walking map of AREA18 |
| 上下楼 | 下一层、上一层、上楼、下楼 | next level, previous level, go upstairs, go downstairs |
| 楼层与甲板 | 第一层、切换第二层、第三层、切到上层甲板 | first floor, second floor, third floor, switch to Bridge |

### 价格与资料 · Prices and reference

按本地资料查询，价格和库存以游戏内为准。

| 用途 | 中文 | English |
|---|---|---|
| 船价与售点 | 北极星多少钱、银河在哪买、铁甲突袭多少钱 | how much is the Polaris, where to buy the Galaxy |
| 出厂武器 | 北极星的武器配置、银河的默认武器配置 | show Polaris weapons, Galaxy loadout |
| 量子引擎售点 | 一级量子引擎哪里买、二级量子引擎哪里买、三级量子引擎在哪买、四级量子引擎在哪买 | find size one quantum drive, find size two quantum drive, find size three quantum drive, find size four quantum drive |
| 矿表与分布 | 查看矿表、查看矿产分布、量子矿在哪挖 | show mineral list, where to mine Quantainium |

### 任务简报与监听 · Briefings and listening

没有最近播放记录时，重播不会启动其他简报。想停止这次监听，直接说取消。

| 用途 | 中文 | English |
|---|---|---|
| 重播简报 | 重播PV、重播围攻奥里森、重播玛瑙设施、重播哈索尔、重播尼克斯一、重播战术打击群 | replay last briefing, replay siege of orison, replay onyx, replay hathor, replay nyx one, replay tactical strike group |
| 结束监听 | 取消、停止监听 | cancel |

### 执行条件

- 只读查询可在游戏正常步行或已识别的席位使用。矿表可按船采、车采、手采筛选，点矿种进入分布。点「矿表」回到原筛选。页面上的丰度、价格和装备来自参考快照，缺记录无法证明游戏中不存在。
- 船价只查购买，不含租赁。武器只查对应型号的出厂火炮，变体缺表不借基础型的数据，不列个人改装、导弹或鱼雷。量子引擎按尺寸查，当前参考表 S4 尚无确认的在售记录。
- 楼层依赖舰内图及当前页面。不存在的楼层、没有对应资料的船型、不可用的模式和缺权限的操作可能不会执行。查询遇到紧急警告、换船、断连或切入后台会关闭。
- 在游戏设置把「本地服务访问」设为「外部」，「游戏遥测」「游戏遥测操作」都选「是」。驾驶员可以请求起落架、耦合、灯光、垂直起降、舱门、门锁和塔台，以及游戏当前开放的供电、飞行辅助、机翼和模式切换。炮位火控单独检查炮位身份和开关回传。
- 换座、切船、回传缺失、状态已满足或控制凭证失效时，不自动补发。呼叫塔台的请求已发送也不代表塔台批准。不会代替玩家开火、接受合约或驾驶。

## English quick start

Playback is enabled for built-in sounds on a fresh install. Voice control and wake-word listening are off. Open Voice Control, check the Windows speech language, choose an input and test levels for ten seconds. Select a mode, then Review settings → Allow and enable. Press the voice key or say “Eason” or “Hey Eson” in wake-word mode. A greeting alone will not wake Eason. Speak one command within six seconds. Use the English column above with English recognition.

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
