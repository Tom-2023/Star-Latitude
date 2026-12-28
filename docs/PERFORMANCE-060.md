# 星纬 0.6 · 资源占用与硬件对照

[English](#english) · 2026-12-28 · Windows 开发版 · 模拟遥测

**Windows x64**　安装和保留旧版建议预留 **4 GiB 磁盘**。开游戏后再看可用内存，单屏可先按 **4 GiB** 留量，多屏建议 **6 GiB**。这是给游戏波动、系统和星纬共同留的余量。内存紧张可先开「设置 → 显示校准 → 轻量模式」，只连接实际使用的屏幕。

测试机为 Ryzen 9 9950X3D、RTX 5090、128 GB 内存、三星 990 PRO。关闭游戏，五种画面各测两轮，手机也由电脑模拟绘制。下面是整机占用均值，不能据此推算游戏掉帧。 轻量模式默认关闭。打开后会减少背景更新次数、降低部分绘制分辨率和玻璃模糊强度。仪表数据、告警和控制保持原有处理频率。默认方案保留更细腻的动画。

## 0.6 最新轻量模式显存复测

主屏和副屏各 3840 × 2160，手机按 926 × 428 的可视区模拟，由电脑渲染。开发机为 Windows 11、Ryzen 9 9950X3D、RTX 5090、128 GB 内存、三星 990 PRO。没有启动游戏。每个场景在隔离进程内预热后采样约 9 秒，按专用显存均值比较。以下两列均使用轻量模式。新版启动时调整栅格化、帧缓冲与 2D 画布路径。切换时会立即精简动效，彻底退出再启动才会应用全部图形选项。较低分辨率可能进一步降低开销。

| 场景 | 调整前 MiB | 调整后 MiB | 降幅 |
|---|---:|---:|---:|
| 石墨设置 | 761 | 389 | 48.9% |
| 石墨待机 | 869 | 614 | 29.3% |
| 石墨巡航 | 1149 | 545 | 52.6% |
| 雾蓝设置 | 968 | 473 | 51.1% |
| 雾蓝待机 | 1062 | 638 | 39.9% |
| 雾蓝巡航 | 999 | 617 | 38.2% |

换用 1392 × 900 的主窗口和 1920 × 1080 副屏，模拟手机保持原尺寸，石墨三项依次为 631 → 239、714 → 318、727 → 319 MiB。双 4K 的六个场景中有两项达到显存减半的目标。多次采样会随驱动缓存和后台任务变化。关闭伊森在独立静音识别测试中少用约 124 MiB 工作集，是否加载语音组件会影响结果。开启可选的本地唤醒增强后，语音进程的预热峰值由约 141 升到 192 MiB。没有在 RTX 4060 或 i9-11900K 上实测。

**English**  The latest Lightweight mode test used two 3840 × 2160 views and a simulated 926 × 428 phone on the same PC. The game was closed. With a fresh app launch, measured dedicated GPU memory fell by 29–53% across the six cases above. Lower resolutions may reduce the load further. Restart to apply all graphics changes. Hardware projections below are estimates.

## 早期默认与轻量模式对照

下列数字为调整显存之前的另一组样本，用于了解 CPU、内存和磁盘开销。

| 画面 · 默认 → 轻量 | 全机 CPU | GPU 忙碌 | 工作集 MiB | 独占显存 MiB |
|---|---:|---:|---:|---:|
| 仅主界面 | 2.76% → 1.12% | 2.88% → 1.54% | 549 → 536 | 395 → 577 |
| 三屏待机 | 3.80% → 2.13% | 3.96% → 2.49% | 976 → 969 | 457 → 734 |
| 三屏巡航 | 6.42% → 4.44% | 5.81% → 3.47% | 1,361 → 1,255 | 912 → 700 |
| 三屏战斗 | 5.82% → 4.07% | 5.19% → 2.83% | 1,445 → 1,311 | 644 → 680 |
| 三屏量子 | 5.06% → 3.86% | 4.35% → 2.86% | 1,283 → 1,239 | 550 → 732 |

三屏巡航节省了 31.0% 的 CPU 时间和 40.2% 的 GPU 忙碌时间，工作集减少约 107 MiB。三屏战斗的工作集减少约 134 MiB。其他四种画面的显存均值都升高了。需要优先降低显存时，先关掉闲置副屏，再在自己的电脑上对照两个模式。

| 全部场景的最高单次采样 | 全机 CPU | GPU | 工作集 MiB | 专用显存 MiB | 进程专用提交 MiB |
|---|---:|---:|---:|---:|---:|
| 默认 | 7.96% | 6.76% | 1536 | 1045 | 1924 |
| 轻量 | 6.15% | 4.42% | 1391 | 943 | 1925 |

## 三屏巡航开销在哪里

| 进程 · Process | 全机 CPU | 工作集 MiB |
|---|---:|---:|
| 图形进程 · GPU process | 3.97% → 2.59% | 407 → 299 |
| 副屏 · Second display | 1.02% → 1.03% | 241 → 241 |
| 菜单 · Main window | 0.89% → 0.27% | 194 → 193 |
| 模拟手机 · Phone simulation | 0.41% → 0.41% | 224 → 226 |
| 主进程 · Main process | 0.12% → 0.12% | 133 → 133 |
| 工具 · Utilities | 0.02% → 0.02% | 161 → 161 |

图形进程负责合成多块画面。上表这一行计的是它本身使用的 CPU 和内存。手机真机使用时网页在手机上绘制。测试机同时绘制了模拟手机，不能把这一行简单扣除当作真机结果。

## 硬盘与内存

- 系统盘与安装盘可能不同。下载、解压和回退需要空间。若跨盘安装，也请为个人目录、缓存和临时目录留空间。导出的分享图、视频和手工保留的旧版另计。
- 包体参考　已发布 0.5.2 的 Windows ZIP 为 402.9 MiB，解压后文件合计 658.7 MiB。0.6 包体需按最终压缩件复核。
- 每轮在全新的隔离配置目录运行约 96 秒。四轮目录峰值各为 6.80～6.83 MiB，默认与轻量差约 0.02 MiB。稳定画面期间每段净增长最多约 1 KiB。该值只计新建缓存与配置的文件大小变化，不能替代硬盘活动时间、总写入量或 SSD 吞吐量。进程 I/O 还包含管道通信，已排除。
- 本地回放的单独模拟测试写入 86,400 条模拟遥测，共约 23.6 MiB。数据量受场景、频率、保留时长影响，录制视频所需磁盘另计。
- 工作集按进程相加，可能重复计入共享页。提交、共享显存、独占显存和工作集不能相加。显存由驱动分配和复用，短测会波动。

## 其他硬件只做量级参考 · Illustrative estimates

只在 9950X3D 和 RTX 5090 上测过星纬。为回答相同工作量换一台机器大概占多少，下面假设消耗与公开性能指数成反比。算式为「基准负载 × 测试机指数 ÷ 目标指数」。第二列是外部指数，第三列是假如基准机器显示 5%，最后一列取上面的巡航负载。CPU 与显卡分开看。不要用它们相加，也不要把百分比从游戏 FPS 中扣掉。

CPU 取 [ComputerBase 多核应用综合成绩](https://www.computerbase.de/artikel/prozessoren/amd-ryzen-9-9950x3d-test.91531/seite-3)。桌面程序会受单线程、调度、大小核、缓存以及游戏负载影响，换算只给出相对预算。

| CPU | 指数 | 假设 5% | 巡航 · 默认 → 轻量 |
|---|---:|---:|---:|
| Ryzen 9 9950X3D | 95 | 5.0% | 6.4% → 4.4% |
| Ryzen 7 9800X3D | 61 | 7.8% | 10.0% → 6.9% |
| Core i9-14900K | 80 | 5.9% | 7.6% → 5.3% |
| Ryzen 7 7800X3D | 50 | 9.5% | 12.2% → 8.4% |
| Ryzen 9 7950X3D | 83 | 5.7% | 7.4% → 5.1% |
| Ryzen 5 7600X3D | 39 | 12.2% | 15.7% → 10.8% |
| Core Ultra 9 285K | 91 | 5.2% | 6.7% → 4.6% |

显卡参考 [Tom’s Hardware 1440p Ultra 光栅游戏综合表](https://www.tomshardware.com/reviews/gpu-hierarchy%2C4388.html)。网页合成和游戏渲染的瓶颈不同。以下只展示相同负载按游戏性能折算的假设，误差可能很大，不能用来预测任务管理器的显示值或所需显存。

| GPU | 指数 | 假设 5% | 巡航 · 默认 → 轻量 |
|---|---:|---:|---:|
| RTX 5090 | 100 | 5.0% | 5.8% → 3.5% |
| RTX 5080 | 76.7 | 6.5% | 7.6% → 4.5% |
| RTX 5070 Ti | 69.8 | 7.2% | 8.3% → 5.0% |
| RTX 5070 | 57.6 | 8.7% | 10.1% → 6.0% |
| RTX 4080 Super | 70.9 | 7.1% | 8.2% → 4.9% |
| RTX 4070 | 46.5 | 10.8% | 12.5% → 7.5% |
| RTX 4060 | 28.4 | 17.6% | 20.5% → 12.2% |
| RTX 3080 | 49 | 10.2% | 11.9% → 7.1% |
| RTX 3060 12 GB | 25 | 20.0% | 23.2% → 13.9% |
| RX 9070 XT | 69.7 | 7.2% | 8.3% → 5.0% |
| RX 7800 XT | 50.7 | 9.9% | 11.5% → 6.8% |

## 怎样复测

AMD Ryzen 9 9950X3D，16 核 32 线程，DDR5-6000 2 × 64 GB，GeForce RTX 5090 32 GB，驱动 621.24，Samsung 990 PRO 4 TB NVMe，Windows 11 专业工作站版 Insider 26340，Electron 45.8.2。物理屏 3840 × 2160、144 Hz。测试以 60 Hz 为目标，主界面 1392 × 900，副屏 1920 × 1080，手机 926 × 428，雾蓝主题。未开游戏、真实语音识别、直播或录像。每次新开进程，按默认、轻量、轻量、默认的次序，预热后每个场景采样 16 秒。两次场景均值等权，先汇总再四舍五入，组间存在波动。

用 [Electron 共享纹理离屏绘制](https://www.electronjs.org/docs/latest/tutorial/offscreen-rendering) 维持窗口刷新，无逐帧位图回读。CPU 取 Electron 进程累计 CPU 秒数差除以经过时间和 32 个逻辑处理器。GPU 用 Windows 性能计数器每约 1 秒采样，按测试进程树过滤，在同一引擎上相加，逐次取最繁忙引擎。核对过显卡标识，只命中独显。剔除切换边界，每轮每场景保留 14～15 个 GPU 样本。旧版用位图回读的测量开销不同，不能跨版本直接做减法。

想知道自己的实际掉帧，请在同一地点和视角分别测关闭星纬、默认、轻量三种情况，分辨率、游戏设置和后台程序不变。每次预热后记录同样长的帧时间，交错重复至少两次，再看平均帧率、慢帧和剩余内存。

## English

Allow 4 GiB of free disk space for installation and rollback. Once the game is running, aim for 4 GiB of free RAM for a single display or 6 GiB for multiple displays. These are suggested margins. Start with **Settings → Display calibration → Lightweight mode** to reduce animation detail and background updates. Telemetry and alerts keep their usual update rate.

| Mode · standard → light | CPU | GPU | Working set · MiB | Dedicated GPU memory · MiB |
|---|---:|---:|---:|---:|
| Menu only | 2.76% → 1.12% | 2.88% → 1.54% | 549 → 536 | 395 → 577 |
| Standby | 3.80% → 2.13% | 3.96% → 2.49% | 976 → 969 | 457 → 734 |
| Cruise | 6.42% → 4.44% | 5.81% → 3.47% | 1,361 → 1,255 | 912 → 700 |
| Combat | 5.82% → 4.07% | 5.19% → 2.83% | 1,445 → 1,311 | 644 → 680 |
| Quantum travel | 5.06% → 3.86% | 4.35% → 2.86% | 1,283 → 1,239 | 550 → 732 |

These are two-run means from the Windows development build. The Ryzen 9 9950X3D and RTX 5090 rendered all three views, including a simulated phone, with the game closed. Each warmed-up scene ran for 16 seconds per pass. CPU is the share of all 32 logical processors. GPU is the busiest engine used by the test processes. Summed working sets may count shared pages more than once. Lightweight mode cut CPU and GPU time in all five scenes. Dedicated GPU memory rose in four scenes. Each fresh test profile reached 6.80–6.83 MiB in about 96 seconds. Net growth does not measure drive throughput.

The cross-hardware tables above divide a baseline load by the ratio of the target and reference benchmark scores. The third column assumes 5% baseline usage. The last uses the two cruise measurements. These estimates cannot predict game frame loss. Only the reference PC was tested.
