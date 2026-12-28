import { pasteboard, BusinessError } from '@kit.BasicServicesKit'
import { preferences } from '@kit.ArkData'
import { abilityAccessCtrl, bundleManager } from '@kit.AbilityKit'
import { PhoneMic, Foreground } from '../receiver/PhoneMic'
import { micPermission } from '../receiver/Capture'
import { webview } from '@kit.ArkWeb'
import { FrameCallback } from '@kit.ArkUI'
import { scanBarcode, scanCore } from '@kit.ScanKit'
import { privateOrigin, parseScan, PairingCode } from '../receiver/Origin'
import { dashboardTicket } from '../receiver/Security'
import { DeviceKey } from '../receiver/Identity'

// Let ArkUI commit the button state once before handing the screen to Scan Kit.
// No camera session, timer loop or permissions are started on the landing page.
class PairFrame extends FrameCallback {
  private queueHandoff: () => void
  private complete: () => void
  constructor(queueHandoff: () => void, done: () => void) {
    super()
    this.queueHandoff = queueHandoff
    this.complete = done
  }

  onFrame(_time: number): void { this.queueHandoff() }
  onIdle(_budget: number): void { this.complete() }
}

@Entry
@Component
struct Index {
  @State address: string = ''
  @State private asDisplay: boolean = false
  private origin: string = ''
  @State url: string = ''
  @State hint: string = '手机和电脑连入同一局域网，在电脑选择「手机布局」，扫屏幕上的配对码。'
  private began: number = Date.now()
  private journal: string[] = []
  private record(code: string): void {
    this.journal.push('+' + (Date.now() - this.began).toString() + 'ms ' + code)
    if (this.journal.length > 64) {
      this.journal.shift()
    }
  }

  @State private lastOrigin: string = ''
  private lastSeen: number = 0
  private rememberedAs: string = ''
  @State private openingTimer: number = -1

  aboutToAppear(): void {
    this.record('display_open')
    if (this.url.length > 0) { return }
    try {
      const ctx = this.getUIContext().getHostContext()
      if (ctx) {
        const prefs = preferences.getPreferencesSync(ctx, { name: 'receiver_view_v1' })
        this.asDisplay = prefs.getSync('display', false) === true
        const origin = prefs.getSync('origin', '')
        const time = prefs.getSync('seen', 0)
        if (typeof origin === 'string' && typeof time === 'number') {
          this.lastOrigin = origin
          this.lastSeen = time
          const saved = prefs.getSync('identity', '')
          this.rememberedAs = saved === 'native' || saved === 'web' ? saved : ''
        }
      }
    } catch { this.record('preference_read_failed') }
    if (this.asDisplay) { this.hint = '在电脑选择「副屏布局」，扫屏幕上的配对码。副屏可播放舰船导览。' }
    if (!this.reopen()) { this.restoreMicChoice() }
  }

  // Only remember the selected layout, its exact private origin and the last
  // confirmed connection time. The WebView handles its own temporary session.
  private saveView(origin: string, keep: boolean = false): void {
    this.lastOrigin = origin.length > 0 && privateOrigin(origin) === origin ? origin : ''
    this.lastSeen = this.lastOrigin ? Date.now() : 0
    this.rememberedAs = this.lastOrigin && keep ? (this.device ? 'native' : 'web') : ''
    try {
      const ctx = this.getUIContext().getHostContext()
      if (!ctx) { return }
      const prefs = preferences.getPreferencesSync(ctx, { name: 'receiver_view_v1' })
      prefs.putSync('display', this.asDisplay)
      prefs.putSync('origin', this.lastOrigin)
      prefs.putSync('seen', this.lastSeen)
      if (this.rememberedAs || prefs.getSync('identity', '')) { prefs.putSync('identity', this.rememberedAs) }
      prefs.flush().catch(() => { this.record('preference_write_failed') })
    } catch { this.record('preference_write_failed') }
  }

  private cancelOpening(): void {
    if (this.openingTimer !== -1) {
      clearTimeout(this.openingTimer)
      this.openingTimer = -1
    }
  }

