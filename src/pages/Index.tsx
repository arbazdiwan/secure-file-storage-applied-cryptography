import { useState, useEffect, useCallback } from 'react';
import { Shield, Lock, AlertTriangle, BookOpen } from 'lucide-react';
import { FileUploader } from '@/components/FileUploader';
import { FileList } from '@/components/FileList';
import { CryptoInfo } from '@/components/CryptoInfo';
import { KeyExporter } from '@/components/KeyExporter';
import { StatusBanner, StatusType } from '@/components/StatusBanner';
import { FileMetadata } from '@/storage/StorageProvider';
import { storageProvider } from '@/storage/LocalDemoStorageProvider';

interface StatusMessage {
  id: number;
  type: StatusType;
  title: string;
  message?: string;
}

const Index = () => {
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [statusMessages, setStatusMessages] = useState<StatusMessage[]>([]);

  // Load files on mount
  useEffect(() => {
    const loadFiles = async () => {
      const metadata = await storageProvider.loadAllMetadata();
      setFiles(metadata);
    };
    loadFiles();
  }, []);

  const addStatus = useCallback((type: StatusType, title: string, message?: string) => {
    const id = Date.now();
    setStatusMessages(prev => [...prev, { id, type, title, message }]);
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      setStatusMessages(prev => prev.filter(m => m.id !== id));
    }, 5000);
  }, []);

  const handleFileEncrypted = useCallback((metadata: FileMetadata) => {
    setFiles(prev => [metadata, ...prev]);
    addStatus('success', 'File Encrypted Successfully', `${metadata.originalFilename} is now securely stored`);
  }, [addStatus]);

  const handleFileDeleted = useCallback((fileId: string) => {
    setFiles(prev => prev.filter(f => f.fileId !== fileId));
    addStatus('info', 'File Deleted', 'Encrypted file has been removed');
  }, [addStatus]);

  const handleError = useCallback((error: string) => {
    addStatus('error', 'Operation Failed', error);
  }, [addStatus]);

  const handleSuccess = useCallback((message: string) => {
    addStatus('success', 'Success', message);
  }, [addStatus]);

  const dismissStatus = useCallback((id: number) => {
    setStatusMessages(prev => prev.filter(m => m.id !== id));
  }, []);

  return (
    <div className="min-h-screen bg-background cyber-grid">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Shield className="h-8 w-8 text-primary" />
                <Lock className="h-4 w-4 text-secondary absolute -right-1 -bottom-1" />
              </div>
              <div>
                <h1 className="font-mono font-bold text-lg text-gradient-cyber">
                  SECURE FILE STORAGE
                </h1>
                <p className="font-mono text-xs text-muted-foreground">
                  Applied Cryptography Demo
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-muted-foreground">
              <BookOpen className="h-4 w-4" />
              <span className="font-mono text-xs hidden sm:inline">CPSC-5207 Project</span>
            </div>
          </div>
        </div>
      </header>

      {/* Status Messages */}
      {statusMessages.length > 0 && (
        <div className="container mx-auto px-4 py-4 space-y-2">
          {statusMessages.map((status) => (
            <StatusBanner
              key={status.id}
              type={status.type}
              title={status.title}
              message={status.message}
              onDismiss={() => dismissStatus(status.id)}
            />
          ))}
        </div>
      )}

      {/* Demo Notice */}
      <div className="container mx-auto px-4 pt-6">
        <div className="flex items-start gap-3 p-4 bg-warning/5 border border-warning/20 rounded-lg">
          <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-mono text-sm text-warning font-semibold">
              ACADEMIC DEMONSTRATION
            </p>
            <p className="font-mono text-xs text-muted-foreground mt-1">
              This prototype demonstrates applied cryptographic concepts. Files are encrypted in-browser
              using Web Crypto API. In production systems, cryptographic operations and storage would
              be handled server-side with hardware security modules.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Upload & Files */}
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h2 className="font-mono text-sm font-semibold text-primary mb-4 glow-text">
                [UPLOAD_FILE]
              </h2>
              <FileUploader 
                onFileEncrypted={handleFileEncrypted}
                onError={handleError}
              />
            </section>

            <section>
              <FileList 
                files={files}
                onFileDeleted={handleFileDeleted}
                onError={handleError}
                onSuccess={handleSuccess}
              />
            </section>
          </div>

          {/* Right Column - Crypto Info */}
          <div className="space-y-6">
            <CryptoInfo />
            
            <KeyExporter />

            {/* Workflow Diagram */}
            <div className="cyber-card">
              <h3 className="font-mono text-sm font-semibold text-primary mb-4 glow-text">
                [ENCRYPTION_WORKFLOW]
              </h3>
              <div className="space-y-3 font-mono text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center text-primary">1</div>
                  <span className="text-muted-foreground">Generate AES-256 key + IV</span>
                </div>
                <div className="w-px h-3 bg-border ml-3" />
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center text-primary">2</div>
                  <span className="text-muted-foreground">Compute SHA-256 hash</span>
                </div>
                <div className="w-px h-3 bg-border ml-3" />
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center text-primary">3</div>
                  <span className="text-muted-foreground">Encrypt file with AES-CBC</span>
                </div>
                <div className="w-px h-3 bg-border ml-3" />
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center text-primary">4</div>
                  <span className="text-muted-foreground">Wrap AES key with RSA</span>
                </div>
                <div className="w-px h-3 bg-border ml-3" />
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center text-primary">5</div>
                  <span className="text-muted-foreground">Store encrypted + metadata</span>
                </div>
              </div>
            </div>

            {/* Security Guarantees */}
            <div className="cyber-card">
              <h3 className="font-mono text-sm font-semibold text-primary mb-4 glow-text">
                [SECURITY_GUARANTEES]
              </h3>
              <ul className="space-y-2 font-mono text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Unique key per file (no key reuse)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>AES keys wrapped with RSA-OAEP</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Integrity verified before download</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>No plaintext stored on disk</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Constant-time hash comparison</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-12">
        <div className="container mx-auto px-4 py-6">
          <p className="font-mono text-xs text-center text-muted-foreground">
            Applied Cryptography (CPSC-5207) • Secure File Storage Demonstration
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
