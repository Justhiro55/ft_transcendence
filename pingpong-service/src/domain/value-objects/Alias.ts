export class Alias {
  private readonly value: string;

  constructor(value: string) {
    if (!value || typeof value !== 'string') {
      throw new Error('Alias must be a non-empty string');
    }

    // バリデーション解除

    this.value = value.trim();
  }

  public getValue(): string {
    return this.value;
  }

  // バリデーション解除
  private isValid(value: string): boolean {
    return true;
  }

  public equals(alias: Alias): boolean {
    return this.value === alias.value;
  }
}
