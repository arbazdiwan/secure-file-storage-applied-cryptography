import { useState, useCallback, useRef } from 'react';
import { Upload, Lock, FileKey } from 'lucide-react';
import { cn } from '@/lib/utils';
import { encryptFile, EncryptionStep } from '@/services/encryptFile';
import { FileMetadata } from '@/storage/StorageProvider';
import { ProgressSteps } from './ProgressSteps';

interface FileUploaderProps {
  onFileEncrypted: (metadata: FileMetadata) => void;
  onError: (error: string) => void;
}

export function FileUploader({ onFileEncrypted, onError }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [currentFile, setCurrentFile] = useState<string | null>(null);
  const [steps, setSteps] = useState<EncryptionStep[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = async (file: File) => {
    setIsEncrypting(true);
    setCurrentFile(file.name);
    setSteps([]);

    try {
      const result = await encryptFile(file, (updatedSteps) => {
        setSteps([...updatedSteps]);
      });

      if (result.success && result.metadata) {
        onFileEncrypted(result.metadata);
      } else {
        onError(result.error || 'Encryption failed');
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setTimeout(() => {
        setIsEncrypting(false);
        setCurrentFile(null);
        setSteps([]);
      }, 1500);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      processFile(files[0]);
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
    // Reset input
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }, []);

  const handleClick = () => {
    if (!isEncrypting) {
      inputRef.current?.click();
    }
  };

  return (
    <div className="space-y-4">
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'upload-zone cursor-pointer relative overflow-hidden',
          isDragging && 'drag-active',
          isEncrypting && 'pointer-events-none opacity-75'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          onChange={handleFileSelect}
          className="hidden"
          disabled={isEncrypting}
        />

        <div className="flex flex-col items-center justify-center py-8 text-center">
          {isEncrypting ? (
            <>
              <div className="relative">
                <Lock className="h-12 w-12 text-warning animate-pulse" />
                <FileKey className="h-5 w-5 text-primary absolute -right-1 -bottom-1" />
              </div>
              <p className="font-mono text-sm text-warning mt-4">
                ENCRYPTING: {currentFile}
              </p>
            </>
          ) : (
            <>
              <div className="relative">
                <Upload className="h-12 w-12 text-primary" />
                <Lock className="h-5 w-5 text-muted-foreground absolute -right-1 -bottom-1" />
              </div>
              <p className="font-mono text-sm text-foreground mt-4">
                Drop file here or click to upload
              </p>
              <p className="font-mono text-xs text-muted-foreground mt-2">
                Files are encrypted with AES-256-CBC + RSA-2048
              </p>
            </>
          )}
        </div>

        {/* Animated border effect */}
        {isDragging && (
          <div className="absolute inset-0 border-2 border-primary rounded-lg animate-pulse pointer-events-none" />
        )}
      </div>

      {/* Encryption Progress */}
      {isEncrypting && steps.length > 0 && (
        <ProgressSteps steps={steps} title="ENCRYPTION_PROGRESS" />
      )}
    </div>
  );
}
