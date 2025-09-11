export const HeaderText = {
  logo: 'Pong Championship',
  home: 'Home',
  practice: 'Practice',
  tournaments: 'Tournaments',
  chat: 'Chat',
  profile: 'My Profile',
  logout: 'Logout',
  login: 'Login',
  register: 'Register',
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
  userInfo: 'text-sm text-gray-300',
  userInfoWrapper: 'flex items-center gap-1',
  userInfoContainer: 'flex items-center gap-1 bg-gray-700 rounded px-3 py-1',
  userInfoIcon: 'w-5 h-5',
  userInfoText: 'text-sm text-gray-300',
};

export const HeaderRoutes = {
  home: '/',
  practice: '/game',
  tournaments: '/tournaments',
  chat: '/chat',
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
