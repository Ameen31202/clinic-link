/**
 * Iraqi Phone Number Validation & Formatting
 * 
 * Valid Iraqi mobile formats:
 * - Local: 07XX XXX XXXX (11 digits starting with 07)
 * - International: +964 7XX XXX XXXX
 * 
 * Valid prefixes after 07: 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83
 */

// Iraqi mobile prefixes (after 07)
const VALID_PREFIXES = ['70', '71', '72', '73', '74', '75', '76', '77', '78', '79', '80', '81', '82', '83'];

export interface PhoneValidationResult {
  isValid: boolean;
  errorMessage: string;
  formatted: string;
  raw: string; // digits only
  international: string; // +964 format
}

/**
 * Strip all non-digit characters except leading +
 */
function stripPhone(value: string): string {
  return value.replace(/[^\d+]/g, '');
}

/**
 * Normalize any Iraqi phone format to 11-digit local format (07XXXXXXXXX)
 */
function normalizeToLocal(phone: string): string {
  const stripped = stripPhone(phone);
  
  // +964 7XX XXX XXXX → 07XXXXXXXXX
  if (stripped.startsWith('+964') || stripped.startsWith('00964')) {
    const withoutPrefix = stripped.startsWith('+964') 
      ? stripped.slice(4) 
      : stripped.slice(5);
    return '0' + withoutPrefix;
  }
  
  // 964 7XX... → 07XX...
  if (stripped.startsWith('964') && stripped.length >= 12) {
    return '0' + stripped.slice(3);
  }
  
  // Already local format
  return stripped;
}

/**
 * Format phone number as: 07XX XXX XXXX
 */
export function formatIraqiPhone(value: string): string {
  // Remove all non-digits
  let digits = value.replace(/[^\d+]/g, '');
  
  // Handle international prefix
  if (digits.startsWith('+964')) {
    digits = '0' + digits.slice(4);
  } else if (digits.startsWith('00964')) {
    digits = '0' + digits.slice(5);
  } else if (digits.startsWith('+')) {
    digits = digits.slice(1);
  }
  
  // Remove non-digits after normalization
  digits = digits.replace(/\D/g, '');
  
  // Limit to 11 digits
  digits = digits.slice(0, 11);
  
  // Apply formatting: 07XX XXX XXXX
  if (digits.length <= 4) {
    return digits;
  } else if (digits.length <= 7) {
    return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  } else {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
}

/**
 * Get raw digits from formatted phone
 */
export function getRawDigits(value: string): string {
  let digits = value.replace(/[^\d+]/g, '');
  if (digits.startsWith('+964')) {
    digits = '0' + digits.slice(4);
  } else if (digits.startsWith('00964')) {
    digits = '0' + digits.slice(5);
  }
  return digits.replace(/\D/g, '');
}

/**
 * Convert to international format: +9647XXXXXXXXX
 */
export function toInternational(value: string): string {
  const local = normalizeToLocal(value);
  const digits = local.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return '+964' + digits.slice(1);
  }
  return '+964' + digits;
}

/**
 * Validate Iraqi phone number with detailed Arabic error messages
 */
export function validateIraqiPhone(value: string): PhoneValidationResult {
  const raw = getRawDigits(value);
  const formatted = formatIraqiPhone(value);
  const international = raw.length === 11 ? toInternational(value) : '';
  
  // Empty
  if (!raw) {
    return {
      isValid: false,
      errorMessage: 'رقم الهاتف مطلوب',
      formatted: '',
      raw: '',
      international: '',
    };
  }
  
  // Must start with 07
  if (!raw.startsWith('07')) {
    return {
      isValid: false,
      errorMessage: 'يجب أن يبدأ الرقم بـ 07',
      formatted,
      raw,
      international: '',
    };
  }
  
  // Check length - too short
  if (raw.length < 11) {
    return {
      isValid: false,
      errorMessage: `الرقم ناقص — يجب أن يتكون من 11 رقم (حاليًا ${raw.length} أرقام)`,
      formatted,
      raw,
      international: '',
    };
  }
  
  // Check length - too long
  if (raw.length > 11) {
    return {
      isValid: false,
      errorMessage: 'الرقم طويل جدًا — يجب أن يتكون من 11 رقم فقط',
      formatted,
      raw,
      international: '',
    };
  }
  
  // Validate prefix (07XX where XX is valid)
  const prefix = raw.slice(2, 4);
  if (!VALID_PREFIXES.includes(prefix)) {
    return {
      isValid: false,
      errorMessage: `البادئة 07${prefix} غير صالحة — الأرقام العراقية تبدأ بـ 0770-0783`,
      formatted,
      raw,
      international: '',
    };
  }
  
  // Valid
  return {
    isValid: true,
    errorMessage: '',
    formatted,
    raw,
    international,
  };
}

/**
 * Quick check if phone looks potentially valid (for partial input)
 */
export function isPartiallyValid(value: string): boolean {
  const raw = getRawDigits(value);
  if (!raw) return true; // empty is ok while typing
  if (raw.length <= 2) return raw.startsWith('0') || raw === '07';
  return raw.startsWith('07');
}
