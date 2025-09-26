export class MessageSanitizer {
  static escapeHtml(text: string): string {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
      '/': '&#x2F;',
      '`': '&#x60;',
      '=': '&#x3D;'
    };

    return text.replace(/[&<>"'`=\/]/g, (s) => map[s]);
  }

  static sanitizeContent(content: string): string {
    if (typeof content !== 'string') {
      return '';
    }

    let sanitized = this.escapeHtml(content);

    const MAX_MESSAGE_LENGTH = 1000;
    if (sanitized.length > MAX_MESSAGE_LENGTH) {
      sanitized = sanitized.substring(0, MAX_MESSAGE_LENGTH) + '...';
    }

    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

    return sanitized.trim();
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

}