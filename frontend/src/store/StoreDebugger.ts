import { Store } from './Store.js';

export class StoreDebugger<T> {
  private readonly store: Store<T>;
  private readonly name: string;
  private history: { timestamp: number; state: T }[] = [];
  private enabled: boolean = false;
  private unsubscribe?: () => void;

  constructor(store: Store<T>, name: string) {
    this.store = store;
    this.name = name;
  }

  // Enable/disable debugging
  enable(enabled: boolean = true): void {
    this.enabled = false;
  }

  // Record state change
  private recordState(): void {
    // 로그 기록 비활성화
  }

  // Log state change
  private logStateChange(state: T): void {
    // 콘솔 로그 비활성화
  }

  // Get state history
  getHistory(): { timestamp: number; state: T }[] {
    return [];
  }

  // Clear history
  clearHistory(): void {
    this.history = [];
  }

  // Print debug info to console
  printDebugInfo(): void {
    // 콘솔 로그 비활성화
  }
}
