/**
 * AES-256-CBC Encryption/Decryption using Web Crypto API
 * 
 * This module provides symmetric encryption using:
 * - Algorithm: AES-256-CBC
 * - Key size: 256 bits (32 bytes)
 * - IV size: 128 bits (16 bytes)
 * 
 * Each file gets a unique key and IV for maximum security.
 */

export interface AESKeyPair {
  key: CryptoKey;
  keyBytes: Uint8Array;
}

/**
 * Generate a random 256-bit AES key
 */
export async function generateAESKey(): Promise<AESKeyPair> {
  const key = await crypto.subtle.generateKey(
    {
      name: 'AES-CBC',
      length: 256,
    },
    true, // extractable - needed for RSA wrapping
    ['encrypt', 'decrypt']
  );

  // Export key bytes for RSA wrapping
  const keyBytes = new Uint8Array(await crypto.subtle.exportKey('raw', key));

  return { key, keyBytes };
}

/**
 * Generate a random 128-bit IV
 */
export function generateIV(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(16));
}

/**
 * Import raw key bytes as CryptoKey
 */
export async function importAESKey(keyBytes: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'AES-CBC' },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt data using AES-256-CBC
 */
export async function encryptAES(
  data: ArrayBuffer,
  key: CryptoKey,
  iv: Uint8Array
): Promise<ArrayBuffer> {
  return crypto.subtle.encrypt(
    {
      name: 'AES-CBC',
      iv: iv.buffer as ArrayBuffer,
    },
    key,
    data
  );
}

/**
 * Decrypt data using AES-256-CBC
 */
export async function decryptAES(
  encryptedData: ArrayBuffer,
  key: CryptoKey,
  iv: Uint8Array
): Promise<ArrayBuffer> {
  return crypto.subtle.decrypt(
    {
      name: 'AES-CBC',
      iv: iv.buffer as ArrayBuffer,
    },
    key,
    encryptedData
  );
}

/**
 * Convert ArrayBuffer to Base64 string
 */
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Convert Base64 string to Uint8Array
 */
export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Convert Uint8Array to hex string for display
 */
export function bytesToHex(bytes: Uint8Array, maxLength?: number): string {
  const hex = Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  if (maxLength && hex.length > maxLength) {
    return hex.substring(0, maxLength) + '...';
  }
  return hex;
}
