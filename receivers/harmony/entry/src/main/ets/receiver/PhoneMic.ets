import { socket } from '@kit.NetworkKit'
import { abilityAccessCtrl } from '@kit.AbilityKit'
import { DeviceKey } from './Identity'
import { InputCapture, micPermission } from './Capture'
import { serverCertificate, checkPeer } from './Peer'
import { discoveryRequest, DiscoveryReader, Endpoint, ChallengeReader, CommandReader, frame } from './Wire'

export class Foreground {
  static shown: boolean = false
  static mic: PhoneMic | undefined = undefined
  static hold: (() => void) | undefined = undefined

  static hide(): void {
    Foreground.shown = false
    Foreground.mic?.stop('suspended')
    Foreground.hold?.()
  }
}

export class PhoneMic {
  private device: DeviceKey
  private tokenID: number
  private origin: string
  private ticket: string
  private ip: string
  private port: number
  private notify: (status: string) => void
  private manager = abilityAccessCtrl.createAtManager()
  private revoked = (event: abilityAccessCtrl.PermissionStateChangeInfo): void => {
    if (event.change === abilityAccessCtrl.PermissionStateChangeType.PERMISSION_REVOKED_OPER) {
      this.stop('permission')
    }
  }

  private active: boolean = false
  private armed: boolean = false
  private paused: boolean = false
  private switching: boolean = false
  private timeout: number = -1
  private retry: number = -1
  private attempts: number = 0
  private lookup: socket.TCPSocket | undefined
  private tls: socket.TLSSocket | undefined
  private challenge: ChallengeReader = new ChallengeReader()
  private commands: CommandReader = new CommandReader()
  private peerChecked: boolean = false
  private nonce: string = ''
  private authenticating: boolean = false
  private authenticated: boolean = false
  private capture: InputCapture | undefined
  private releasing: Promise<void> = Promise.resolve()
  private queue: Uint8Array[] = []
  private writing: boolean = false

  constructor(device: DeviceKey, tokenID: number, origin: string, ticket: string, notify: (status: string) => void) {
    this.device = device
    this.tokenID = tokenID
    this.origin = origin
    this.ticket = ticket
    const fields = origin.substring(7).split(':')
    this.ip = fields[0]
    this.port = Number(fields[1])
    this.notify = notify
  }

  start(): void {
    if (this.active || !this.ticket) { return }
    if (!Foreground.shown || !micPermission(this.tokenID)) {
      this.notify(Foreground.shown ? 'permission' : 'suspended')
      return
    }
    Foreground.mic?.stop()
    Foreground.mic = this
    this.active = true
    try {
      this.manager.on('selfPermissionStateChange', ['ohos.permission.MICROPHONE'], this.revoked)
      this.notify('waiting')
      this.poll().catch(() => { this.stop('network') })
    } catch { this.stop('permission') }
  }

  private limit(ms: number, reason: string = 'timeout'): void {
    clearTimeout(this.timeout)
    this.timeout = setTimeout(() => { this.stop(reason) }, ms)
  }

  private dropLookup(): void {
    const lookup = this.lookup
    this.lookup = undefined
    if (lookup) {
      try { lookup.close().catch(() => {}) } catch {}
    }
  }

  private async poll(): Promise<void> {
    if (!this.active || !Foreground.shown) { return }
    if (++this.attempts > 100) { this.stop('timeout'); return }
    this.limit(16000)
    const query = socket.constructTCPSocketInstance()
    const reader = new DiscoveryReader()
    this.lookup = query
    query.on('error', () => { if (this.lookup === query) { this.stop('network') } })
    query.on('close', () => { if (this.lookup === query) { this.stop('network') } })
    query.on('message', (part: socket.SocketMessageInfo) => {
      if (this.lookup !== query || !this.active) { return }
      try {
        if (!reader.push(new Uint8Array(part.message))) { return }
        this.dropLookup()
        clearTimeout(this.timeout)
        if (reader.endpoint) {
          this.handshake(reader.endpoint).catch(() => { this.stop('verification') })
        } else {
          this.retry = setTimeout(() => { this.poll().catch(() => { this.stop('network') }) }, 1350)
        }
      } catch { this.stop('verification') }
    })
    await query.connect({ address: { address: this.ip, family: 1, port: this.port }, timeout: 4000 })
    if (this.lookup !== query || !this.active) { return }
    await query.send({ data: discoveryRequest(this.origin) })
  }

