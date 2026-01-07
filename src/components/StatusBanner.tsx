import { Shield, AlertTriangle, CheckCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StatusType = 'info' | 'success' | 'warning' | 'error';

interface StatusBannerProps {
  type: StatusType;
  title: string;
  message?: string;
  onDismiss?: () => void;
  className?: string;
}

const statusConfig = {
  info: {
    icon: Info,
    bgClass: 'bg-secondary/20 border-secondary/50',
    iconClass: 'text-secondary',
    titleClass: 'text-secondary',
  },
  success: {
    icon: CheckCircle,
    bgClass: 'bg-success/10 border-success/30',
    iconClass: 'text-success',
    titleClass: 'text-success',
  },
  warning: {
    icon: AlertTriangle,
    bgClass: 'bg-warning/10 border-warning/30',
    iconClass: 'text-warning',
    titleClass: 'text-warning',
  },
  error: {
    icon: Shield,
    bgClass: 'bg-destructive/10 border-destructive/30',
    iconClass: 'text-destructive',
    titleClass: 'text-destructive',
  },
};

export function StatusBanner({ type, title, message, onDismiss, className }: StatusBannerProps) {
  const config = statusConfig[type];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        'relative flex items-start gap-3 rounded-lg border p-4 animate-fade-in',
        config.bgClass,
        className
      )}
    >
      <Icon className={cn('h-5 w-5 mt-0.5 flex-shrink-0', config.iconClass)} />
      <div className="flex-1 min-w-0">
        <h4 className={cn('font-mono font-semibold text-sm', config.titleClass)}>
          {title}
        </h4>
        {message && (
          <p className="text-muted-foreground text-sm mt-1 font-mono">
            {message}
          </p>
        )}
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="p-1 hover:bg-muted/50 rounded transition-colors"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
      )}
    </div>
  );
}
