export class Alias {
  private readonly value: string;

  constructor(value: string) {
    if (!value || typeof value !== 'string') {
      throw new Error('Alias must be a non-empty string');
    }

    if (!this.isValid(value)) {
      throw new Error('Invalid alias format. Alias must be 3-20 characters and contain only letters, numbers, underscores and hyphens.');
    }

    this.value = value.trim();
  }

  public getValue(): string {
    return this.value;
  }

  private isValid(value: string): boolean {
    return /^[a-zA-Z0-9_-]{3,20}$/.test(value.trim());
  }

  public equals(alias: Alias): boolean {
    return this.value === alias.value;
  }
}
