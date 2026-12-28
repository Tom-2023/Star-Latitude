import { UIAbility } from '@kit.AbilityKit'
import { window } from '@kit.ArkUI'
import { Foreground } from '../receiver/PhoneMic'

export default class EntryAbility extends UIAbility {
  private main?: window.Window
  private lastSize: string = ''
  private landscape: boolean | undefined
  private insetsPending: boolean = false

  // Use window-scoped calls only. Floating and split windows may keep their bars.
  private async immerse(win: window.Window): Promise<void> {
    if (this.insetsPending || win !== this.main) { return }
    this.insetsPending = true
    try {
      await win.setWindowLayoutFullScreen(true)
      await win.setWindowSystemBarProperties({
        statusBarColor: '#00000000', navigationBarColor: '#00000000',
        statusBarContentColor: '#FFFFFFFF', navigationBarContentColor: '#FFFFFFFF'
      })
    } catch {
      console.info('receiver: fallback layout')
    }
    try {
      await win.setWindowSystemBarEnable([])
    } catch {
      console.info('receiver: system bars retained by OS')
    }
    try {
      await win.setSpecificSystemBarEnabled('navigationIndicator', false, false)
    } catch {
      console.info('receiver: OS gesture indicator retained')
    } finally {
      this.insetsPending = false
    }
  }

  private resized = (size: window.Size): void => {
    const dim = size.width.toString() + 'x' + size.height.toString()
    if (this.lastSize === dim || !this.main) { return }
    this.lastSize = dim
    let turned = false
    if (size.width > 0 && size.height > 0 && size.width !== size.height) {
      const next = size.width > size.height
      if (this.landscape !== undefined && next !== this.landscape) {
        turned = true
        Foreground.mic?.rotated()
      }
      this.landscape = next
    }
    // ArkUI handles the keyboard, folding and split-view resize. Reapplying
    // four window system-bar calls at every resize can trigger more resizes.
    if (turned) { this.immerse(this.main) }
  }

  onForeground(): void {
    Foreground.shown = true
    if (this.main) { this.immerse(this.main) }
  }

  onWindowStageCreate(stage: window.WindowStage): void {
    try {
      const win = stage.getMainWindowSync()
      this.main = win
      const area = win.getWindowProperties().windowRect
      this.landscape = area.width > area.height
      win.setWindowBackgroundColor('#0B1A25')
      win.on('windowSizeChange', this.resized)
      this.immerse(win)
    } catch {
      console.info('receiver: window unavailable')
    }
    stage.loadContent('pages/Index').then(() => {
      if (this.main) { this.immerse(this.main) }
    }).catch(() => { console.error('receiver page unavailable') })
  }

  onBackground(): void {
    Foreground.hide()
  }

  onWindowStageDestroy(): void {
    Foreground.hide()
    try { this.main?.off('windowSizeChange', this.resized) } catch {}
    this.main = undefined
  }
}
