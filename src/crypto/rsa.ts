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

const RSA_KEYS_STORAGE_KEY = 'secureFileRSAKeys';

let cachedKeyPair: RSAKeyPair | null = null;

interface StoredRSAKeys {
  publicKey: JsonWebKey;
  privateKey: JsonWebKey;
}

/**
 * Save RSA keys to localStorage for persistence across page refreshes
 */
async function saveKeysToStorage(keyPair: RSAKeyPair): Promise<void> {
  const publicKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  const privateKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
  
  const stored: StoredRSAKeys = {
    publicKey: publicKeyJwk,
    privateKey: privateKeyJwk,
  };
  
  localStorage.setItem(RSA_KEYS_STORAGE_KEY, JSON.stringify(stored));
}

/**
 * Load RSA keys from localStorage
 */
async function loadKeysFromStorage(): Promise<RSAKeyPair | null> {
  const stored = localStorage.getItem(RSA_KEYS_STORAGE_KEY);
  if (!stored) return null;
  
  try {
    const parsed: StoredRSAKeys = JSON.parse(stored);
    
    const publicKey = await crypto.subtle.importKey(
      'jwk',
      parsed.publicKey,
      { name: 'RSA-OAEP', hash: 'SHA-256' },
      true,
      ['encrypt', 'wrapKey']
    );
    
    const privateKey = await crypto.subtle.importKey(
      'jwk',
      parsed.privateKey,
      { name: 'RSA-OAEP', hash: 'SHA-256' },
      true,
      ['decrypt', 'unwrapKey']
    );
    
    return { publicKey, privateKey };
  } catch {
    // If loading fails, remove corrupted data
    localStorage.removeItem(RSA_KEYS_STORAGE_KEY);
    return null;
  }
}

/**
 * Generate RSA-2048 key pair (persisted across sessions)
 */
export async function generateRSAKeyPair(): Promise<RSAKeyPair> {
  if (cachedKeyPair) {
    return cachedKeyPair;
  }

  // Try to load from storage first
  const storedKeys = await loadKeysFromStorage();
  if (storedKeys) {
    cachedKeyPair = storedKeys;
    return cachedKeyPair;
  }

  // Generate new keys if none stored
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

  // Persist to localStorage
  await saveKeysToStorage(cachedKeyPair);

  return cachedKeyPair;
}

/**
 * Get the current RSA key pair (generates if not exists)
 */
export async function getRSAKeyPair(): Promise<RSAKeyPair> {
  return generateRSAKeyPair();
}

/**
 * Export private key as PKCS8 PEM format for terminal use
 */
export async function exportPrivateKeyPEM(privateKey: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey('pkcs8', privateKey);
  const bytes = new Uint8Array(exported);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  
  // Format as PEM with line breaks every 64 characters
  const lines = base64.match(/.{1,64}/g) || [];
  return `-----BEGIN PRIVATE KEY-----\n${lines.join('\n')}\n-----END PRIVATE KEY-----`;
}

/**
 * Export public key as SPKI PEM format for terminal use
 */
export async function exportPublicKeyPEM(publicKey: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey('spki', publicKey);
  const bytes = new Uint8Array(exported);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  
  // Format as PEM with line breaks every 64 characters
  const lines = base64.match(/.{1,64}/g) || [];
  return `-----BEGIN PUBLIC KEY-----\n${lines.join('\n')}\n-----END PUBLIC KEY-----`;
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
