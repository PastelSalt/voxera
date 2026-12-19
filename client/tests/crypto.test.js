import test from 'node:test'
import assert from 'node:assert/strict'
import { createPrivateKey, createPublicKey, diffieHellman, hkdfSync, createCipheriv } from 'node:crypto'
import { createKeyBackup, decryptAnswers, encryptAnswers, unlockBackup } from '../src/services/cryptoService.js'

globalThis.isSecureContext = true
const privateDerPrefix = Buffer.from('302e020100300506032b656e04220420', 'hex')
const privateKey = (hex) => createPrivateKey({ key: Buffer.concat([privateDerPrefix, Buffer.from(hex, 'hex')]), format: 'der', type: 'pkcs8' })
const alice = privateKey('77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a')
const bob = privateKey('5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb')
const publicB64 = (key) => createPublicKey(key).export({ format: 'jwk' }).x.replace(/-/g, '+').replace(/_/g, '/') + '='

test('independent Node encryption vector decrypts in Web Crypto', async () => {
  const version = 3, ephemeral = publicB64(alice)
  const shared = diffieHellman({ privateKey: alice, publicKey: createPublicKey(bob) })
  const key = hkdfSync('sha256', shared, 'voxera-x25519-hkdf-aesgcm-v1', 'key-version:' + version, 32)
  const iv = Buffer.from('000102030405060708090a0b', 'hex')
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(JSON.stringify(['voxera-x25519-hkdf-aesgcm-v1', version, ephemeral])))
  const answers = { question: 'example' }
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(answers)), cipher.final()])
  const envelope = { ciphertext: ciphertext.toString('base64'), auth_tag: cipher.getAuthTag().toString('base64'),
    iv: iv.toString('base64'), ephemeral_public_key: ephemeral, key_version: version }
  const imported = await crypto.subtle.importKey('pkcs8', bob.export({ type: 'pkcs8', format: 'der' }), 'X25519', false, ['deriveBits'])
  assert.deepEqual(await decryptAnswers(envelope, imported, version), answers)
  await assert.rejects(decryptAnswers({ ...envelope, key_version: 4 }, imported, version))
  await assert.rejects(decryptAnswers({ ...envelope, auth_tag: Buffer.alloc(16).toString('base64') }, imported, version))
})

test('backup recovery and browser encryption round trip', async () => {
  const backup = await createKeyBackup('a long test passphrase')
  const key = await unlockBackup(backup.encrypted_private_key_blob, 'a long test passphrase', backup.public_key_b64)
  const envelope = await encryptAnswers({ q: ['one'] }, backup.public_key_b64, 1)
  assert.deepEqual(await decryptAnswers(envelope, key, 1), { q: ['one'] })
  await assert.rejects(unlockBackup(backup.encrypted_private_key_blob, 'a wrong test passphrase', backup.public_key_b64))
  await assert.rejects(unlockBackup(backup.encrypted_private_key_blob, 'a long test passphrase', 'wrong'))
})
