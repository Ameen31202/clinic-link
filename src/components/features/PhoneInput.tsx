import { forwardRef } from 'react';
import { AlertCircle, CheckCircle2, Phone } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface PhoneInputProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  isValid?: boolean;
  isTouched?: boolean;
  placeholder?: string;
  required?: boolean;
  className?: string;
  id?: string;
  showValidIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(({
  label,
  value,
  onChange,
  onBlur,
  error,
  isValid,
  isTouched,
  placeholder = '07XX XXX XXXX',
  required = false,
  className,
  id = 'phone',
  showValidIcon = true,
  size = 'md',
}, ref) => {
  const hasError = isTouched && error;
  const showSuccess = isTouched && isValid && showValidIcon && value;

  const sizeClasses = {
    sm: 'h-9 text-sm',
    md: 'h-10 text-sm',
    lg: 'h-12 text-base',
  };

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <Label htmlFor={id} className="text-xs font-medium flex items-center gap-1.5">
          <Phone className="size-3 text-muted-foreground" />
          {label}
          {required && <span className="text-red-500">*</span>}
        </Label>
      )}
      
      <div className="relative">
        <Input
          ref={ref}
          id={id}
          type="tel"
          inputMode="numeric"
          dir="ltr"
          className={cn(
            'text-left tabular-nums pr-3',
            sizeClasses[size],
            hasError && 'border-red-400 focus-visible:ring-red-400/30',
            showSuccess && 'border-green-400 focus-visible:ring-green-400/30',
            (hasError || showSuccess) && 'pl-9',
          )}
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          onBlur={onBlur}
          aria-invalid={!!hasError}
          aria-describedby={hasError ? `${id}-error` : undefined}
        />
        
        {/* Status Icon */}
        {hasError && (
          <AlertCircle className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-red-500" />
        )}
        {showSuccess && (
          <CheckCircle2 className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-green-500" />
        )}
      </div>

      {/* Error Message */}
      {hasError && (
        <p
          id={`${id}-error`}
          className="text-xs text-red-500 flex items-center gap-1 animate-in fade-in slide-in-from-top-1"
          role="alert"
        >
          <AlertCircle className="size-3 shrink-0" />
          {error}
        </p>
      )}

      {/* Format Hint */}
      {!hasError && !showSuccess && isTouched && value && (
        <p className="text-[10px] text-muted-foreground">
          التنسيق المطلوب: 07XX XXX XXXX
        </p>
      )}
    </div>
  );
});

PhoneInput.displayName = 'PhoneInput';

export default PhoneInput;
