// No host names, game API endpoints, fragments, queries, downloads or deep links.
export function privateOrigin(value: string, asDisplay: boolean = false): string {
  if (value.length > 64) { return '' }
  let s: string = value.trim().toLowerCase()
  if (s.startsWith('http://')) { s = s.substring(7) }
  if (s.endsWith('/')) { s = s.substring(0, s.length - 1) }
  const parts: string[] = s.split(':')
  if (parts.length > 2) { return '' }
  const port: string = parts.length === 2 ? parts[1] : (asDisplay ? '42883' : '42880')
  if (!/^4288[0-5]$/.test(port)) { return '' }
  const ip: string[] = parts[0].split('.')
  if (ip.length !== 4) { return '' }
  for (let i: number = 0; i < ip.length; i++) {
    if (!/^(0|[1-9][0-9]{0,2})$/.test(ip[i]) || Number(ip[i]) > 255) { return '' }
  }
  if (ip[0] === '10' || (ip[0] === '192' && ip[1] === '168') ||
      (ip[0] === '172' && Number(ip[1]) >= 16 && Number(ip[1]) <= 31)) {
    return 'http://' + parts[0] + ':' + port + '/'
  }
  return ''
}

// A scanner accepts only the PC's local, single-use dashboard QR, never a URL
// from the clipboard. The local role button always owns the requested layout.
export interface PairingCode {
  origin: string
  ticket: string
}

export function parseScan(value: string): PairingCode | null {
  if (value.length > 96) { return null }
  const hit = /^(http:\/\/[0-9.]+:4288[0-5]\/)#pair=([A-Za-z0-9_-]{32})(?:&sl-device=(?:phone|desktop))?$/.exec(value)
  if (!hit || hit[0] !== value || privateOrigin(hit[1]) !== hit[1]) { return null }
  return { origin: hit[1].slice(0, -1), ticket: hit[2] }
}