  private reopen(): boolean {
    if (this.url.length > 0 || this.scanning || this.asking || !this.lastOrigin) { return false }
    const elapsed = Date.now() - this.lastSeen
    if (privateOrigin(this.lastOrigin) !== this.lastOrigin || !Number.isSafeInteger(this.lastSeen) ||
      this.lastSeen <= 0 || elapsed < 0 || (!this.rememberedAs && elapsed >= 43200000)) {
      this.saveView('')
      return false
    }
    this.closeMic()
    this.origin = this.lastOrigin
    // Preserve the proof type even if the PC swapped the layouts. This
    // never restores the microphone invitation or an audio connection.
    if (this.rememberedAs === 'native' || (!this.rememberedAs && !this.asDisplay)) {
      this.device = new DeviceKey(this.origin.slice(0, -1))
    }
    this.record('resume_start')
    this.url = this.origin + (this.asDisplay ? '#sl-device=desktop' : '#sl-device=phone') + '&sl-resume=1' + (this.rememberedAs ? '&sl-saved=1' : '')
    this.openingTimer = setTimeout(() => {
      this.endSession()
      this.restoreMicChoice()
      this.hint = '暂时连不上上次的电脑。可以重试或重新扫码。'
    }, 7000)
    return true
  }

  private receiverState(req: WebResourceRequest): WebResourceResponse | null {
    const prefix = this.origin + '.well-known/star-latitude-receiver/'
    const url = req.getRequestUrl()
    if (!this.origin || !url.startsWith(prefix)) { return null }
    const action = url.slice(prefix.length)
    const keep = action === 'keep-phone' || action === 'keep-desktop'
    const marked = req.getRequestHeader().some((header: Header) =>
      header.headerKey.toLowerCase() === 'x-star-latitude-receiver' && header.headerValue === '1')
    if (!req.isMainFrame() && !req.isRedirect() && req.getRequestMethod() === 'GET' && marked &&
      (action === 'phone' || action === 'desktop' || action === 'clear' || keep)) {
      const epoch = this.scanEpoch
      const restoring = this.openingTimer !== -1
      this.cancelOpening()
      setTimeout(() => {
        if (this.scanEpoch !== epoch || !this.origin) { return }
        if (action === 'clear') {
          if (this.origin === this.lastOrigin) { this.saveView('') }
          // The same host can still offer a user-initiated six-digit check.
          if (restoring) { return }
          this.endSession()
          this.restoreMicChoice()
          this.hint = '配对已结束，请重新扫码或在电脑确认连接。'
        } else {
          this.asDisplay = action === 'desktop' || action === 'keep-desktop'
          if (this.asDisplay) { this.closeMic() }
          this.saveView(this.origin, keep)
        }
      }, 0)
    }
    const response = new WebResourceResponse()
    response.setResponseCode(200)
    response.setReasonMessage('OK')
    response.setResponseMimeType('text/plain')
    response.setResponseHeader([{ headerKey: 'Cache-Control', headerValue: 'no-store' }])
    response.setResponseData('')
    return response
  }

  private async copyReport(): Promise<void> {
    try {
      let title = 'Star Latitude / HarmonyOS'
      try {
        const info = await bundleManager.getBundleInfoForSelf(bundleManager.BundleFlag.GET_BUNDLE_INFO_DEFAULT)
        if (info.versionName) { title += ' ' + info.versionName }
      } catch {
        // Keep the local report available even if the package service is busy.
      }
      const log = title + '\n' + this.journal.join('\n')
      const data = pasteboard.createData(pasteboard.MIMETYPE_TEXT_PLAIN, log)
      const options = data.getProperty()
      options.shareOption = pasteboard.ShareOption.LOCALDEVICE
      data.setProperty(options)
      await pasteboard.getSystemPasteboard().setData(data)
      this.hint = '诊断日志已复制，只有相对时间和运行状态。请检查后再分享。'
    } catch {
      this.hint = '写入剪贴板失败。请稍后再试。'
    }
  }

  private controller: webview.WebviewController = new webview.WebviewController()

  @State private scanning: boolean = false
  @State private legacy: boolean = false
  @State private manual: boolean = false
  private scanEpoch: number = 0
  private device: DeviceKey | undefined

  @State private micWanted: boolean = false
  @State private micAlways: boolean = false
  @State private asking: boolean = false
  @State private managingMic: boolean = false
  @State private micPhase: string = 'off'
  private mic: PhoneMic | undefined
  private nativeTicket: string = ''
  private touchReady: boolean = false
  private permissionEpoch: number = 0

