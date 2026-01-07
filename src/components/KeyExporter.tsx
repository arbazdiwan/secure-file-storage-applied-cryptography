import { useState, useEffect } from 'react';
import { Key, Download, Copy, Check, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  getRSAKeyPair, 
  exportPublicKeyPEM, 
  exportPrivateKeyPEM, 
  getKeyFingerprint 
} from '@/crypto/rsa';

export function KeyExporter() {
  const [publicKeyPEM, setPublicKeyPEM] = useState<string>('');
  const [privateKeyPEM, setPrivateKeyPEM] = useState<string>('');
  const [fingerprint, setFingerprint] = useState<string>('');
  const [showPrivate, setShowPrivate] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadKeys = async () => {
      try {
        const { publicKey, privateKey } = await getRSAKeyPair();
        const [pubPEM, privPEM, fp] = await Promise.all([
          exportPublicKeyPEM(publicKey),
          exportPrivateKeyPEM(privateKey),
          getKeyFingerprint(publicKey),
        ]);
        setPublicKeyPEM(pubPEM);
        setPrivateKeyPEM(privPEM);
        setFingerprint(fp);
      } catch (error) {
        console.error('Failed to export keys:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadKeys();
  }, []);

  const copyToClipboard = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const downloadKey = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const CopyButton = ({ text, field }: { text: string; field: string }) => (
    <button
      onClick={() => copyToClipboard(text, field)}
      className="p-1.5 rounded hover:bg-muted transition-colors"
      title="Copy to clipboard"
    >
      {copiedField === field ? (
        <Check className="h-4 w-4 text-success" />
      ) : (
        <Copy className="h-4 w-4 text-muted-foreground" />
      )}
    </button>
  );

  if (isLoading) {
    return (
      <div className="cyber-card">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-muted rounded w-1/2" />
          <div className="h-24 bg-muted rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="cyber-card">
      <h3 className="font-mono text-sm font-semibold text-primary mb-4 glow-text">
        [RSA_KEY_EXPORT]
      </h3>

      <div className="space-y-4">
        {/* Fingerprint */}
        <div className="flex items-center justify-between p-2 bg-muted/50 rounded">
          <div>
            <span className="font-mono text-[10px] text-muted-foreground uppercase">Key Fingerprint</span>
            <p className="font-mono text-sm text-foreground">{fingerprint}</p>
          </div>
          <CopyButton text={fingerprint} field="fingerprint" />
        </div>

        {/* Public Key */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-secondary">Public Key (PEM)</span>
            <div className="flex items-center gap-1">
              <CopyButton text={publicKeyPEM} field="publicKey" />
              <button
                onClick={() => downloadKey(publicKeyPEM, 'public_key.pem')}
                className="p-1.5 rounded hover:bg-muted transition-colors"
                title="Download public key"
              >
                <Download className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
          </div>
          <pre className="font-mono text-[10px] text-muted-foreground bg-muted/50 rounded p-2 overflow-x-auto max-h-32">
            {publicKeyPEM}
          </pre>
        </div>

        {/* Private Key */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-destructive flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              Private Key (PEM)
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowPrivate(!showPrivate)}
                className="p-1.5 rounded hover:bg-muted transition-colors"
                title={showPrivate ? 'Hide private key' : 'Show private key'}
              >
                {showPrivate ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </button>
              <CopyButton text={privateKeyPEM} field="privateKey" />
              <button
                onClick={() => downloadKey(privateKeyPEM, 'private_key.pem')}
                className="p-1.5 rounded hover:bg-muted transition-colors"
                title="Download private key"
              >
                <Download className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
          </div>
          
          {showPrivate ? (
            <pre className="font-mono text-[10px] text-muted-foreground bg-destructive/5 border border-destructive/20 rounded p-2 overflow-x-auto max-h-32">
              {privateKeyPEM}
            </pre>
          ) : (
            <div className="font-mono text-xs text-muted-foreground bg-muted/50 rounded p-3 text-center">
              Click 👁 to reveal private key
            </div>
          )}
        </div>

        {/* Terminal Instructions */}
        <div className="mt-4 p-3 bg-secondary/5 border border-secondary/20 rounded space-y-2">
          <h4 className="font-mono text-xs text-secondary font-semibold">Terminal Commands</h4>
          <div className="space-y-1">
            <p className="font-mono text-[10px] text-muted-foreground">
              <strong>1. Unwrap AES key:</strong>
            </p>
            <code className="font-mono text-[10px] text-foreground block bg-muted/50 p-1 rounded">
              openssl pkeyutl -decrypt -inkey private_key.pem -in wrapped_aes_key.bin -out aes_key.bin -pkeyopt rsa_padding_mode:oaep -pkeyopt rsa_oaep_md:sha256
            </code>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-[10px] text-muted-foreground">
              <strong>2. Decrypt file:</strong>
            </p>
            <code className="font-mono text-[10px] text-foreground block bg-muted/50 p-1 rounded">
              openssl enc -d -aes-256-cbc -in file.encrypted -out file.decrypted -K $(xxd -p aes_key.bin) -iv $(echo "IV_HEX_HERE")
            </code>
          </div>
        </div>
      </div>
    </div>
  );
}
