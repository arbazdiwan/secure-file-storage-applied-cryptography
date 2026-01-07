/**
 * Local Demo Storage Provider
 * 
 * Browser-based implementation using:
 * - IndexedDB for encrypted file storage (simulating filesystem)
 * - localStorage for metadata
 * 
 * Note: In a real deployment, encrypted files would be stored
 * on a secure server filesystem. This demo uses IndexedDB
 * to simulate that behavior in the browser.
 */

import { FileMetadata, StorageProvider } from './StorageProvider';

const DB_NAME = 'SecureFileStorage';
const DB_VERSION = 1;
const STORE_NAME = 'encryptedFiles';
const METADATA_KEY = 'secureFileMetadata';

class LocalDemoStorageProvider implements StorageProvider {
  private dbPromise: Promise<IDBDatabase>;

  constructor() {
    this.dbPromise = this.initDatabase();
  }

  private initDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        reject(new Error('Failed to open IndexedDB'));
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'fileId' });
        }
      };
    });
  }

  async saveEncryptedFile(fileId: string, buffer: ArrayBuffer): Promise<void> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      const request = store.put({
        fileId,
        data: buffer,
        storedAt: Date.now(),
      });

      request.onerror = () => reject(new Error('Failed to save encrypted file'));
      request.onsuccess = () => resolve();
    });
  }

  async loadEncryptedFile(fileId: string): Promise<ArrayBuffer> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(fileId);

      request.onerror = () => reject(new Error('Failed to load encrypted file'));
      request.onsuccess = () => {
        if (request.result) {
          resolve(request.result.data);
        } else {
          reject(new Error(`File not found: ${fileId}`));
        }
      };
    });
  }

  async deleteEncryptedFile(fileId: string): Promise<void> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(fileId);

      request.onerror = () => reject(new Error('Failed to delete encrypted file'));
      request.onsuccess = () => resolve();
    });
  }

  async saveMetadata(metadata: FileMetadata): Promise<void> {
    const allMetadata = await this.loadAllMetadata();
    const existingIndex = allMetadata.findIndex(m => m.fileId === metadata.fileId);
    
    if (existingIndex >= 0) {
      allMetadata[existingIndex] = metadata;
    } else {
      allMetadata.push(metadata);
    }

    localStorage.setItem(METADATA_KEY, JSON.stringify(allMetadata));
  }

  async loadAllMetadata(): Promise<FileMetadata[]> {
    const stored = localStorage.getItem(METADATA_KEY);
    if (!stored) {
      return [];
    }
    
    try {
      return JSON.parse(stored) as FileMetadata[];
    } catch {
      return [];
    }
  }

  async loadMetadata(fileId: string): Promise<FileMetadata | null> {
    const allMetadata = await this.loadAllMetadata();
    return allMetadata.find(m => m.fileId === fileId) || null;
  }

  async deleteMetadata(fileId: string): Promise<void> {
    const allMetadata = await this.loadAllMetadata();
    const filtered = allMetadata.filter(m => m.fileId !== fileId);
    localStorage.setItem(METADATA_KEY, JSON.stringify(filtered));
  }

  async clearAll(): Promise<void> {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onerror = () => reject(new Error('Failed to clear storage'));
      request.onsuccess = () => {
        localStorage.removeItem(METADATA_KEY);
        resolve();
      };
    });
  }
}

// Singleton instance
export const storageProvider = new LocalDemoStorageProvider();