  // The separate mic preference stores no QR, recording, or permission result.
  private restoreMicChoice(): void {
    if (this.asDisplay || this.legacy || this.url.length || this.asking || this.scanning) { return }
    this.micAlways = false
    this.micWanted = false
    try {
      const ctx = this.getUIContext().getHostContext()
      if (!ctx) { return }
      const prefs = preferences.getPreferencesSync(ctx, { name: 'receiver_mic_v1' })
      if (prefs.getSync('foregroundChosen', false) !== true) { return }
      if (!micPermission(ctx.applicationInfo.accessTokenId)) {
        this.saveMicChoice(false)
        this.hint = '麦克风权限已失效。可重新选择授权，或只使用仪表。'
        return
      }
      this.micWanted = true
      this.micAlways = true
    } catch {
      this.hint = '暂时无法读取麦克风选项，仍可只用仪表。'
    }
  }

  private saveMicChoice(remember: boolean): void {
    const epoch = this.permissionEpoch
    this.micAlways = remember
    const failed = (): void => {
      if (this.permissionEpoch !== epoch || this.micAlways !== remember) { return }
      this.micAlways = false
      this.hint = remember ? '无法保存选择，仅本次使用。' : '本次已关闭记忆。保存失败，请在下次扫码前核对选项。'
    }
    try {
      const ctx = this.getUIContext().getHostContext()
      if (!ctx) { failed(); return }
      const prefs = preferences.getPreferencesSync(ctx, { name: 'receiver_mic_v1' })
      prefs.putSync('foregroundChosen', remember)
      prefs.flush().catch(failed)
    } catch { failed() }
  }

  private async allowMic(enable: boolean, remember: boolean = false): Promise<void> {
    if (this.asking || this.scanning || this.asDisplay || this.legacy) { return }
    const epoch = ++this.permissionEpoch
    if (!enable) {
      this.closeMic()
      this.hint = '已取消星纬的收音授权，仍可连接仪表。系统权限由手机管理。'
      this.saveMicChoice(false)
      return
    }
    const ctx = this.getUIContext().getHostContext()
    if (!ctx) { this.hint = '系统权限暂不可用，仍可连接手机仪表。'; return }
    this.asking = true
    this.micWanted = false
    try {
      if (!micPermission(ctx.applicationInfo.accessTokenId)) {
        await abilityAccessCtrl.createAtManager().requestPermissionsFromUser(ctx, ['ohos.permission.MICROPHONE'])
      }
      if (epoch !== this.permissionEpoch || this.asDisplay || this.legacy) { return }
      this.micWanted = micPermission(ctx.applicationInfo.accessTokenId)
      if (this.micWanted) {
        this.hint = '请只扫自己的电脑，配对并在电脑开启监听后才传音。'
        this.saveMicChoice(remember)
        if (this.url) {
          if (this.touchReady) { this.connectMic() } else { this.micPhase = 'authorization' }
        }
      } else {
        this.hint = '未授予麦克风权限。可重新选择或在系统设置里授权，仪表仍可使用。'
        this.saveMicChoice(false)
      }
    } catch {
      this.micWanted = false
      this.hint = '无法请求麦克风权限，仪表仍可使用。'
      this.saveMicChoice(false)
    } finally {
      if (epoch === this.permissionEpoch) { this.asking = false }
    }
  }

  private closeMic(): void {
    this.managingMic = false
    this.permissionEpoch++
    this.asking = false
    this.micWanted = false
    this.micAlways = false
    Foreground.hold = undefined
    const previous = this.mic
    this.mic = undefined
    previous?.stop()
    this.nativeTicket = ''
    this.micPhase = 'off'
  }

  private connectMic(): void {
    if (!this.micWanted || this.asDisplay || this.legacy || !this.device || !this.nativeTicket || !this.touchReady) { return }
    if (!Foreground.shown) { this.micPhase = 'suspended'; return }
    const context = this.getUIContext().getHostContext()
    if (!context || !micPermission(context.applicationInfo.accessTokenId)) { this.micPhase = 'permission'; return }
    try {
      this.mic?.stop()
      const current = new PhoneMic(this.device, context.applicationInfo.accessTokenId,
        this.origin.slice(0, -1), this.nativeTicket, (phase: string) => {
          if (this.mic === current) {
            this.micPhase = phase
            this.record('mic_' + phase)
          }
        })
      this.mic = current
      current.start()
    } catch { this.micPhase = 'network' }
  }

