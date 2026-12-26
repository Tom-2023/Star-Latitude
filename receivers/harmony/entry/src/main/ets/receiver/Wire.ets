// Only a fixed, bounded response from the exact PC endpoint is accepted.
// Discovery has no proxy, cookie jar, credentials, redirects or persistent cache.
export interface Endpoint {
  v: number
  port: number
  pin: string
  cert: string
  mac: string
}

export function discoveryRequest(origin: string): string {
  return 'GET /.well-known/star-latitude-mic-v2 HTTP/1.0\r\nHost: ' + origin.slice(7) +
    '\r\nX-Star-Latitude-Mic: 2\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n'
}

export class DiscoveryReader {
  private received: string = ''
  private status: number = 0
  private length: number = 0
  private cursor: number = 0
  private done: boolean = false
  endpoint: Endpoint | null = null

  push(fragment: Uint8Array): boolean {
    if (this.done || this.received.length + fragment.length > 16384) { throw new Error('response size') }
    for (let i = 0; i < fragment.length; i++) {
      const ch = fragment[i]
      if ((ch < 32 && ch !== 13 && ch !== 10 && ch !== 9) || ch > 126) { throw new Error('encoding') }
      this.received += String.fromCharCode(ch)
    }
    if (!this.cursor) {
      const end = this.received.indexOf('\r\n\r\n')
      if (end < 0) { return false }
      this.cursor = end + 4
      const headers = this.received.slice(0, end).split('\r\n')
      const first = /^HTTP\/1\.[01] (200|409)(?: .*)?$/.exec(headers[0])
      if (!first) { throw new Error('unexpected status') }
      this.status = Number(first[1])
      let jsonType = false
      for (let h = 1; h < headers.length; h++) {
        const split = headers[h].indexOf(':')
        if (split <= 0) { throw new Error('header') }
        const key = headers[h].substring(0, split).toLowerCase().trim()
        const value = headers[h].substring(split + 1).trim()
        if (key === 'content-length') {
          if (this.length || !/^[1-9][0-9]{0,4}$/.test(value)) { throw new Error('invalid length') }
          this.length = Number(value)
        }
        if (key === 'content-type') { jsonType = /^application\/json(?:;.*)?$/i.test(value) }
        if (key === 'location' || key === 'transfer-encoding' || key === 'content-encoding') {
          throw new Error('unsupported response')
        }
      }
      if (!jsonType || !this.length || this.length > 12288) { throw new Error('invalid response') }
    }
    if (this.received.length < this.cursor + this.length) { return false }
    if (this.received.length !== this.cursor + this.length) { throw new Error('trailing data') }
    this.done = true
    if (this.status === 409) { return true }
    const result = JSON.parse(this.received.slice(this.cursor)) as Endpoint
    if (!result || result.v !== 2 || !Number.isInteger(result.port) || result.port < 1024 || result.port > 65535 ||
      typeof result.pin !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(result.pin) ||
      typeof result.mac !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(result.mac) ||
      typeof result.cert !== 'string' || !/^[A-Za-z0-9_-]{256,10923}$/.test(result.cert)) {
      throw new Error('invalid endpoint')
    }
    this.endpoint = result
    return true
  }
}

export class ChallengeReader {
  private line: string = ''

  push(fragment: Uint8Array): string {
    if (this.line.length + fragment.length > 40) { throw new Error('challenge length') }
    for (let i = 0; i < fragment.length; i++) { this.line += String.fromCharCode(fragment[i]) }
    if (this.line.length < 40) { return '' }
    const hit = /^SLMIC2 ([A-Za-z0-9_-]{32})\n$/.exec(this.line)
    if (!hit) { throw new Error('unexpected challenge') }
    return hit[1]
  }
}

export function frame(kind: number, seq: number, payload: number = 0): Uint8Array {
  const out = new Uint8Array(5 + payload)
  out[0] = kind
  new DataView(out.buffer).setUint32(1, seq, false)
  return out
}

export class CommandReader {
  private head: Uint8Array = new Uint8Array(5)
  private count: number = 0
  seq: number = 0

  push(data: Uint8Array, command: (kind: number, seq: number) => void): void {
    if (data.length > 320) { throw new Error('command size') }
    for (let i = 0; i < data.length; i++) {
      this.head[this.count++] = data[i]
      if (this.count < 5) { continue }
      this.count = 0
      const kind = this.head[0]
      const seq = new DataView(this.head.buffer).getUint32(1, false)
      if (kind === 3 && this.seq !== 0 && seq === this.seq) {
        command(kind, seq)
        continue
      }
      if (kind > 2 || seq !== this.seq + 1 || (this.seq === 0 && kind !== 0)) {
        throw new Error('unexpected command')
      }
      this.seq = seq
      command(kind, seq)
    }
  }
}

// The meter branch never creates PCM packets or stores sample buffers.
export class SampleFrames {
  private seq: number
  private count: number = 0
  private peak: number = 0
  private pcm: Uint8Array | null = null
  private active: boolean = true

  constructor(mode: number, seq: number) {
    this.seq = seq
    if (mode === 1) { this.pcm = frame(4, seq, 1280) }
    else if (mode !== 2) { throw new Error('not recording') }
  }

  push(buffer: ArrayBuffer, emit: (packet: Uint8Array) => void): void {
    if (!this.active) { return }
    if (buffer.byteLength % 2 !== 0 || buffer.byteLength > 32768) { throw new Error('sample size') }
    if (this.pcm === null) {
      const samples = new DataView(buffer)
      for (let i = 0; this.active && i < buffer.byteLength; i += 2) {
        this.peak = Math.max(this.peak, Math.abs(samples.getInt16(i, true)))
        if (++this.count < 1920) { continue }
        const packet = frame(5, this.seq, 2)
        new DataView(packet.buffer).setUint16(5, Math.min(32767, this.peak), false)
        this.count = 0
        this.peak = 0
        emit(packet)
      }
      return
    }
    const samples = new Uint8Array(buffer)
    let index = 0
    while (this.active && index < samples.length) {
      const take = Math.min(1280 - this.count, samples.length - index)
      this.pcm.set(samples.subarray(index, index + take), 5 + this.count)
      this.count += take
      index += take
      if (this.count < 1280) { continue }
      const packet: Uint8Array = this.pcm
      this.pcm = frame(4, this.seq, 1280)
      this.count = 0
      emit(packet)
    }
  }

  clear(): void {
    this.active = false
    this.pcm?.fill(0)
    this.count = 0
    this.peak = 0
  }
}
