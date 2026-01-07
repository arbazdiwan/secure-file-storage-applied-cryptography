/**
 * SHA-256 Hashing for Integrity Verification
 * 
 * This module provides cryptographic hash functions:
 * - Algorithm: SHA-256
 * - Output: 256 bits (32 bytes)
 * 
 * Hash is computed BEFORE encryption and verified AFTER decryption
 * to ensure file integrity.
 */

/**
 * Compute SHA-256 hash of data
 */
export async function computeSHA256(data: ArrayBuffer): Promise<ArrayBuffer> {
  return crypto.subtle.digest('SHA-256', data);
}

/**
 * Compute SHA-256 hash and return as hex string
 */
export async function computeSHA256Hex(data: ArrayBuffer): Promise<string> {
  const hash = await computeSHA256(data);
  return arrayBufferToHex(hash);
}

/**
 * Verify data integrity by comparing hashes
 */
export async function verifyIntegrity(
  data: ArrayBuffer,
  expectedHash: string
): Promise<boolean> {
  const actualHash = await computeSHA256Hex(data);
  return constantTimeCompare(actualHash, expectedHash);
}

/**
 * Convert ArrayBuffer to hex string
 */
export function arrayBufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Constant-time string comparison to prevent timing attacks
 * 
 * This is important for security: regular string comparison
 * can leak information about the hash through timing side-channels.
 */
function constantTimeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Format hash for display (truncated with ellipsis)
 */
export function formatHashForDisplay(hash: string, length: number = 16): string {
  if (hash.length <= length) {
    return hash;
  }
  return `${hash.substring(0, length)}...${hash.substring(hash.length - 8)}`;
}