  private micLabel(): string {
    switch (this.micPhase) {
      case 'authorization': return '麦克风 · 等待仪表配对'
      case 'waiting': return '麦克风 · 等电脑授权触控'
      case 'ready': return '麦克风待命'
      case 'streaming': return '正在向电脑传音'
      case 'test': return '试麦 · 仅传电平'
      case 'paused': return '麦克风已暂停'
      case 'switching': return '正在切换'
      case 'suspended': return '切至后台已停用'
      case 'permission': return '需麦克风权限'
      case 'capture': return '系统麦克风不可用'
      case 'timeout': return '麦克风连接超时'
      case 'tls-timeout': return '安全连接超时'
      case 'challenge-timeout': return '未收到电脑验证消息'
      case 'proof-timeout': return '设备验证响应超时'
      case 'verification': return '未通过电脑验证'
      default: return '麦克风连接已断开'
    }
  }

  private canPause(): boolean {
    return this.micPhase === 'ready' || this.micPhase === 'streaming' || this.micPhase === 'test' || this.micPhase === 'paused'
  }

  private endSession(): void {
    this.cancelOpening()
    this.closeMic()
    this.touchReady = false
    this.device?.close()
    this.device = undefined
    this.url = ''
    this.origin = ''
    this.legacy = false
    this.scanning = false
    this.scanEpoch++
  }

  aboutToDisappear(): void {
    this.endSession()
  }

  private presentScanState(): Promise<void> {
    return new Promise<void>((resolve) => {
      let pending = true
      let watchdog: number = -1
      let afterFrame: number = -1
      const finish = (): void => {
        if (!pending) { return }
        pending = false
        if (watchdog !== -1) { clearTimeout(watchdog) }
        if (afterFrame !== -1) { clearTimeout(afterFrame) }
        resolve()
      }
      const queueHandoff = (): void => {
        // Give this frame's button update a turn. A busy frame can defer
        // onIdle, so do not require another idle frame to open the scanner.
        if (pending && afterFrame === -1) { afterFrame = setTimeout(finish, 0) }
      }
      try {
        // Keep the fallback in case ArkUI does not deliver a frame at all.
        watchdog = setTimeout(finish, 48)
        this.getUIContext().postFrameCallback(new PairFrame(queueHandoff, finish))
      } catch {
        finish()
      }
    })
  }

  private async scanReceiver(): Promise<void> {
    if (this.scanning || this.asking || this.url.length > 0) { return }
    const ctx = this.getUIContext().getHostContext()
    if (!ctx) { this.hint = '当前无法打开扫码页，可展开下方地址输入。'; return }
    const epoch = ++this.scanEpoch
    const desktop = this.asDisplay
    const legacy = this.legacy
    this.scanning = true
    this.record('scan_tap')
    try {
      await this.presentScanState()
      if (epoch !== this.scanEpoch || desktop !== this.asDisplay || this.url.length > 0 || !Foreground.shown) { return }
      this.record('scan_open')
      const result = await scanBarcode.startScanForResult(ctx, {
        scanTypes: [scanCore.ScanType.QR_CODE], enableMultiMode: false, enableAlbum: false
      })
      if (epoch !== this.scanEpoch || this.url.length > 0 || desktop !== this.asDisplay) { return }
      const code = result.scanType === scanCore.ScanType.QR_CODE ? parseScan(result.originalValue) : null
      if (!code) {
        this.record('scan_rejected')
        this.hint = '请扫电脑星纬的配对二维码。普通网页码、过期格式和单独的麦克风码无法配对。'
        return
      }
      this.openScan(code, desktop, legacy)
    } catch (err) {
      if (epoch !== this.scanEpoch) { return }
      const cancelled = (err as BusinessError).code === 1000500002
      this.record(cancelled ? 'scan_cancel' : 'scan_failed')
      this.hint = cancelled ? '已取消扫码，可重新扫码或手动输入地址。' : '暂时无法扫码，请检查系统扫码服务，或点下方「输入电脑地址」。'
    } finally {
      if (epoch === this.scanEpoch) { this.scanning = false }
    }
  }

  private openScan(code: PairingCode, desktop: boolean, legacy: boolean): void {
    const token = desktop || legacy ? code.ticket : dashboardTicket(code.ticket)
    if (!desktop && !legacy) {
      const key = new DeviceKey(code.origin)
      this.device = key
      if (this.micWanted) {
        this.nativeTicket = code.ticket
        this.micPhase = 'authorization'
        Foreground.hold = () => {
          if (this.device === key && this.micWanted) { this.micPhase = 'suspended' }
        }
        key.onTouch = () => {
          if (this.device !== key || this.touchReady || !this.micWanted) { return }
          this.touchReady = true
          if (this.micPhase === 'authorization') { this.connectMic() }
        }
      }
    } else { this.closeMic() }
    this.origin = code.origin + '/'
    this.record(desktop ? 'scan_desktop' : (legacy ? 'scan_legacy' : 'scan_phone'))
    this.url = this.origin + '#pair=' + token + '&sl-device=' + (desktop ? 'desktop' : 'phone')
  }

