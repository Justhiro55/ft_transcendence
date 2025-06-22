export interface ValidationResult {
  isValid: boolean;
  message?: string;
}

export class FormValidator {
  static validateEmail(email: string): ValidationResult {
    if (!email) {
      return { isValid: false, message: 'Email is required' };
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { isValid: false, message: 'Please enter a valid email address' };
    }
    return { isValid: true };
  }

  static validatePassword(password: string, minLength: number = 8): ValidationResult {
    if (!password) {
      return { isValid: false, message: 'Password is required' };
    }
    if (password.length < minLength) {
      return { isValid: false, message: `Password must be at least ${minLength} characters long` };
    }
    return { isValid: true };
  }

  static validatePasswordMatch(password: string, confirmPassword: string): ValidationResult {
    if (password !== confirmPassword) {
      return { isValid: false, message: 'Passwords do not match' };
    }
    return { isValid: true };
  }

  static validateRequired(value: string, fieldName: string): ValidationResult {
    if (!value || value.trim() === '') {
      return { isValid: false, message: `${fieldName} is required` };
    }
    return { isValid: true };
  }

  static validateTermsAcceptance(accepted: boolean): ValidationResult {
    if (!accepted) {
      return { isValid: false, message: 'You must accept the terms and conditions' };
    }
    return { isValid: true };
  }
}
