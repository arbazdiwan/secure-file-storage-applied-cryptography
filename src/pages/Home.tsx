import { useState, useEffect } from 'react';
import { FileMetadata } from '@/storage/StorageProvider';
import { storageProvider } from '@/storage/LocalDemoStorageProvider';
import { FileUploader } from '@/components/FileUploader';
import { FileList } from '@/components/FileList';
import { KeyExporter } from '@/components/KeyExporter';

export default function Home() {
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadFiles();
  }, []);

  const loadFiles = async () => {
    const fileList = await storageProvider.loadAllMetadata();
    setFiles(fileList);
  };

  const handleFileEncrypted = async () => {
    await loadFiles();
    setMessage({ type: 'success', text: 'File encrypted successfully!' });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleFileDeleted = async (fileId: string) => {
    await storageProvider.deleteEncryptedFile(fileId);
    await storageProvider.deleteMetadata(fileId);
    await loadFiles();
    setMessage({ type: 'success', text: 'File deleted successfully!' });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleError = (error: string) => {
    setMessage({ type: 'error', text: error });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleSuccess = (text: string) => {
    setMessage({ type: 'success', text });
    setTimeout(() => setMessage(null), 3000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Simple Header */}
      <header className="bg-white border-b border-gray-200 py-6">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-2xl font-bold text-gray-900">Secure File Storage</h1>
          <p className="text-sm text-gray-600 mt-1">Arbaz Diwan (0471998)</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        {/* Message Banner */}
        {message && (
          <div
            className={`p-4 rounded border ${
              message.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Upload Section */}
        <section className="bg-white rounded border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload File</h2>
          <FileUploader onFileEncrypted={handleFileEncrypted} onError={handleError} />
        </section>

        {/* Files List Section */}
        <section className="bg-white rounded border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Encrypted Files</h2>
          <FileList
            files={files}
            onFileDeleted={handleFileDeleted}
            onError={handleError}
            onSuccess={handleSuccess}
          />
        </section>

        {/* Keys Section */}
        <section className="bg-white rounded border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">RSA Keys</h2>
          <KeyExporter />
        </section>
      </main>

      {/* Simple Footer */}
      <footer className="bg-white border-t border-gray-200 py-4 mt-8">
        <div className="max-w-4xl mx-auto px-4 text-center text-sm text-gray-500">
          AES-256 + RSA-2048 Hybrid Encryption
        </div>
      </footer>
    </div>
  );
}
