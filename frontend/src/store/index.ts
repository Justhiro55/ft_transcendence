export * from './Store.js';
export * from './StoreDebugger.js';
export * from './UserStore.js';
export * from './GameStore.js';

// Utility for enabling debug mode on all stores
export const enableDebugMode = (enabled: boolean = true): void => {
  if (import.meta.env.DEV) {
    // Save debug mode setting to local storage
    localStorage.setItem('debug-stores', enabled ? 'true' : 'false');
    console.log(`Store debug mode ${enabled ? 'enabled' : 'disabled'}`);

    // Refresh page to apply debug mode
    window.location.reload();
  }
};
