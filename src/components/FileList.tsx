import { Shield } from 'lucide-react';
import { FileMetadata } from '@/storage/StorageProvider';
import { FileDetails } from './FileDetails';

interface FileListProps {
  files: FileMetadata[];
  onFileDeleted: (fileId: string) => void;
  onError: (error: string) => void;
  onSuccess: (message: string) => void;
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
          <FileDetails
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
