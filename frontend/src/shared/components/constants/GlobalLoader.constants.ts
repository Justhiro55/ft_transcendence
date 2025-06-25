export const GlobalLoaderText = {
  defaultMessage: 'Loading...'
} as const;

export const GlobalLoaderClassnames = {
  overlay: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] hidden',
  content: 'bg-white rounded-lg p-8 max-w-sm mx-4 text-center shadow-xl',
  spinner: 'inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent mb-4',
  message: 'text-gray-700 font-medium'
} as const;

export const GlobalLoaderConfig = {
  zIndex: 9999
} as const;
