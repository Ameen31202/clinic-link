import { useState, useCallback } from 'react';
import {
  formatIraqiPhone,
  validateIraqiPhone,
  getRawDigits,
  toInternational,
  PhoneValidationResult,
} from '@/lib/phoneValidation';

interface UsePhoneInputOptions {
  initialValue?: string;
  validateOnChange?: boolean;
}

interface UsePhoneInputReturn {
  value: string;
  displayValue: string;
  rawDigits: string;
  international: string;
  error: string;
  isValid: boolean;
  isTouched: boolean;
  handleChange: (newValue: string) => void;
  handleBlur: () => void;
  validate: () => PhoneValidationResult;
  reset: () => void;
  setPhone: (phone: string) => void;
}

export function usePhoneInput(options: UsePhoneInputOptions = {}): UsePhoneInputReturn {
  const { initialValue = '', validateOnChange = false } = options;
  
  const [value, setValue] = useState(initialValue);
  const [displayValue, setDisplayValue] = useState(() => initialValue ? formatIraqiPhone(initialValue) : '');
  const [error, setError] = useState('');
  const [isValid, setIsValid] = useState(false);
  const [isTouched, setIsTouched] = useState(false);

  const handleChange = useCallback((newValue: string) => {
    // Format as user types
    const formatted = formatIraqiPhone(newValue);
    setDisplayValue(formatted);
    setValue(getRawDigits(newValue));
    
    if (validateOnChange && isTouched) {
      const result = validateIraqiPhone(newValue);
      setError(result.isValid ? '' : result.errorMessage);
      setIsValid(result.isValid);
    } else if (isTouched) {
      // Clear error if user is typing and phone becomes valid
      const result = validateIraqiPhone(newValue);
      if (result.isValid) {
        setError('');
        setIsValid(true);
      }
    }
  }, [validateOnChange, isTouched]);

  const handleBlur = useCallback(() => {
    setIsTouched(true);
    if (displayValue) {
      const result = validateIraqiPhone(displayValue);
      setError(result.isValid ? '' : result.errorMessage);
      setIsValid(result.isValid);
    }
  }, [displayValue]);

  const validate = useCallback((): PhoneValidationResult => {
    setIsTouched(true);
    const result = validateIraqiPhone(displayValue);
    setError(result.isValid ? '' : result.errorMessage);
    setIsValid(result.isValid);
    return result;
  }, [displayValue]);

  const reset = useCallback(() => {
    setValue('');
    setDisplayValue('');
    setError('');
    setIsValid(false);
    setIsTouched(false);
  }, []);

  const setPhone = useCallback((phone: string) => {
    const formatted = formatIraqiPhone(phone);
    setDisplayValue(formatted);
    setValue(getRawDigits(phone));
    const result = validateIraqiPhone(phone);
    setIsValid(result.isValid);
    setError('');
  }, []);

  return {
    value,
    displayValue,
    rawDigits: getRawDigits(displayValue),
    international: isValid ? toInternational(displayValue) : '',
    error,
    isValid,
    isTouched,
    handleChange,
    handleBlur,
    validate,
    reset,
    setPhone,
  };
}
