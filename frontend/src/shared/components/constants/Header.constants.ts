export const HeaderText = {
  logo: 'Pong Championship',
  home: 'Home',
  practice: 'Practice',
  tournaments: 'Tournaments',
  profile: 'My Profile',
  logout: 'Logout',
  login: 'Login',
  register: 'Register',
  userGreeting: '👋 ',
  defaultUser: 'User',
};

export const HeaderClassnames = {
  header: 'bg-gray-800 text-white py-4 shadow-lg',
  container: 'container mx-auto px-4 flex justify-between items-center',
  logo: 'text-2xl font-bold text-blue-400 hover:text-blue-300 transition duration-200',
  nav: 'flex gap-6 items-center',
  navLink: 'hover:text-blue-300 transition duration-200 font-medium',
  loginButton: 'bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded transition duration-200',
  registerButton: 'bg-green-600 hover:bg-green-700 px-4 py-2 rounded transition duration-200',
  logoutButton: 'bg-red-600 hover:bg-red-700 px-3 py-1 rounded transition duration-200',
  userInfo: 'text-sm text-gray-300 ml-4 bg-gray-700 px-3 py-1 rounded',
};

export const HeaderRoutes = {
  home: '/',
  practice: '/game',
  tournaments: '/tournaments',
  profile: '/profile',
  login: '/auth/login',
  register: '/auth/register',
};

export const HeaderAriaLabels = {
  pongLogo: 'Pong Logo',
};

export const HeaderFlexClassnames = {
  logoGroup: 'flex items-center',
};

export const HeaderIconClassnames = {
  headerIcon: 'w-8 h-8 mr-2',
};
