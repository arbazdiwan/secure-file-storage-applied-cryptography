/**
 * Storage Provider Interface
 * 
 * This abstraction layer ensures that UI and crypto logic
 * never directly access storage mechanisms.
 * 
 * In production, this could be swapped for:
 * - Server-side file storage
 * - Cloud storage (S3, GCS)
 * - Encrypted database storage
 */

export interface FileMetadata {
  fileId: string;
  originalFilename: string;
  encryptedAESKey: string;  // Base64
  iv: string;               // Base64
  sha256Hash: string;       // Hex
  uploadTimestamp: number;
  fileSize: number;
  mimeType: string;
}

export interface StorageProvider {
  /**
   * Save encrypted file data
   */
  saveEncryptedFile(fileId: string, buffer: ArrayBuffer): Promise<void>;

  /**
   * Load encrypted file data
   */
  loadEncryptedFile(fileId: string): Promise<ArrayBuffer>;

  /**
   * Delete encrypted file
   */
  deleteEncryptedFile(fileId: string): Promise<void>;

  /**
   * Save file metadata
   */
  saveMetadata(metadata: FileMetadata): Promise<void>;

  /**
   * Load all file metadata
   */
  loadAllMetadata(): Promise<FileMetadata[]>;

  /**
   * Load single file metadata
   */
  loadMetadata(fileId: string): Promise<FileMetadata | null>;

  /**
   * Delete file metadata
   */
  deleteMetadata(fileId: string): Promise<void>;

  /**
   * Clear all stored data
   */
  clearAll(): Promise<void>;
}

/**
 * Generate a unique file ID
 */
export function generateFileId(): string {
  const timestamp = Date.now().toString(36);
  const random = crypto.getRandomValues(new Uint8Array(8));
  const randomHex = Array.from(random)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return `${timestamp}-${randomHex}`;
}
