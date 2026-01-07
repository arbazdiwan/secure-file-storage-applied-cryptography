import { CheckCircle, Circle, Loader2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Step {
  name: string;
  status: 'pending' | 'running' | 'complete' | 'error';
  details?: string;
  duration?: number;
}

interface ProgressStepsProps {
  steps: Step[];
  title: string;
}

export function ProgressSteps({ steps, title }: ProgressStepsProps) {
  return (
    <div className="cyber-card animate-fade-in">
      <h3 className="font-mono text-sm font-semibold text-primary mb-4 glow-text">
        [{title}]
      </h3>
      <div className="space-y-3">
        {steps.map((step, index) => (
          <div key={index} className="flex items-start gap-3">
            <div className="mt-0.5">
              {step.status === 'pending' && (
                <Circle className="h-4 w-4 text-muted-foreground" />
              )}
              {step.status === 'running' && (
                <Loader2 className="h-4 w-4 text-warning animate-spin" />
              )}
              {step.status === 'complete' && (
                <CheckCircle className="h-4 w-4 text-success" />
              )}
              {step.status === 'error' && (
                <XCircle className="h-4 w-4 text-destructive" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'font-mono text-sm',
                    step.status === 'pending' && 'text-muted-foreground',
                    step.status === 'running' && 'text-warning',
                    step.status === 'complete' && 'text-foreground',
                    step.status === 'error' && 'text-destructive'
                  )}
                >
                  {step.name}
                </span>
                {step.duration !== undefined && (
                  <span className="font-mono text-xs text-muted-foreground">
                    {step.duration.toFixed(0)}ms
                  </span>
                )}
              </div>
              {step.details && (
                <p
                  className={cn(
                    'font-mono text-xs mt-0.5 truncate',
                    step.status === 'error' ? 'text-destructive' : 'text-muted-foreground'
                  )}
                >
                  → {step.details}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
