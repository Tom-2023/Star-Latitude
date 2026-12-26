import { cryptoFramework } from '@kit.CryptoArchitectureKit'
import { util } from '@kit.ArkTS'

const codec = new util.Base64Helper()

export function textBytes(value: string): Uint8Array {
  return util.TextEncoder.create('utf-8').encodeInto(value)
}

export function url64(value: Uint8Array): string {
  return codec.encodeToStringSync(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function sha256(value: Uint8Array): Uint8Array {
  const hash = cryptoFramework.createMd('SHA256')
  hash.updateSync({ data: value })
  return hash.digestSync().data
}

export function dashboardTicket(ticket: string): string {
  return url64(sha256(textBytes('SL-DASHBOARD-V2\n' + ticket)).slice(0, 24))
}

export function signMac(ticket: string, payload: string): string {
  const bytes = textBytes(ticket)
  try {
    const key = cryptoFramework.createSymKeyGenerator('HMAC').convertKeySync({ data: bytes })
    try {
      const mac = cryptoFramework.createMac('SHA256')
      mac.initSync(key)
      mac.updateSync({ data: textBytes(payload) })
      return url64(mac.doFinalSync().data)
    } finally { key.clearMem() }
  } finally { bytes.fill(0) }
}

export function sameDigest(a: string, b: string): boolean {
  if (a.length !== 43 || b.length !== 43) { return false }
  let delta = 0
  for (let i = 0; i < 43; i++) { delta |= a.charCodeAt(i) ^ b.charCodeAt(i) }
  return delta === 0
}
