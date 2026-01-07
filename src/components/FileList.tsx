import { useState } from 'react';
import { 
  FileText, 
  Download, 
  Trash2, 
  Shield, 
  Clock, 
  Lock,
  CheckCircle,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { FileMetadata } from '@/storage/StorageProvider';
import { decryptFile, downloadDecryptedFile, DecryptionStep } from '@/services/decryptFile';
import { storageProvider } from '@/storage/LocalDemoStorageProvider';
import { ProgressSteps } from './ProgressSteps';
import { formatHashForDisplay } from '@/crypto/hash';

interface FileListProps {
  files: FileMetadata[];
  onFileDeleted: (fileId: string) => void;
  onError: (error: string) => void;
  onSuccess: (message: string) => void;
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface FileItemProps {
  file: FileMetadata;
  onDelete: () => void;
  onError: (error: string) => void;
  onSuccess: (message: string) => void;
}

function FileItem({ file, onDelete, onError, onSuccess }: FileItemProps) {
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [steps, setSteps] = useState<DecryptionStep[]>([]);
  const [decryptionResult, setDecryptionResult] = useState<'success' | 'failed' | null>(null);

  const handleDownload = async () => {
    setIsDecrypting(true);
    setSteps([]);
    setDecryptionResult(null);

    try {
      const result = await decryptFile(file.fileId, (updatedSteps) => {
        setSteps([...updatedSteps]);
      });

      if (result.success && result.data && result.metadata) {
        setDecryptionResult('success');
        downloadDecryptedFile(result.data, result.metadata.originalFilename, result.metadata.mimeType);
        onSuccess(`Successfully decrypted and downloaded: ${result.metadata.originalFilename}`);
      } else {
        setDecryptionResult('failed');
        onError(result.error || 'Decryption failed');
      }
    } catch (err) {
      setDecryptionResult('failed');
      onError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setTimeout(() => {
        setIsDecrypting(false);
        setSteps([]);
        setDecryptionResult(null);
      }, 2000);
    }
  };

  const handleDelete = async () => {
    try {
      await storageProvider.deleteEncryptedFile(file.fileId);
      await storageProvider.deleteMetadata(file.fileId);
      onDelete();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete file');
    }
  };

  return (
    <div className="file-card animate-fade-in">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 p-3 bg-muted rounded-lg">
          <FileText className="h-6 w-6 text-primary" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Lock className="h-3 w-3 text-success" />
            <h4 className="font-mono text-sm font-semibold text-foreground truncate">
              {file.originalFilename}
            </h4>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3 w-3 text-muted-foreground" />
              <span className="font-mono text-xs text-muted-foreground">
                {formatDate(file.uploadTimestamp)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Shield className="h-3 w-3 text-muted-foreground" />
              <span className="font-mono text-xs text-muted-foreground">
                {formatSize(file.fileSize)}
              </span>
            </div>
          </div>

          <div className="mt-2">
            <span className="hex-display">
              SHA-256: {formatHashForDisplay(file.sha256Hash, 24)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {decryptionResult === 'success' && (
            <CheckCircle className="h-5 w-5 text-success" />
          )}
          {decryptionResult === 'failed' && (
            <AlertTriangle className="h-5 w-5 text-destructive" />
          )}
          
          <button
            onClick={handleDownload}
            disabled={isDecrypting}
            className={cn(
              'p-2 rounded-lg transition-all duration-200',
              'hover:bg-primary/10 hover:text-primary',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'border border-transparent hover:border-primary/30'
            )}
            title="Decrypt & Download"
          >
            {isDecrypting ? (
              <Loader2 className="h-5 w-5 animate-spin text-warning" />
            ) : (
              <Download className="h-5 w-5" />
            )}
          </button>

          <button
            onClick={handleDelete}
            disabled={isDecrypting}
            className={cn(
              'p-2 rounded-lg transition-all duration-200',
              'hover:bg-destructive/10 hover:text-destructive',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'border border-transparent hover:border-destructive/30'
            )}
            title="Delete"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Decryption Progress */}
      {isDecrypting && steps.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border">
          <ProgressSteps steps={steps} title="DECRYPTION_PROGRESS" />
        </div>
      )}
    </div>
  );
}

export function FileList({ files, onFileDeleted, onError, onSuccess }: FileListProps) {
  if (files.length === 0) {
    return (
      <div className="cyber-card text-center py-12">
        <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="font-mono text-muted-foreground">
          No encrypted files yet
        </p>
        <p className="font-mono text-xs text-muted-foreground mt-2">
          Upload a file to encrypt it securely
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-mono text-sm font-semibold text-primary glow-text">
          [ENCRYPTED_FILES] ({files.length})
        </h3>
      </div>
      
      <div className="space-y-3">
        {files.map((file) => (
          <FileItem
            key={file.fileId}
            file={file}
            onDelete={() => onFileDeleted(file.fileId)}
            onError={onError}
            onSuccess={onSuccess}
          />
        ))}
      </div>
    </div>
  );
}
