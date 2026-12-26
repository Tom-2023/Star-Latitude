import { huks } from '@kit.UniversalKeystoreKit'
import { textBytes, sha256, url64, signMac } from './Security'

interface LocalProof {
  key: string
  sig: string
}

// Only a hardware/system managed, per-computer signing key. The Web process
// cannot ask for arbitrary payload signatures or the private key.
function signingParams(create: boolean): huks.HuksParam[] {
  const usage = create ?
    huks.HuksKeyPurpose.HUKS_KEY_PURPOSE_SIGN | huks.HuksKeyPurpose.HUKS_KEY_PURPOSE_VERIFY :
    huks.HuksKeyPurpose.HUKS_KEY_PURPOSE_SIGN
  return [
    { tag: huks.HuksTag.HUKS_TAG_ALGORITHM, value: huks.HuksKeyAlg.HUKS_ALG_ECC },
    { tag: huks.HuksTag.HUKS_TAG_KEY_SIZE, value: huks.HuksKeySize.HUKS_ECC_KEY_SIZE_256 },
    { tag: huks.HuksTag.HUKS_TAG_PURPOSE, value: usage },
    { tag: huks.HuksTag.HUKS_TAG_DIGEST, value: huks.HuksKeyDigest.HUKS_DIGEST_SHA256 }
  ]
}

export class DeviceKey {
  private origin: string
  private alias: string
  private preparing: Promise<string> | undefined
  private open: boolean = true
  private pending: boolean = false
  onTouch: (() => void) | undefined

  constructor(origin: string) {
    this.origin = origin
    this.alias = 'SL.Touch.' + url64(sha256(textBytes(origin)))
  }

  close(): void {
    this.open = false
    this.onTouch = undefined
    this.preparing = undefined
  }

  private async load(): Promise<string> {
    if (!(await huks.hasKeyItem(this.alias, {}))) {
      if (!this.open) { throw new Error('closed') }
      await huks.generateKeyItem(this.alias, { properties: signingParams(true) })
    }
    const pub = (await huks.exportKeyItem(this.alias, {})).outData
    if (!pub || pub.length !== 91 || pub[0] !== 0x30 || pub[1] !== 89) { throw new Error('public key') }
    return url64(pub)
  }

  private async sign(data: string): Promise<LocalProof> {
    if (!this.open) { throw new Error('closed') }
    if (!this.preparing) { this.preparing = this.load() }
    const key = await this.preparing
    if (!this.open) { throw new Error('closed') }
    const properties = signingParams(false)
    const session = await huks.initSession(this.alias, { properties: properties })
    try {
      if (!this.open) { throw new Error('closed') }
      const proof = await huks.finishSession(session.handle, { properties: properties, inData: textBytes(data) })
      const sig = proof.outData
      if (!this.open || !sig || sig.length < 8 || sig.length > 72 || sig[0] !== 0x30 || sig[1] !== sig.length - 2) {
        throw new Error('signature')
      }
      return { key: key, sig: url64(sig) }
    } catch {
      try { await huks.abortSession(session.handle, {}) } catch {}
      throw new Error('private key unavailable')
    }
  }

  async mic(ticket: string, port: number, pin: string, nonce: string): Promise<string> {
    if (!/^[A-Za-z0-9_-]{32}$/.test(nonce)) { throw new Error('challenge') }
    const body = 'STAR-LATITUDE-MIC-V2\n' + this.origin + '\n' + port.toString() + '\n' + pin + '\n' + nonce
    const proof = await this.sign(body)
    return signMac(ticket, body) + ' ' + proof.key + ' ' + proof.sig + '\n'
  }

  // ArkWeb receives a no-store local resource for a single endpoint only.
  intercept(req: WebResourceRequest): WebResourceResponse | null {
    const prefix = this.origin + '/.well-known/star-latitude-proof/'
    const url = req.getRequestUrl()
    if (!url.startsWith(prefix)) { return null }
    const response = new WebResourceResponse()
    response.setResponseIsReady(false)
    response.setResponseEncoding('utf-8')
    response.setResponseMimeType('application/json')
    response.setResponseHeader([{ headerKey: 'Cache-Control', headerValue: 'no-store' }])
    const nonce = url.slice(prefix.length)
    const marked = req.getRequestHeader().some((h: Header) =>
      h.headerKey.toLowerCase() === 'x-star-latitude-proof' && h.headerValue === '1')
    if (!this.open || this.pending || req.isMainFrame() || req.isRedirect() || req.getRequestMethod() !== 'GET' ||
      !marked || !/^[A-Za-z0-9_-]{32}$/.test(nonce)) {
      this.finish(response, '')
      return response
    }
    this.pending = true
    this.sign('STAR-LATITUDE-TOUCH-V1\n' + this.origin + '\n' + nonce).then((proof: LocalProof) => {
      this.pending = false
      this.finish(response, this.open ? JSON.stringify(proof) : '')
      if (this.open) { this.onTouch?.() }
    }).catch(() => {
      this.pending = false
      this.preparing = undefined
      this.finish(response, '')
    })
    return response
  }

  private finish(response: WebResourceResponse, body: string): void {
    try {
      response.setResponseCode(body ? 200 : 403)
      response.setReasonMessage(body ? 'OK' : 'Forbidden')
      response.setResponseData(body || '{}')
      response.setResponseIsReady(true)
    } catch {} // The page may have already closed.
  }
}
