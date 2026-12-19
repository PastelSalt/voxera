// Protocol v1 is documented in docs/plan/frontend/PROTOCOL-F11.md.
const enc = new TextEncoder()
const protocol = 'voxera-x25519-hkdf-aesgcm-v1'
const bytes = (v) => new Uint8Array(v)
const random = (n) => crypto.getRandomValues(new Uint8Array(n))
const b64 = (v) => btoa(Array.from(bytes(v), (n) => String.fromCharCode(n)).join(''))
const un64 = (v) => Uint8Array.from(atob(v), (c) => c.charCodeAt(0))
function requireCrypto() {
  if (!globalThis.isSecureContext || !globalThis.crypto?.subtle) throw new Error('Secure browser encryption is unavailable.')
}
async function pair() {
  requireCrypto()
  try { return await crypto.subtle.generateKey({ name: 'X25519' }, true, ['deriveBits']) }
  catch { throw new Error('This browser does not support X25519 encryption.') }
}
async function derive(privateKey, publicKey, version) {
  const secret = await crypto.subtle.deriveBits({ name: 'X25519', public: publicKey }, privateKey, 256)
  const material = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(protocol),
    info: enc.encode('key-version:' + version) }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
const aad = (version, publicKey) => enc.encode(JSON.stringify([protocol, version, publicKey]))
export async function encryptAnswers(answers, publicKeyB64, version) {
  const ephemeral = await pair()
  const recipient = await crypto.subtle.importKey('raw', un64(publicKeyB64), 'X25519', false, [])
  const publicKey = b64(await crypto.subtle.exportKey('raw', ephemeral.publicKey))
  const key = await derive(ephemeral.privateKey, recipient, version)
  const iv = random(12)
  const result = bytes(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad(version, publicKey) }, key, enc.encode(JSON.stringify(answers))))
  return { ciphertext: b64(result.slice(0, -16)), auth_tag: b64(result.slice(-16)), iv: b64(iv), ephemeral_public_key: publicKey, key_version: version }
}
export async function decryptAnswers(envelope, privateKey, version) {
  requireCrypto()
  if (envelope.key_version !== version) throw new Error('The key version does not match.')
  const peer = await crypto.subtle.importKey('raw', un64(envelope.ephemeral_public_key), 'X25519', false, [])
  const key = await derive(privateKey, peer, version)
  const cipher = un64(envelope.ciphertext), tag = un64(envelope.auth_tag)
  const combined = new Uint8Array(cipher.length + tag.length)
  combined.set(cipher); combined.set(tag, cipher.length)
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(envelope.iv), additionalData: aad(version, envelope.ephemeral_public_key) }, key, combined)
  return JSON.parse(new TextDecoder().decode(plain))
}
async function backupKey(passphrase, salt) {
  if (passphrase.length < 12) throw new Error('Use a backup passphrase of at least 12 characters.')
  const material = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, material,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
export async function createKeyBackup(passphrase) {
  const keys = await pair()
  const rawPublic = bytes(await crypto.subtle.exportKey('raw', keys.publicKey))
  const publicKey = b64(rawPublic)
  const fingerprint = Array.from(bytes(await crypto.subtle.digest('SHA-256', rawPublic)), (v) => v.toString(16).padStart(2, '0')).join('')
  const salt = random(16), iv = random(12), key = await backupKey(passphrase, salt)
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', keys.privateKey)
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(publicKey) }, key, pkcs8)
  return { public_key_b64: publicKey, fingerprint, encrypted_private_key_blob: {
    format: 1, salt: b64(salt), iv: b64(iv), ciphertext: b64(ciphertext), public_key_b64: publicKey,
  } }
}
export async function unlockBackup(blob, passphrase, expectedPublic) {
  requireCrypto()
  if (typeof blob === 'string') blob = JSON.parse(blob)
  if (blob?.format !== 1 || blob.public_key_b64 !== expectedPublic) throw new Error('Invalid backup or public key mismatch.')
  const key = await backupKey(passphrase, un64(blob.salt))
  const pkcs8 = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(blob.iv), additionalData: enc.encode(expectedPublic) }, key, un64(blob.ciphertext))
  const privateKey = await crypto.subtle.importKey('pkcs8', pkcs8, 'X25519', false, ['deriveBits'])
  const challenge = await encryptAnswers({ check: true }, expectedPublic, 1)
  await decryptAnswers(challenge, privateKey, 1)
  return privateKey
}
const unlocked = new Map()
export const keyVault = {
  set: (version, key) => unlocked.set(Number(version), key),
  get: (version) => unlocked.get(Number(version)),
  clear: () => unlocked.clear(),
}
