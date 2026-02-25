/**
 * Comprehensive email validation utility
 */

// RFC 5322 compliant email regex (simplified but robust)
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

// Common email providers for additional validation
const COMMON_EMAIL_PROVIDERS = [
  'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com',
  'icloud.com', 'protonmail.com', 'yandex.com', 'mail.com', 'zoho.com'
];

// Disposable email domains (common ones)
const DISPOSABLE_EMAIL_DOMAINS = [
  '10minutemail.com', 'tempmail.org', 'guerrillamail.com', 'mailinator.com',
  'temp-mail.org', 'throwaway.email', 'getnada.com', 'maildrop.cc'
];

/**
 * Validates email format using RFC 5322 compliant regex
 * @param {string} email - Email to validate
 * @returns {boolean} - True if email format is valid
 */
export const isValidEmailFormat = (email) => {
  if (!email || typeof email !== 'string') return false;
  
  // Trim whitespace
  const trimmedEmail = email.trim();
  
  // Check basic format
  if (!EMAIL_REGEX.test(trimmedEmail)) return false;
  
  // Check length constraints
  if (trimmedEmail.length > 254) return false; // RFC 5321 limit
  
  // Split email into local and domain parts
  const [localPart, domain] = trimmedEmail.split('@');
  
  // Check local part constraints
  if (localPart.length > 64) return false; // RFC 5321 limit
  if (localPart.startsWith('.') || localPart.endsWith('.')) return false;
  if (localPart.includes('..')) return false; // No consecutive dots
  
  // Check domain constraints
  if (domain.length > 253) return false; // RFC 5321 limit
  if (domain.startsWith('.') || domain.endsWith('.')) return false;
  if (domain.includes('..')) return false; // No consecutive dots
  
  return true;
};

/**
 * Validates email domain against common providers
 * @param {string} email - Email to validate
 * @returns {object} - Validation result with details
 */
export const validateEmailDomain = (email) => {
  if (!isValidEmailFormat(email)) {
    return {
      isValid: false,
      reason: 'Invalid email format'
    };
  }
  
  const domain = email.split('@')[1].toLowerCase();
  
  // Check for disposable email domains
  if (DISPOSABLE_EMAIL_DOMAINS.includes(domain)) {
    return {
      isValid: false,
      reason: 'Disposable email addresses are not allowed'
    };
  }
  
  // Check for common providers (optional warning)
  const isCommonProvider = COMMON_EMAIL_PROVIDERS.includes(domain);
  
  return {
    isValid: true,
    isCommonProvider,
    domain,
    reason: isCommonProvider ? 'Valid email from common provider' : 'Valid email'
  };
};

/**
 * Comprehensive email validation with detailed feedback
 * @param {string} email - Email to validate
 * @returns {object} - Detailed validation result
 */
export const validateEmail = (email) => {
  // Basic checks
  if (!email) {
    return {
      isValid: false,
      error: 'Email is required',
      suggestion: 'Please enter your email address'
    };
  }
  
  if (typeof email !== 'string') {
    return {
      isValid: false,
      error: 'Invalid email format',
      suggestion: 'Please enter a valid email address'
    };
  }
  
  const trimmedEmail = email.trim();
  
  if (trimmedEmail.length === 0) {
    return {
      isValid: false,
      error: 'Email is required',
      suggestion: 'Please enter your email address'
    };
  }
  
  // Format validation
  if (!isValidEmailFormat(trimmedEmail)) {
    return {
      isValid: false,
      error: 'Invalid email format',
      suggestion: 'Please enter a valid email address (e.g., user@example.com)'
    };
  }
  
  // Domain validation
  const domainResult = validateEmailDomain(trimmedEmail);
  
  if (!domainResult.isValid) {
    return {
      isValid: false,
      error: domainResult.reason,
      suggestion: 'Please use a permanent email address'
    };
  }
  
  // Success
  return {
    isValid: true,
    email: trimmedEmail,
    domain: domainResult.domain,
    isCommonProvider: domainResult.isCommonProvider,
    message: 'Valid email address'
  };
};

/**
 * Real-time email validation for form inputs
 * @param {string} email - Email to validate
 * @returns {object} - Real-time validation result
 */
export const validateEmailRealtime = (email) => {
  if (!email) {
    return {
      isValid: false,
      showError: false,
      message: ''
    };
  }
  
  const trimmedEmail = email.trim();
  
  // Show error only if user has typed something and it's invalid
  if (trimmedEmail.length > 0) {
    const validation = validateEmail(trimmedEmail);
    
    return {
      isValid: validation.isValid,
      showError: !validation.isValid,
      message: validation.isValid ? 'Valid email' : validation.error,
      suggestion: validation.suggestion
    };
  }
  
  return {
    isValid: false,
    showError: false,
    message: ''
  };
};

/**
 * Sanitize email input
 * @param {string} email - Email to sanitize
 * @returns {string} - Sanitized email
 */
export const sanitizeEmail = (email) => {
  if (!email || typeof email !== 'string') return '';
  
  return email.trim().toLowerCase();
};

export default {
  isValidEmailFormat,
  validateEmailDomain,
  validateEmail,
  validateEmailRealtime,
  sanitizeEmail
};

