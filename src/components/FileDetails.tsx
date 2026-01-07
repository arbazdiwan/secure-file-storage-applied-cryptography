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
  Loader2,
  Eye,
  Copy,
  Check,
  FileDown,
  FileKey
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { FileMetadata } from '@/storage/StorageProvider';
import { decryptFile, downloadDecryptedFile, DecryptionStep } from '@/services/decryptFile';
import { storageProvider } from '@/storage/LocalDemoStorageProvider';
import { ProgressSteps } from './ProgressSteps';
import { formatHashForDisplay } from '@/crypto/hash';

interface FileDetailsProps {
  file: FileMetadata;
  onDelete: () => void;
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

export function FileDetails({ file, onDelete, onError, onSuccess }: FileDetailsProps) {
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [steps, setSteps] = useState<DecryptionStep[]>([]);
  const [decryptionResult, setDecryptionResult] = useState<'success' | 'failed' | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleDecryptAndDownload = async () => {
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

  const handleDownloadEncrypted = async () => {
    try {
      const encryptedData = await storageProvider.loadEncryptedFile(file.fileId);
      const blob = new Blob([encryptedData], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `${file.originalFilename}.encrypted`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      onSuccess(`Downloaded encrypted file: ${file.originalFilename}.encrypted`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to download encrypted file');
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

  const copyToClipboard = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const CopyButton = ({ text, field }: { text: string; field: string }) => (
    <button
      onClick={() => copyToClipboard(text, field)}
      className="p-1 rounded hover:bg-muted transition-colors"
      title="Copy to clipboard"
    >
      {copiedField === field ? (
        <Check className="h-3 w-3 text-success" />
      ) : (
        <Copy className="h-3 w-3 text-muted-foreground" />
      )}
    </button>
  );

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
          
          {/* Show Details Toggle */}
          <button
            onClick={() => setShowDetails(!showDetails)}
            className={cn(
              'p-2 rounded-lg transition-all duration-200',
              'hover:bg-accent/10 hover:text-accent',
              'border border-transparent hover:border-accent/30',
              showDetails && 'bg-accent/10 text-accent border-accent/30'
            )}
            title="View Crypto Details"
          >
            <Eye className="h-5 w-5" />
          </button>

          {/* Download Encrypted */}
          <button
            onClick={handleDownloadEncrypted}
            className={cn(
              'p-2 rounded-lg transition-all duration-200',
              'hover:bg-warning/10 hover:text-warning',
              'border border-transparent hover:border-warning/30'
            )}
            title="Download Encrypted File"
          >
            <FileKey className="h-5 w-5" />
          </button>

          {/* Decrypt & Download */}
          <button
            onClick={handleDecryptAndDownload}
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
              <FileDown className="h-5 w-5" />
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

      {/* Crypto Details Panel */}
      {showDetails && (
        <div className="mt-4 pt-4 border-t border-border space-y-3">
          <h5 className="font-mono text-xs font-semibold text-accent">
            [CRYPTO_PARAMETERS] - For Terminal Reproduction
          </h5>
          
          <div className="space-y-2">
            <div className="bg-muted/50 rounded p-2">
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-[10px] text-muted-foreground uppercase">IV (Base64)</span>
                <CopyButton text={file.iv} field="iv" />
              </div>
              <code className="font-mono text-xs text-foreground break-all">{file.iv}</code>
            </div>

            <div className="bg-muted/50 rounded p-2">
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-[10px] text-muted-foreground uppercase">Encrypted AES Key (Base64)</span>
                <CopyButton text={file.encryptedAESKey} field="aesKey" />
              </div>
              <code className="font-mono text-xs text-foreground break-all">{file.encryptedAESKey}</code>
            </div>

            <div className="bg-muted/50 rounded p-2">
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-[10px] text-muted-foreground uppercase">SHA-256 Hash</span>
                <CopyButton text={file.sha256Hash} field="hash" />
              </div>
              <code className="font-mono text-xs text-foreground break-all">{file.sha256Hash}</code>
            </div>

            <div className="bg-muted/50 rounded p-2">
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-[10px] text-muted-foreground uppercase">File ID</span>
                <CopyButton text={file.fileId} field="fileId" />
              </div>
              <code className="font-mono text-xs text-foreground break-all">{file.fileId}</code>
            </div>
          </div>

          <div className="mt-3 p-2 bg-primary/5 border border-primary/20 rounded">
            <p className="font-mono text-[10px] text-muted-foreground">
              <strong className="text-primary">Terminal Usage:</strong> Download the encrypted file and RSA keys from the panel above. 
              Use OpenSSL to decrypt: First unwrap the AES key with RSA, then decrypt the file with AES-256-CBC using the IV above.
            </p>
          </div>
        </div>
      )}

      {/* Decryption Progress */}
      {isDecrypting && steps.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border">
          <ProgressSteps steps={steps} title="DECRYPTION_PROGRESS" />
        </div>
      )}
    </div>
  );
}
