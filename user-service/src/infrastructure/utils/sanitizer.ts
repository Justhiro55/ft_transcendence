export class HtmlSanitizer {
  static escapeHtml(text: string): string {
    if (typeof text !== 'string') {
      return '';
    }

    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  static sanitizeDisplayName(displayName: string): string {
    if (typeof displayName !== 'string') {
      return '';
    }

    let sanitized = displayName.replace(/<[^>]*>/g, '');
    
    sanitized = this.escapeHtml(sanitized);
    
    sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, '');
    
    const MAX_DISPLAY_NAME_LENGTH = 50;
    if (sanitized.length > MAX_DISPLAY_NAME_LENGTH) {
      sanitized = sanitized.substring(0, MAX_DISPLAY_NAME_LENGTH);
    }
    
    return sanitized.trim();
  }

  static sanitizeUserInput(input: string): string {
    if (typeof input !== 'string') {
      return '';
    }

    let sanitized = input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
    
    sanitized = this.escapeHtml(sanitized);
    
    sanitized = sanitized.trim();
    
    return sanitized;
  }
}