  private async handshake(server: Endpoint): Promise<void> {
    if (!this.active) { return }
    this.limit(6000, 'tls-timeout')
    const pem = serverCertificate(this.origin, this.ticket, server)
    const tls = socket.constructTLSSocketInstance()
    this.tls = tls
    // ArkTS Network Kit requires a successful bind before TLS subscriptions.
    // Subscribing sooner can drop the first challenge and the close event.
    await tls.bind({ address: '0.0.0.0', port: 0, family: 1 })
    if (!this.active || this.tls !== tls) { return }
    tls.on('error', () => { if (this.tls === tls) { this.stop('network') } })
    tls.on('close', () => { if (this.tls === tls) { this.stop('network') } })
    tls.on('message', (part: socket.SocketMessageInfo) => {
      if (!this.active || this.tls !== tls) { return }
      try {
        const bytes = new Uint8Array(part.message)
        if (this.authenticated) {
          this.commands.push(bytes, (kind: number, seq: number) => { this.command(kind, seq) })
          return
        }
        this.nonce = this.challenge.push(bytes)
        if (this.nonce) { this.respond(server).catch(() => { this.stop('verification') }) }
      } catch { this.stop('verification') }
    })
    await tls.connect({
      address: { address: this.ip, family: 1, port: server.port },
      secureOptions: { ca: [pem], protocols: [socket.Protocol.TLSv12, socket.Protocol.TLSv13] },
      skipRemoteValidation: false
    })
    if (!this.active) { return }
    await checkPeer(tls, this.ip, server)
    if (!this.active) { return }
    this.limit(5000, 'challenge-timeout')
    this.peerChecked = true
    await this.respond(server)
  }

  private async respond(server: Endpoint): Promise<void> {
    if (!this.active || !this.nonce || !this.peerChecked || this.authenticating) { return }
    this.authenticating = true
    this.limit(5000, 'proof-timeout')
    const answer = await this.device.mic(this.ticket, server.port, server.pin, this.nonce)
    this.ticket = ''
    if (!this.active || !this.tls) { return }
    this.authenticated = true
    await this.tls.send(answer)
  }

  private command(kind: number, seq: number): void {
    if (!this.active) { return }
    this.limit(6200)
    if (kind === 3) {
      this.enqueue(frame(3, seq))
      return
    }
    this.releaseCapture()
    // A command sent just before local pause can still be in flight. Never
    // consume samples for it. The PC's next mode 0 synchronizes both ends.
    if (kind !== 0 && this.switching && this.paused) { return }
    if (kind !== 0 && (this.paused || this.switching || !this.armed)) {
      this.stop('verification')
      return
    }
    this.change(kind, seq).catch(() => { this.stop('capture') })
  }

  private async change(kind: number, seq: number): Promise<void> {
    await this.releasing
    if (!this.active || seq !== this.commands.seq) { return }
    if (!Foreground.shown || !micPermission(this.tokenID)) { this.stop('permission'); return }
    if (kind === 0) {
      this.armed = true
      this.switching = false
      this.enqueue(frame(0, seq))
      if (this.active) { this.notify(this.paused ? 'paused' : 'ready') }
      return
    }
    if (this.paused || this.switching || !this.armed) { return }
    const capture = new InputCapture(kind, seq, (packet: Uint8Array) => {
      if (!this.active || !Foreground.shown || this.paused || this.switching || seq !== this.commands.seq) {
        packet.fill(0)
        return
      }
      this.enqueue(packet)
    }, () => { this.stop('capture') })
    this.capture = capture
    await capture.start()
    if (!this.active || this.capture !== capture || seq !== this.commands.seq || this.paused || this.switching) { return }
    if (!Foreground.shown || !micPermission(this.tokenID)) { this.stop('permission'); return }
    this.enqueue(frame(kind, seq))
    if (!this.active) { return }
    capture.enable()
    this.notify(kind === 1 ? 'streaming' : 'test')
  }

  private releaseCapture(): void {
    if (this.capture) {
      this.releasing = this.capture.stop()
      this.capture = undefined
    }
    this.queue = this.queue.filter((packet: Uint8Array) => {
      if (packet[0] !== 4 && packet[0] !== 5) { return true }
      packet.fill(0)
      return false
    })
  }

  private enqueue(packet: Uint8Array): void {
    if (!this.active || !Foreground.shown || this.queue.length >= 8) {
      packet.fill(0)
      this.stop('network')
      return
    }
    this.queue.push(packet)
    if (!this.writing) { this.flush().catch(() => { this.stop('network') }) }
  }

  private async flush(): Promise<void> {
    this.writing = true
    try {
      while (this.active && this.tls && this.queue.length > 0) {
        const packet = this.queue.shift()
        if (packet) {
          try { await this.tls.send(packet.buffer as ArrayBuffer) }
          finally { packet.fill(0) }
        }
      }
    } finally { this.writing = false }
  }

  // Switching between portrait and landscape cannot silently unmute the phone.
  rotated(): void {
    if (!this.paused && !this.switching && (this.capture || this.armed)) { this.toggle() }
  }

  toggle(): void {
    if (!this.active || !this.armed || this.switching || !this.commands.seq) { return }
    this.switching = true
    this.paused = !this.paused
    this.releaseCapture()
    this.notify('switching')
    this.enqueue(frame(this.paused ? 6 : 7, this.commands.seq))
  }

  stop(status: string = 'off'): void {
    if (!this.active) { return }
    this.active = false
    this.ticket = ''
    this.armed = false
    if (Foreground.mic === this) { Foreground.mic = undefined }
    clearTimeout(this.timeout)
    clearTimeout(this.retry)
    this.releaseCapture()
    this.queue = []
    this.dropLookup()
    const tls = this.tls
    this.tls = undefined
    if (tls) {
      try { tls.close().catch(() => {}) } catch {}
    }
    try { this.manager.off('selfPermissionStateChange', ['ohos.permission.MICROPHONE'], this.revoked) } catch {}
    this.notify(status)
  }
}
