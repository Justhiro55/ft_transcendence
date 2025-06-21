export * from './Store.js';
export * from './LoadingStore.js';
export * from './NotificationStore.js';
export * from './ErrorStore.js';

export const enableDebugMode = (enabled: boolean = true): void => {
  if (import.meta.env.DEV) {
    localStorage.setItem('debug-stores', enabled ? 'true' : 'false');
    window.location.reload();
  }
};
