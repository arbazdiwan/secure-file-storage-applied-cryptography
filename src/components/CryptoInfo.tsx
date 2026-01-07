import { useState, useEffect } from 'react';
import { Key, Shield, Hash, Fingerprint } from 'lucide-react';
import { getRSAKeyPair, getKeyFingerprint } from '@/crypto/rsa';

export function CryptoInfo() {
  const [fingerprint, setFingerprint] = useState<string>('Loading...');
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initCrypto = async () => {
      try {
        const { publicKey } = await getRSAKeyPair();
        const fp = await getKeyFingerprint(publicKey);
        setFingerprint(fp);
        setIsInitialized(true);
      } catch (error) {
        setFingerprint('Failed to initialize');
      }
    };
    initCrypto();
  }, []);

  return (
    <div className="cyber-card">
      <h3 className="font-mono text-sm font-semibold text-primary mb-4 glow-text">
        [CRYPTOGRAPHIC_STATUS]
      </h3>

      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-muted rounded">
            <Key className="h-4 w-4 text-secondary" />
          </div>
          <div>
            <p className="font-mono text-xs text-muted-foreground">RSA-2048 Key Pair</p>
            <p className="font-mono text-sm text-foreground">
              {isInitialized ? 'Active' : 'Initializing...'}
            </p>
          </div>
          <div className={`ml-auto h-2 w-2 rounded-full ${isInitialized ? 'bg-success animate-pulse' : 'bg-warning'}`} />
        </div>

        <div className="flex items-center gap-3">
          <div className="p-2 bg-muted rounded">
            <Fingerprint className="h-4 w-4 text-accent" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-mono text-xs text-muted-foreground">Public Key Fingerprint</p>
            <p className="font-mono text-sm text-foreground truncate">
              {fingerprint}
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-border">
          <h4 className="font-mono text-xs text-muted-foreground mb-3">Algorithms In Use</h4>
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col items-center p-2 bg-muted/50 rounded">
              <Shield className="h-4 w-4 text-primary mb-1" />
              <span className="font-mono text-xs text-center">AES-256</span>
              <span className="font-mono text-[10px] text-muted-foreground">Encryption</span>
            </div>
            <div className="flex flex-col items-center p-2 bg-muted/50 rounded">
              <Key className="h-4 w-4 text-secondary mb-1" />
              <span className="font-mono text-xs text-center">RSA-2048</span>
              <span className="font-mono text-[10px] text-muted-foreground">Key Wrap</span>
            </div>
            <div className="flex flex-col items-center p-2 bg-muted/50 rounded">
              <Hash className="h-4 w-4 text-accent mb-1" />
              <span className="font-mono text-xs text-center">SHA-256</span>
              <span className="font-mono text-[10px] text-muted-foreground">Integrity</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