  private openReceiver(): void {
    if (this.scanning || this.asking || this.url.length > 0) { return }
    const target: string = privateOrigin(this.address, this.asDisplay)
    if (target.length === 0) {
      this.record('address_invalid')
      this.hint = '请核对所选布局的电脑地址与端口。这里不用输入配对码。'
      return
    }
    this.closeMic()
    this.record(this.asDisplay ? 'request_desktop' : 'request_phone')
    this.origin = target
    this.url = target + (this.asDisplay ? '#sl-device=desktop' : '#sl-device=phone')
  }

  onBackPress(): boolean {
    if (this.url.length === 0) {
      return false
    }
    if (this.micWanted && this.device && this.touchReady && !this.managingMic &&
      this.micPhase !== 'off' && this.micPhase !== 'waiting' && this.micPhase !== 'authorization') {
      // Back is the only in-app route to these controls. Never allocate a
      // toolbar or transparent hit target over the live dashboard. Stop an
      // active stream before the user has to read or act on a dialog.
      if (this.micPhase === 'streaming' || this.micPhase === 'test') { this.mic?.toggle() }
      this.managingMic = true
      return true
    }
    this.record('disconnect')
    this.endSession()
    this.hint = this.lastOrigin ? '可继续上次连接。切换用途或忘记连接后，下次需重新配对。' : '可切换用途，再扫电脑的配对码。'
    this.restoreMicChoice()
    return true
  }

  @State private wide: boolean = false
  @State private low: boolean = false
  @State private usableHeight: number = 0
  private widthVP: number = 0

  private resizePanel(next: Area): void {
    const w = Math.floor(Number(next.width))
    const h = Math.floor(Number(next.height))
    if (w < 1 || h < 1) { return }
    // A software keyboard changes visible height without changing posture.
    // Keep the focused input when that happens.
    if (w !== this.widthVP || this.usableHeight === 0) {
      this.wide = w >= 575 && (w >= 835 || w > h * 1.17)
      this.low = (this.wide && (w < 710 || h < 343)) || (!this.wide && (h < 685 || w < 350))
      this.widthVP = w
    }
    if (this.usableHeight !== h) {
      this.usableHeight = h
      this.record('viewport_' + w.toString() + 'x' + h.toString())
    }
  }

  @Builder
  brandBlock() {
    Column({ space: this.low ? 10 : 15 }) {
      Row({ space: 12 }) {
        Image($r('app.media.app_icon'))
          .width(this.low ? 36 : 48).height(this.low ? 36 : 48).borderRadius(12)
        Column({ space: 4 }) {
          Text('STAR LATITUDE').fontSize(this.low ? 13 : 15).letterSpacing(2.2)
            .fontWeight(FontWeight.Bold).fontColor('#D9F2F9')
          Text('星纬   /   鸿蒙').fontSize(12).fontColor('#88DAD4')
        }.alignItems(HorizontalAlign.Start)
      }
      Text(this.asDisplay ? '作为副屏' : '手机仪表盘').fontSize(this.low ? 22 : 27).fontWeight(FontWeight.Bold)
        .fontColor('#EFF9FF')
      Text(this.hint).fontSize(this.low ? 13 : 15).lineHeight(this.low ? 19 : 23)
        .fontColor('#C1D8E7').width('100%')
    }.width('100%').alignItems(HorizontalAlign.Start)
  }

