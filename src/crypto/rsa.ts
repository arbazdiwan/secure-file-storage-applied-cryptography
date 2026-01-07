/**
 * RSA-2048 Key Wrapping using Web Crypto API
 * 
 * This module provides asymmetric encryption for key wrapping:
 * - Algorithm: RSA-OAEP
 * - Key size: 2048 bits
 * - Hash: SHA-256
 * 
 * RSA is used to encrypt the AES key, not the file data directly.
 * This is the standard hybrid encryption approach.
 */

export interface RSAKeyPair {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
}

let cachedKeyPair: RSAKeyPair | null = null;

/**
 * Generate RSA-2048 key pair (once per session)
 */
export async function generateRSAKeyPair(): Promise<RSAKeyPair> {
  if (cachedKeyPair) {
    return cachedKeyPair;
  }

  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]), // 65537
      hash: 'SHA-256',
    },
    true, // extractable for demonstration
    ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey']
  );

  cachedKeyPair = {
    publicKey: keyPair.publicKey,
    privateKey: keyPair.privateKey,
  };

  return cachedKeyPair;
}

/**
 * Get the current RSA key pair (generates if not exists)
 */
export async function getRSAKeyPair(): Promise<RSAKeyPair> {
  return generateRSAKeyPair();
}

/**
 * Encrypt AES key using RSA public key (key wrapping)
 */
export async function wrapAESKey(
  aesKeyBytes: Uint8Array,
  publicKey: CryptoKey
): Promise<ArrayBuffer> {
  // Import the AES key bytes as a CryptoKey first
  const aesKey = await crypto.subtle.importKey(
    'raw',
    aesKeyBytes.buffer as ArrayBuffer,
    { name: 'AES-CBC' },
    true,
    ['encrypt', 'decrypt']
  );

  // Wrap the key using RSA-OAEP
  return crypto.subtle.wrapKey(
    'raw',
    aesKey,
    publicKey,
    {
      name: 'RSA-OAEP',
    }
  );
}

/**
 * Decrypt AES key using RSA private key (key unwrapping)
 */
export async function unwrapAESKey(
  wrappedKey: ArrayBuffer,
  privateKey: CryptoKey
): Promise<CryptoKey> {
  return crypto.subtle.unwrapKey(
    'raw',
    wrappedKey,
    privateKey,
    {
      name: 'RSA-OAEP',
    },
    { name: 'AES-CBC' },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Export public key as SPKI format for display/verification
 */
export async function exportPublicKey(publicKey: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey('spki', publicKey);
  const bytes = new Uint8Array(exported);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Get fingerprint of public key (first 8 bytes of SHA-256 hash)
 */
export async function getKeyFingerprint(publicKey: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey('spki', publicKey);
  const hash = await crypto.subtle.digest('SHA-256', exported);
  const bytes = new Uint8Array(hash).slice(0, 8);
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join(':');
}
