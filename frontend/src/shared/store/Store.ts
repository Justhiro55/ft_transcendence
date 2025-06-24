/**
 * Generic store class for managing state
 * Supports local storage persistence
 */
type Listener<T> = (state: T) => void;

export class Store<T> {
  protected state: T;
  private listeners: Set<Listener<T>> = new Set();
  private readonly storageKey?: string;

  /**
   * Create a new store
   * @param initialState - Initial state object
   * @param storageKey - Optional key for local storage persistence
   */
  constructor(initialState: T, storageKey?: string) {
    this.storageKey = storageKey;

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
    const partialState = typeof stateOrUpdater === 'function'
      ? stateOrUpdater(this.state)
      : stateOrUpdater;

    this.state = { ...this.state, ...partialState };
    this.saveToStorage();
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
  subscribe(listener: Listener<T>): () => void {
    this.listeners.add(listener);
    // Provide an unsubscribe function
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Notify all listeners of state change
   */
  private notifyListeners(): void {
    for (const listener of this.listeners) {
      try {
        listener(this.state);
      } catch (error) {
        console.error('Error in store listener:', error);
      }
    }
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
