export const ModalClassnames = {
  overlay: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50',
  content: 'bg-white rounded-lg p-6 max-w-md w-full mx-4',
  header: 'flex justify-between items-center mb-4',
  title: 'text-lg font-semibold',
  closeButton: 'text-gray-500 hover:text-gray-700 text-xl cursor-pointer',
  body: 'text-gray-700'
} as const;

export const ModalText = {
  closeButton: '×'
} as const;

export const ModalConfig = {
  zIndex: 50
} as const;
