/**
 * File Decryption Service
 * 
 * Orchestrates the complete decryption workflow:
 * 1. Load encrypted file from storage
 * 2. Load metadata (encrypted key, IV, hash)
 * 3. Unwrap AES key using RSA private key
 * 4. Decrypt file using AES-256-CBC
 * 5. Verify SHA-256 hash for integrity
 * 6. Return decrypted file if valid
 * 
 * CRITICAL: Hash verification happens AFTER decryption.
 * If hash doesn't match, file has been tampered with.
 */

import { decryptAES, base64ToUint8Array } from '../crypto/aes';
import { getRSAKeyPair, unwrapAESKey } from '../crypto/rsa';
import { verifyIntegrity } from '../crypto/hash';
import { storageProvider } from '../storage/LocalDemoStorageProvider';
import { FileMetadata } from '../storage/StorageProvider';

export interface DecryptionResult {
  success: boolean;
  data?: ArrayBuffer;
  metadata?: FileMetadata;
  error?: string;
  integrityVerified?: boolean;
  steps: DecryptionStep[];
}

export interface DecryptionStep {
  name: string;
  status: 'pending' | 'running' | 'complete' | 'error';
  details?: string;
  duration?: number;
}

export type ProgressCallback = (steps: DecryptionStep[]) => void;

export async function decryptFile(
  fileId: string,
  onProgress?: ProgressCallback
): Promise<DecryptionResult> {
  const steps: DecryptionStep[] = [
    { name: 'Loading encrypted file', status: 'pending' },
    { name: 'Loading metadata', status: 'pending' },
    { name: 'Unwrapping AES key with RSA', status: 'pending' },
    { name: 'Decrypting with AES-256-CBC', status: 'pending' },
    { name: 'Verifying SHA-256 integrity', status: 'pending' },
  ];

  const updateStep = (index: number, update: Partial<DecryptionStep>) => {
    steps[index] = { ...steps[index], ...update };
    onProgress?.(steps);
  };

  try {
    // Step 1: Load encrypted file
    updateStep(0, { status: 'running' });
    const startLoad = performance.now();
    const encryptedData = await storageProvider.loadEncryptedFile(fileId);
    updateStep(0, { 
      status: 'complete', 
      duration: performance.now() - startLoad,
      details: `${(encryptedData.byteLength / 1024).toFixed(2)} KB loaded`
    });

    // Step 2: Load metadata
    updateStep(1, { status: 'running' });
    const startMeta = performance.now();
    const metadata = await storageProvider.loadMetadata(fileId);
    
    if (!metadata) {
      throw new Error('Metadata not found - file cannot be decrypted');
    }
    
    updateStep(1, { 
      status: 'complete', 
      duration: performance.now() - startMeta,
      details: metadata.originalFilename
    });

    // Step 3: Unwrap AES key using RSA private key
    updateStep(2, { status: 'running' });
    const startUnwrap = performance.now();
    
    let aesKey: CryptoKey;
    try {
      const { privateKey } = await getRSAKeyPair();
      const wrappedKeyBytes = base64ToUint8Array(metadata.encryptedAESKey);
      const wrappedKeyBuffer = wrappedKeyBytes.buffer.slice(
        wrappedKeyBytes.byteOffset,
        wrappedKeyBytes.byteOffset + wrappedKeyBytes.byteLength
      ) as ArrayBuffer;
      aesKey = await unwrapAESKey(wrappedKeyBuffer, privateKey);
    } catch (unwrapError) {
      updateStep(2, { 
        status: 'error', 
        duration: performance.now() - startUnwrap,
        details: 'Key mismatch - file was encrypted with different RSA keys'
      });
      
      return {
        success: false,
        error: 'Cannot decrypt: This file was encrypted with different RSA keys. The keys may have been regenerated. Please delete this file and upload again.',
        steps,
      };
    }
    
    updateStep(2, { 
      status: 'complete', 
      duration: performance.now() - startUnwrap,
      details: 'RSA-OAEP unwrapped'
    });

    // Step 4: Decrypt file
    updateStep(3, { status: 'running' });
    const startDecrypt = performance.now();
    
    const iv = base64ToUint8Array(metadata.iv);
    const decryptedData = await decryptAES(encryptedData, aesKey, iv);
    
    updateStep(3, { 
      status: 'complete', 
      duration: performance.now() - startDecrypt,
      details: `${(decryptedData.byteLength / 1024).toFixed(2)} KB decrypted`
    });

    // Step 5: Verify integrity
    updateStep(4, { status: 'running' });
    const startVerify = performance.now();
    
    const isValid = await verifyIntegrity(decryptedData, metadata.sha256Hash);
    
    if (!isValid) {
      updateStep(4, { 
        status: 'error', 
        duration: performance.now() - startVerify,
        details: 'INTEGRITY FAILURE - File may be tampered!'
      });
      
      return {
        success: false,
        error: 'Integrity verification failed! The file may have been modified or corrupted.',
        integrityVerified: false,
        steps,
      };
    }
    
    updateStep(4, { 
      status: 'complete', 
      duration: performance.now() - startVerify,
      details: 'Hash verified ✓'
    });

    return {
      success: true,
      data: decryptedData,
      metadata,
      integrityVerified: true,
      steps,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const runningStep = steps.findIndex(s => s.status === 'running');
    if (runningStep >= 0) {
      updateStep(runningStep, { status: 'error', details: errorMessage });
    }
    
    return {
      success: false,
      error: errorMessage,
      steps,
    };
  }
}

/**
 * Trigger browser download of decrypted file
 */
export function downloadDecryptedFile(data: ArrayBuffer, filename: string, mimeType: string): void {
  const blob = new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up
  URL.revokeObjectURL(url);
}
