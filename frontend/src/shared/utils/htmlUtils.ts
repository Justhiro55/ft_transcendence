export class HtmlUtils {
  static escapeHtml(text: string): string {
    if (typeof text !== 'string') {
      return '';
    }

    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  static escapeHtmlChars(text: string): string {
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

  static decodeHtmlEntities(text: string): string {
    if (typeof text !== 'string') {
      return '';
    }

    const entityMap: { [key: string]: string } = {
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&#x27;': "'",
      '&#39;': "'",
      '&#x2F;': '/',
      '&#x3D;': '=',
      '&#x60;': '`'
    };

    return text.replace(/&[#\w]+;/g, (entity) => {
      return entityMap[entity] || entity;
    });
  }

  static normalizeContentForComparison(content: string): string {
    if (typeof content !== 'string') {
      return '';
    }

    let normalized = this.decodeHtmlEntities(content);
    
    normalized = normalized.replace(/\s+/g, ' ').trim();
    
    return normalized;
  }

  static safeDisplay(text: string): string {
    return this.escapeHtmlChars(text);
  }

  static createSafeTextNode(text: string): Text {
    const decodedText = this.decodeHtmlEntities(text);
    return document.createTextNode(decodedText);
  }

  static containsXSSPatterns(text: string): boolean {
    const xssPatterns = [
      /<script[^>]*>/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /<iframe[^>]*>/i,
      /<object[^>]*>/i,
      /<embed[^>]*>/i,
      /<img[^>]*onerror/i,
      /<svg[^>]*onload/i
    ];
    
    return xssPatterns.some(pattern => pattern.test(text));
  }

  static validateUrl(url: string): string | null {
    if (typeof url !== 'string') {
      return null;
    }

    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        return null;
      }
      return parsedUrl.toString();
    } catch {
      return null;
    }
  }
}