/**
 * Generic store class for managing state
 * Supports local storage persistence
 */
export class Store<T> {
  private state: T;
  private listeners: Array<(state: T) => void> = [];
  private readonly storageKey?: string;

  /**
   * Create a new store
   * @param initialState - Initial state object
   * @param storageKey - Optional key for local storage persistence
   */
  constructor(initialState: T, storageKey?: string) {
    this.storageKey = storageKey;

    // Try to load state from local storage if storageKey is provided
    if (storageKey) {
      const savedState = this.loadFromStorage();
      this.state = savedState || initialState;
    } else {
      this.state = initialState;
    }
  }

  /**
   * Get current state
   */
  getState(): T {
    return this.state;
  }

  /**
   * Update state
   * @param stateOrUpdater - New state or updater function
   */
  setState(stateOrUpdater: Partial<T> | ((state: T) => Partial<T>)): void {
    // Handle updater function
    const partialState = typeof stateOrUpdater === 'function'
      ? stateOrUpdater(this.state)
      : stateOrUpdater;

    // Merge with current state
    this.state = { ...this.state, ...partialState };

    // Persist to storage if needed
    this.saveToStorage();

    // Notify listeners
    this.notifyListeners();
  }

  /**
   * Reset state to provided value
   * @param state - New state
   */
  reset(state: T): void {
    this.state = state;
    this.saveToStorage();
    this.notifyListeners();
  }

  /**
   * Subscribe to state changes
   * @param listener - Callback function
   * @returns Unsubscribe function
   */
  subscribe(listener: (state: T) => void): () => void {
    this.listeners.push(listener);

    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Notify all listeners of state change
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.state);
      } catch (error) {
        console.error('Error in store listener:', error);
      }
    });
  }

  /**
   * Save state to local storage
   */
  private saveToStorage(): void {
    if (this.storageKey) {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.state));
      } catch (error) {
        console.error('Failed to save state to local storage:', error);
      }
    }
  }

  /**
   * Load state from local storage
   */
  private loadFromStorage(): T | null {
    if (!this.storageKey) return null;

    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved) {
        return JSON.parse(saved) as T;
      }
    } catch (error) {
      console.error('Failed to load state from local storage:', error);
    }

    return null;
  }
}
