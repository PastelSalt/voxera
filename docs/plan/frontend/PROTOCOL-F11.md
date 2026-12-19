# Client encryption protocol v1

This is a proposed protocol implemented by the browser. Independent security review and cross-browser interoperability testing remain release gates.

## Response envelope

The recipient publishes a raw 32-byte X25519 public key encoded with standard padded Base64. Each submission generates a fresh ephemeral X25519 key pair. The 256-bit shared secret is passed to HKDF-SHA256 with UTF-8 salt `voxera-x25519-hkdf-aesgcm-v1` and UTF-8 info `key-version:<integer>`. The derived key is AES-256-GCM. Each encryption uses a random 12-byte IV and a 16-byte tag.

Authenticated data is the UTF-8 JSON serialization of the array containing the protocol string, numeric key version and standard Base64 ephemeral public key. Plaintext is UTF-8 JSON containing the answers keyed by question ID. The envelope contains standard Base64 `ciphertext`, `iv`, `auth_tag`, `ephemeral_public_key` and numeric `key_version`. The server stores the envelope without decrypting it. Encryption errors stop submission.

## Recovery

Private keys are exported as PKCS#8 only during backup creation. PBKDF2-SHA256 uses 600,000 iterations and a random 16-byte salt to derive an AES-256-GCM key from a passphrase of at least 12 characters. The backup uses a random 12-byte IV and authenticates the Base64 public key as UTF-8 additional data. The JSON backup contains format, salt, IV, ciphertext and public key. The server receives only the encrypted backup. A challenge verifies that the recovered private key matches the public key before activation or use.

Unlocked keys and decrypted responses exist in tab memory. Reloading or signing out clears unlocked keys. Historical backups must be retained and passphrases protected. Lost keys cannot be recovered by Voxera.

## Verification

The Node test suite includes an independent X25519/HKDF/AES-GCM interoperability vector, tamper and version rejection, and backup recovery tests. Browser support requires a secure context and Web Crypto X25519 support. Encrypted attachments and server-side exports are unavailable for encrypted assessments.

Independent review is required before production enablement.
