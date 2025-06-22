export const NotFoundPageText = {
  title: '404',
  message: 'Oops! The page you are looking for could not be found.',
  homeButton: '🏠 Go Home',
  backButton: '← Go Back',
};

export const NotFoundPageClassnames = {
  container: 'min-h-screen bg-gray-100 flex items-center justify-center px-4',
  content: 'max-w-md w-full text-center',
  title: 'text-9xl font-bold text-gray-300 mb-4',
  message: 'text-xl text-gray-600 mb-8',
  homeButton: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200 mr-4',
  backButton: 'bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200',
};

export const NotFoundPageConfig = {
  routes: {
    home: '/',
  },
};
