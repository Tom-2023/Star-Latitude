import { audio } from '@kit.AudioKit'
import { abilityAccessCtrl } from '@kit.AbilityKit'
import { SampleFrames } from './Wire'

export function micPermission(token: number): boolean {
  try {
    return abilityAccessCtrl.createAtManager().checkAccessTokenSync(token, 'ohos.permission.MICROPHONE') ===
      abilityAccessCtrl.GrantStatus.PERMISSION_GRANTED
  } catch { return false }
}

const options: audio.AudioCapturerOptions = {
  streamInfo: {
    samplingRate: audio.AudioSamplingRate.SAMPLE_RATE_16000,
    channels: audio.AudioChannel.CHANNEL_1,
    sampleFormat: audio.AudioSampleFormat.SAMPLE_FORMAT_S16LE,
    encodingType: audio.AudioEncodingType.ENCODING_TYPE_RAW
  },
  capturerInfo: { source: audio.SourceType.SOURCE_TYPE_MIC, capturerFlags: 0 }
}

// Each negotiated mode has its own capturer. A retired mode never reuses a
// callback, a socket frame, or a buffered partial sample in the next one.
export class InputCapture {
  private active: boolean = true
  private enabled: boolean = false
  private frames: SampleFrames
  private input: audio.AudioCapturer | undefined
  private started: Promise<void> | undefined
  private output: (packet: Uint8Array) => void
  private fault: () => void

  constructor(mode: number, seq: number, output: (packet: Uint8Array) => void, fault: () => void) {
    this.frames = new SampleFrames(mode, seq)
    this.output = output
    this.fault = fault
  }

  private async begin(): Promise<void> {
    const input = await audio.createAudioCapturer(options)
    this.input = input
    if (!this.active) { return }
    const info = await input.getStreamInfo()
    if (!this.active) { return }
    if (info.samplingRate !== 16000 || info.channels !== audio.AudioChannel.CHANNEL_1 ||
      info.sampleFormat !== audio.AudioSampleFormat.SAMPLE_FORMAT_S16LE ||
      info.encodingType !== audio.AudioEncodingType.ENCODING_TYPE_RAW) { throw new Error('format') }
    input.on('audioInterrupt', () => { if (this.active) { this.fault() } })
    input.on('readData', (buffer: ArrayBuffer) => {
      if (!this.active || !this.enabled) { return }
      try { this.frames.push(buffer, this.output) } catch { this.fault() }
    })
    await input.start()
  }

  async start(): Promise<void> {
    if (!this.active || this.started) { return }
    this.started = this.begin()
    await this.started
  }

  enable(): void {
    this.enabled = this.active
  }

  async stop(): Promise<void> {
    if (!this.active) { return }
    this.active = false
    this.enabled = false
    this.frames.clear()
    try { await this.started } catch {}
    const input = this.input
    this.input = undefined
    if (!input) { return }
    try { input.off('readData') } catch {}
    try { input.off('audioInterrupt') } catch {}
    try { await input.stop() } catch {}
    try { await input.release() } catch {}
  }
}
