import { cert } from '@kit.DeviceCertificateKit'
import { util } from '@kit.ArkTS'
import { socket } from '@kit.NetworkKit'
import { url64, sha256, signMac, sameDigest } from './Security'
import { Endpoint } from './Wire'

const codec = new util.Base64Helper()

// Trust a certificate only for this one connection. It is pinned to the
// dashboard's scanner secret, sent to the native socket as PEM, never installed.
export function serverCertificate(origin: string, ticket: string, server: Endpoint): string {
  const port = server.port.toString()
  if (origin.endsWith(':' + port)) { throw new Error('same port') }
  const data = 'STAR-LATITUDE-MIC-ENDPOINT-V2\n' + origin + '\n' + port + '\n' + server.pin
  if (!sameDigest(server.mac, signMac(ticket, data))) { throw new Error('discovery proof') }
  const encoded = server.cert.replace(/-/g, '+').replace(/_/g, '/')
  const bytes = codec.decodeSync(encoded + '='.repeat((4 - encoded.length % 4) % 4))
  if (!sameDigest(url64(sha256(bytes)), server.pin)) { throw new Error('certificate') }
  const base64 = codec.encodeToStringSync(bytes)
  let pem = '-----BEGIN CERTIFICATE-----\n'
  for (let i = 0; i < base64.length; i += 64) { pem += base64.slice(i, i + 64) + '\n' }
  return pem + '-----END CERTIFICATE-----\n'
}

export async function checkPeer(tls: socket.TLSSocket, ip: string, server: Endpoint): Promise<void> {
  const protocol = await tls.getProtocol()
  if (protocol !== 'TLSv1.2' && protocol !== 'TLSv1.3') { throw new Error('TLS version') }
  const peer = await tls.getRemoteAddress()
  if (peer.address !== ip || peer.port !== server.port) { throw new Error('peer') }
  const certificate = await cert.createX509Cert(await tls.getRemoteCertificate())
  const der = await certificate.getEncoded()
  if (der.encodingFormat !== cert.EncodingFormat.FORMAT_DER ||
    !sameDigest(url64(sha256(der.data)), server.pin)) { throw new Error('peer certificate') }
  const time = new Date().toISOString().slice(0, 19).replace(/[-T:]/g, '') + 'Z'
  certificate.checkValidityWithDate(time)
  // X.509 GeneralName iPAddress (context-specific 7) encodes the four raw octets.
  const octets = ip.split('.')
  const name = new Uint8Array([0x87, 4, Number(octets[0]), Number(octets[1]), Number(octets[2]), Number(octets[3])])
  const address: cert.GeneralName = { type: cert.GeneralNameType.GENERAL_NAME_TYPE_IP_ADDRESS, name: name }
  if (!certificate.match({ subjectAlternativeNames: [address], matchAllSubjectAltNames: true })) {
    throw new Error('peer address')
  }
}