  private chooseRole(value: boolean): void {
    if (this.asDisplay === value) { return }
    if (this.scanning || this.asking) { return }
    this.closeMic()
    this.legacy = false
    this.asDisplay = value
    this.saveView('')
    // Keep the host name, drop the old port. Both roles can use a fallback port.
    if (privateOrigin(this.address).length > 0) {
      this.address = this.address.trim().replace(/^http:\/\//i, '').split(':')[0].replace(/\/$/, '')
    }
    this.hint = value ? '在电脑选择「副屏布局」，扫屏幕上的配对码。副屏可播放舰船导览。' :
      '在电脑选择「手机布局」，扫屏幕上的配对码。触控由电脑授权。'
    if (!value) { this.restoreMicChoice() }
    this.record(value ? 'select_desktop' : 'select_phone')
  }

  @Builder
  roleButton(desktop: boolean, label: string) {
    Button(label).type(ButtonType.Capsule).layoutWeight(1).height(this.low ? 34 : 39)
      .fontSize(this.low ? 13 : 14).fontWeight(FontWeight.Medium)
      .fontColor(this.asDisplay === desktop ? '#C6FFF4' : '#A5B9C8')
      .backgroundColor(this.asDisplay === desktop ? '#21575F' : '#0A1D2C')
      .accessibilityText((this.asDisplay === desktop ? '已选 ' : '') + label)
      .id(desktop ? 'layoutDisplay' : 'layoutPhone')
      .onClick(() => { this.chooseRole(desktop) })
  }

  @Builder
  micButton(label: string, mode: number) {
    Button(label).type(ButtonType.Capsule).layoutWeight(1).height(this.low ? 34 : 40)
      .fontSize(this.low ? 12 : 14).labelStyle({ minFontSize: 10, maxFontSize: 14, maxLines: 1 })
      .padding({ left: 3, right: 3 }).fontWeight(FontWeight.Medium)
      .enabled(!this.asking && !this.scanning)
      .fontColor((this.micAlways ? 2 : this.micWanted ? 1 : 0) === mode ? '#C6FFF4' : '#BED0DD')
      .backgroundColor((this.micAlways ? 2 : this.micWanted ? 1 : 0) === mode ? '#21575F' : '#0A1D2C')
      .accessibilityText(((this.micAlways ? 2 : this.micWanted ? 1 : 0) === mode ? '已选 ' : '') + label +
        (mode === 2 ? '，仅在前台使用手机仪表时' : ''))
      .onClick(() => { this.allowMic(mode !== 0, mode === 2) })
  }

  @Builder
  connectionBlock() {
    Column({ space: this.low ? 8 : 12 }) {
      Row({ space: 3 }) {
        this.roleButton(false, '手机仪表盘')
        this.roleButton(true, '作为副屏')
      }.width('100%').padding(3).backgroundColor('#0A1D2C').borderRadius(26)
      if (this.lastOrigin.length > 0 && !this.legacy) {
        Row({ space: 6 }) {
          Button('继续上次连接').type(ButtonType.Capsule).layoutWeight(3).height(42)
            .fontSize(14).fontColor('#C6FFF4').backgroundColor('#21575F')
            .enabled(!this.scanning && !this.asking).onClick(() => {
              if (!this.reopen()) { this.hint = '配对已过期，请重新扫码。' }
            })
          Button('忘记连接').type(ButtonType.Capsule).layoutWeight(2).height(42)
            .fontSize(14).fontColor('#E1EBF1').backgroundColor('#0A1D2C')
            .enabled(!this.scanning && !this.asking).onClick(() => {
              this.saveView('')
              this.hint = '已关闭自动重连。可以重新扫码配对。'
            })
        }.width('100%')
      }
      if (!this.asDisplay && !this.legacy) {
        Text(this.asking ? '正在确认麦克风权限…' : '手机麦克风 · 仅限前台手机仪表')
          .fontSize(this.low ? 13 : 15).fontColor('#EAF6FC').width('100%')
        Row({ space: 3 }) {
          this.micButton('仅本次使用', 1)
          this.micButton('始终允许', 2)
          this.micButton('取消授权', 0)
        }.width('100%').padding(3).backgroundColor('#0A1D2C').borderRadius(26)
        Text('始终允许只记住选择。电脑确认后才监听，试麦只传电平。收音时按返回即可暂停和管理。')
          .fontSize(this.low ? 12 : 13).lineHeight(this.low ? 17 : 20).fontColor('#B4CFDA')
      }
      Button(this.scanning ? '正在打开系统扫码…' : (this.legacy ? '扫码配对 · 旧版' : '扫码配对')).type(ButtonType.Capsule).width('100%')
        .height(this.low ? 45 : 52).fontSize(17).fontWeight(FontWeight.Bold)
        .backgroundColor('#95EADD').fontColor('#0A1C25').enabled(!this.scanning && !this.asking)
        .id('pairScan')
        .onClick(() => { this.scanReceiver() })
      Button(this.manual ? '收起备用连接方式  ▲' : (this.asDisplay ? '输入电脑地址  ▾' : '输入电脑地址  /  旧版扫码  ▾')).type(ButtonType.Capsule)
        .width('100%').height(36).fontSize(13).fontColor('#B8DDD9').backgroundColor('#102432')
        .id('pairManual').enabled(!this.scanning && !this.asking).onClick(() => { this.manual = !this.manual })
      if (this.manual) {
        if (!this.asDisplay) {
          Row({ space: 8 }) {
            Text('旧版主机扫码').fontSize(14).fontColor('#EAF6FC').layoutWeight(1)
            Toggle({ type: ToggleType.Switch, isOn: this.legacy }).selectedColor('#2C827C')
              .enabled(!this.scanning && !this.asking).onChange((v: boolean) => { this.closeMic(); this.legacy = v; if (!v) { this.restoreMicChoice() } })
          }.width('100%')
        }
        if (!this.asDisplay) {
          Text('手输地址和旧版扫码只连接仪表，不启用手机麦克风。').fontSize(12).fontColor('#B4CFDA')
        }
        Row() {
          Text('游戏电脑地址').fontSize(this.low ? 14 : 16).fontWeight(FontWeight.Medium)
            .fontColor('#EAF6FC')
          Blank()
          Text('局域网').fontSize(12).fontColor('#A2DBD7')
        }.width('100%')
        TextInput({ text: this.address, placeholder: this.asDisplay ? '192.168.1.20:42883' : '192.168.1.20:42880' })
          .height(this.low ? 44 : 52).fontSize(16).width('100%')
          .backgroundColor('#0A1D2C').fontColor('#F1F8FF').placeholderColor('#94B0BF')
          .borderRadius(13).maxLength(64)
          .onChange((value: string) => { this.address = value })
          .onSubmit(() => { this.openReceiver() })
        Button(this.asDisplay ? '连接副屏' : '连接仪表盘').type(ButtonType.Capsule).width('100%').height(this.low ? 44 : 50)
          .fontSize(16).fontWeight(FontWeight.Medium).backgroundColor('#21575F').fontColor('#EAF6FC')
          .id('pairConnect')
          .onClick(() => { this.openReceiver() })
      }
      Text('电脑勾「记住这台设备」并点「完成」，下次先开电脑端可自动连接。未勾选时电脑端需保持运行，离线最多 12 小时。返回可切换用途，重开后需用手机麦克风请重新扫码。')
        .fontSize(this.low ? 12 : 13).lineHeight(this.low ? 17 : 20).fontColor('#ABC6D2')
    }.width('100%').padding(this.low ? 16 : 22)
    .alignItems(HorizontalAlign.Start).backgroundColor('#142C3C').borderRadius(this.low ? 18 : 24)
  }

  @Builder
  diagnostics() {
    Column({ space: 6 }) {
      Button('复制诊断日志').type(ButtonType.Capsule).fontSize(13)
        .height(this.low ? 36 : 40).fontColor('#B1EDE2').backgroundColor('#1B3445')
        .id('copyDiagnostics')
        .onClick(() => { this.copyReport() })
      Text('最近 64 条仅留在本机，退出即清除。').fontSize(12).fontColor('#97B3C2')
    }.width('100%').alignItems(HorizontalAlign.Start)
  }

  @Builder
  connectionPage() {
    Scroll() {
      Column() {
        if (this.wide) {
          Row() {
            Column({ space: this.low ? 15 : 22 }) {
              this.brandBlock()
              this.diagnostics()
            }.width('43%').alignItems(HorizontalAlign.Start)
            Column() {
              this.connectionBlock()
            }.width('50%')
          }.width('100%').constraintSize({ maxWidth: 995 }).justifyContent(FlexAlign.SpaceBetween)
        } else {
          Column({ space: this.low ? 14 : 26 }) {
            this.brandBlock()
            this.connectionBlock()
            this.diagnostics()
          }.width('100%').constraintSize({ maxWidth: 454 }).alignItems(HorizontalAlign.Start)
        }
      }
      .width('100%')
      .constraintSize({ minHeight: this.usableHeight })
      .justifyContent(FlexAlign.Center)
      .padding({
        left: this.wide ? '6%' : '6.5%', right: this.wide ? '6%' : '6.5%',
        top: this.wide ? 14 : (this.low ? 26 : 44), bottom: this.wide ? 14 : 26
      })
    }.height('100%').width('100%').backgroundColor('#0B1A25')
  }

  @Builder
  microphoneOptions() {
    Stack() {
      Column().width('100%').height('100%').backgroundColor('#95040E16')
        .onClick(() => { this.managingMic = false })
      Column({ space: 12 }) {
        Text(this.micLabel()).fontSize(18).fontWeight(FontWeight.Bold).fontColor('#EAF6FC')
          .width('100%').maxLines(1).minFontSize(13).maxFontSize(18)
        Row({ space: 8 }) {
          if (this.canPause()) {
            Button(this.micPhase === 'paused' ? '恢复待命' : '暂停').type(ButtonType.Capsule)
              .layoutWeight(1).height(40).fontSize(14).fontColor('#061D26').backgroundColor('#95EADD')
              .onClick(() => { this.mic?.toggle(); this.managingMic = false })
          } else if (this.micPhase !== 'switching') {
            Button(this.micPhase === 'permission' ? '重新授权' : '重新连接').type(ButtonType.Capsule)
              .layoutWeight(1).height(40).fontSize(14).fontColor('#061D26').backgroundColor('#95EADD')
              .enabled(!this.asking)
              .onClick(() => { this.managingMic = false; this.allowMic(true, this.micAlways) })
          }
          Button('关闭麦克风').type(ButtonType.Capsule)
            .layoutWeight(1).height(40).fontSize(14).fontColor('#F2D5A6').backgroundColor('#293B4A')
            .onClick(() => { this.allowMic(false) })
        }.width('100%')
        Row({ space: 8 }) {
          Button('返回仪表').type(ButtonType.Capsule)
            .layoutWeight(1).height(38).fontSize(14).fontColor('#BCEEE7').backgroundColor('#193440')
            .onClick(() => { this.managingMic = false })
          Button('返回连接页').type(ButtonType.Capsule)
            .layoutWeight(1).height(38).fontSize(14).fontColor('#E1EBF1').backgroundColor('#1A2A38')
            .onClick(() => { this.onBackPress() })
        }.width('100%')
      }.width('90%').constraintSize({ maxWidth: 410 }).padding(18).borderRadius(20).backgroundColor('#0C2331')
    }.width('100%').height('100%')
  }

  @Builder
  reconnectNotice() {
    Button('正在恢复上次连接  ·  取消').type(ButtonType.Capsule)
      .fontSize(15).fontColor('#C6FFF4').backgroundColor('#21575F').height(48)
      .onClick(() => { this.onBackPress() })
  }

  build() {
    Stack() {
      if (this.url.length === 0) {
        this.connectionPage()
      } else {
        Column() {
          Web({ src: this.url, controller: this.controller })
            .backgroundColor('#0B1A25')
            .javaScriptAccess(true).domStorageAccess(true).fileAccess(false)
            .multiWindowAccess(false).allowWindowOpenMethod(false)
            .onPermissionRequest((event: OnPermissionRequestEvent) => { event.request.deny() })
            .onControllerAttached(() => {
              try {
                const base = webview.WebviewController.getDefaultUserAgent()
                this.controller.setCustomUserAgent(base + ' StarLatitudeResume/1 StarLatitudeRemember/1' + (this.device ? ' StarLatitudeHarmony/1 StarLatitudeMic/2' : ''))
              } catch {
                this.endSession()
                this.hint = '系统浏览器未就绪。请更新后重试，或用地址连接。'
              }
            })
            .onInterceptRequest((event: OnInterceptRequestEvent) => {
              const status = this.receiverState(event.request)
              if (status) { return status }
              return this.device ? this.device.intercept(event.request) : null
            })
            .onRenderExited(() => {
              this.endSession()
              this.hint = '仪表页意外关闭，请重新配对。'
            })
            .onPageBegin(() => { this.record('page_begin') })
            .onPageEnd(() => { this.record('page_end') })
            .onErrorReceive((event: OnErrorReceiveEvent) => {
              if (event.request.isMainFrame()) {
                this.record('unreachable')
                this.endSession()
                this.restoreMicChoice()
                this.hint = '无法连接主机。请检查同一局域网、主机配对页面和星纬专用网络权限。'
              } else {
                this.record('asset_failed')
              }
            })
            .onOverrideUrlLoading((request: WebResourceRequest) => {
              const next: string = request.getRequestUrl()
              return this.url.length === 0 || (next !== this.url && next !== this.origin && next !== this.origin.slice(0, -1))
            })
            .layoutWeight(1).width('100%')
        }.height('100%').width('100%')
        if (this.openingTimer !== -1) { this.reconnectNotice() }
        if (this.managingMic) { this.microphoneOptions() }
      }
    }.width('100%').height('100%').backgroundColor('#0B1A25')
    .onAreaChange((_old: Area, next: Area) => { this.resizePanel(next) })
  }
}
