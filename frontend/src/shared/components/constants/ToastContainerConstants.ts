export const ToastContainerClassnames = {
  container: 'fixed top-4 right-4 z-[9998] space-y-2 max-w-sm',
  toast: {
    base: 'flex items-center p-4 rounded-lg shadow-lg text-white font-medium transform transition-all duration-300 ease-in-out translate-x-full opacity-0',
    success: 'bg-green-600',
    error: 'bg-red-400',
    warning: 'bg-yellow-600',
    info: 'bg-blue-600',
    visible: 'translate-x-0 opacity-100',
    hidden: 'translate-x-full opacity-0'
  },
  icon: 'mr-3 text-lg',
  message: 'flex-1',
  closeButton: 'ml-3 text-white hover:text-gray-200 transition-colors'
} as const;

export const ToastContainerText = {
  icons: {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  },
  closeButton: '✕'
} as const;

export const ToastContainerConfig = {
  autoHideDuration: 3000,
  zIndex: 9998,
  animationDelay: 10,
  removeDelay: 300
} as const;
