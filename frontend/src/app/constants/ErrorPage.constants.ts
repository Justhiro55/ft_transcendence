export const ErrorPageText = {
  title: 'Error',
  defaultMessage: 'Something went wrong',
  reloadButton: 'Reload Page',
  homeButton: 'Go Home',
  backButton: 'Go Back',
};

export const ErrorPageClassnames = {
  container: 'min-h-screen bg-red-100 flex items-center justify-center px-4',
  content: 'max-w-md w-full text-center',
  title: 'text-6xl font-bold text-red-500 mb-4',
  message: 'text-xl text-red-700 mb-8',
  reloadButton: 'bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-lg transition-colors',
  homeButton: 'ml-4 bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors',
  backButton: 'ml-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors',
};

export const ErrorPageConfig = {
  routerActions: {
    home: '/',
  },
};
