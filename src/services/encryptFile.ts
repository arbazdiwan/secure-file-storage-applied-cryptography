/**
 * File Encryption Service
 * 
 * Orchestrates the complete encryption workflow:
 * 1. Generate unique AES-256 key and IV
 * 2. Compute SHA-256 hash of plaintext (for integrity verification)
 * 3. Encrypt file using AES-256-CBC
 * 4. Wrap AES key using RSA-2048 public key
 * 5. Store encrypted file and metadata
 * 
 * This demonstrates the standard hybrid encryption pattern
 * used in real-world secure file systems.
 */

import { generateAESKey, generateIV, encryptAES, arrayBufferToBase64 } from '../crypto/aes';
import { getRSAKeyPair, wrapAESKey } from '../crypto/rsa';
import { computeSHA256Hex } from '../crypto/hash';
import { storageProvider } from '../storage/LocalDemoStorageProvider';
import { generateFileId, FileMetadata } from '../storage/StorageProvider';

export interface EncryptionResult {
  success: boolean;
  fileId?: string;
  metadata?: FileMetadata;
  error?: string;
  steps: EncryptionStep[];
}

export interface EncryptionStep {
  name: string;
  status: 'pending' | 'running' | 'complete' | 'error';
  details?: string;
  duration?: number;
}

export type ProgressCallback = (steps: EncryptionStep[]) => void;

export async function encryptFile(
  file: File,
  onProgress?: ProgressCallback
): Promise<EncryptionResult> {
  const steps: EncryptionStep[] = [
    { name: 'Reading file', status: 'pending' },
    { name: 'Generating AES-256 key', status: 'pending' },
    { name: 'Computing SHA-256 hash', status: 'pending' },
    { name: 'Encrypting with AES-256-CBC', status: 'pending' },
    { name: 'Wrapping key with RSA-2048', status: 'pending' },
    { name: 'Storing encrypted data', status: 'pending' },
  ];

  const updateStep = (index: number, update: Partial<EncryptionStep>) => {
    steps[index] = { ...steps[index], ...update };
    onProgress?.(steps);
  };

  try {
    // Step 1: Read file as ArrayBuffer
    updateStep(0, { status: 'running' });
    const startRead = performance.now();
    const plaintext = await file.arrayBuffer();
    updateStep(0, { 
      status: 'complete', 
      duration: performance.now() - startRead,
      details: `${(file.size / 1024).toFixed(2)} KB`
    });

    // Step 2: Generate unique AES key and IV
    updateStep(1, { status: 'running' });
    const startKey = performance.now();
    const { key: aesKey, keyBytes: aesKeyBytes } = await generateAESKey();
    const iv = generateIV();
    updateStep(1, { 
      status: 'complete', 
      duration: performance.now() - startKey,
      details: '256-bit key + 128-bit IV'
    });

    // Step 3: Compute hash of original file
    updateStep(2, { status: 'running' });
    const startHash = performance.now();
    const sha256Hash = await computeSHA256Hex(plaintext);
    updateStep(2, { 
      status: 'complete', 
      duration: performance.now() - startHash,
      details: sha256Hash.substring(0, 16) + '...'
    });

    // Step 4: Encrypt file using AES-256-CBC
    updateStep(3, { status: 'running' });
    const startEncrypt = performance.now();
    const encryptedData = await encryptAES(plaintext, aesKey, iv);
    updateStep(3, { 
      status: 'complete', 
      duration: performance.now() - startEncrypt,
      details: `${(encryptedData.byteLength / 1024).toFixed(2)} KB encrypted`
    });

    // Step 5: Wrap AES key with RSA public key
    updateStep(4, { status: 'running' });
    const startWrap = performance.now();
    const { publicKey } = await getRSAKeyPair();
    const wrappedKey = await wrapAESKey(new Uint8Array(aesKeyBytes), publicKey);
    updateStep(4, {
      status: 'complete', 
      duration: performance.now() - startWrap,
      details: `${wrappedKey.byteLength} bytes wrapped key`
    });

    // Step 6: Store encrypted file and metadata
    updateStep(5, { status: 'running' });
    const startStore = performance.now();
    
    const fileId = generateFileId();
    const metadata: FileMetadata = {
      fileId,
      originalFilename: file.name,
      encryptedAESKey: arrayBufferToBase64(wrappedKey),
      iv: arrayBufferToBase64(new Uint8Array(iv).buffer as ArrayBuffer),
      sha256Hash,
      uploadTimestamp: Date.now(),
      fileSize: file.size,
      mimeType: file.type || 'application/octet-stream',
    };

    await storageProvider.saveEncryptedFile(fileId, encryptedData);
    await storageProvider.saveMetadata(metadata);
    
    updateStep(5, { 
      status: 'complete', 
      duration: performance.now() - startStore,
      details: `ID: ${fileId.substring(0, 12)}...`
    });

    return {
      success: true,
      fileId,
      metadata,
      steps,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const pendingStep = steps.findIndex(s => s.status === 'running');
    if (pendingStep >= 0) {
      updateStep(pendingStep, { status: 'error', details: errorMessage });
    }
    
    return {
      success: false,
      error: errorMessage,
      steps,
    };
  }
}
