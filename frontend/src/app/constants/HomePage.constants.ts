export const HomePageText = {
  hero: {
    title: 'Pong Championship',
    subtitle: 'The ultimate online Pong experience awaits you',
    description: 'Challenge players from around the world, climb the leaderboards, and become the Pong champion. Experience the classic game with modern features and real-time multiplayer action.',
    registerButton: 'Start Playing Now',
    loginButton: 'Already have an account?',
  },
  features: {
    title: 'Game Features',
    tournament: {
      icon: 'trophy',
      title: 'Tournaments',
      description: 'Compete in tournaments and climb the global leaderboards',
    },
    practice: {
      icon: 'gamepad',
      title: 'Practice Mode',
      description: 'Perfect your skills in practice sessions and training modes',
    },
  },
  authenticated: {
    welcomeTitle: (userDisplayName: string) => `Welcome back, ${userDisplayName}!`,
    welcomeSubtitle: 'Ready to dominate the Pong arena?',
    actions: {
      practice: {
        title: 'Practice',
        description: 'Hone your skills in practice mode',
        icon: 'gamepad',
      },
      tournaments: {
        title: 'Tournaments',
        description: 'Join competitive tournaments',
        icon: 'trophy',
      },
    },
  },
} as const;

export const HomePageClassnames = {
  pageContainer: 'flex flex-col min-h-screen',
  mainContainer: 'flex-1 min-h-0',
  backgroundGradient: 'bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 min-h-screen',
  hero: {
    section: 'text-white text-center py-20 px-4',
    container: 'container mx-auto max-w-4xl',
    icon: 'text-8xl mb-8 animate-bounce',
    title: 'text-6xl font-bold mb-6 leading-tight py-8 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent inline-block',
    subtitle: 'text-2xl mb-8 text-gray-300',
    description: 'text-lg mb-12 text-gray-400 max-w-2xl mx-auto leading-relaxed',
    ctaContainer: 'flex flex-col sm:flex-row gap-4 justify-center items-center',
    registerButton: 'block w-full text-center bg-white/10 hover:bg-white/20 text-white font-medium py-3 px-6 rounded-lg border border-white/10 transition duration-200',
    loginButton: 'block w-full text-center bg-white/10 hover:bg-white/20 text-white font-medium py-3 px-6 rounded-lg border border-white/10 transition duration-200',
  },
  features: {
    section: 'py-20 px-4',
    container: 'container mx-auto max-w-6xl',
    title: 'text-4xl font-bold text-center text-white mb-16',
    grid: 'grid grid-cols-1 md:grid-cols-2 gap-8',
  },
  authenticated: {
    welcomeSection: 'text-white py-16 px-4',
    welcomeContainer: 'container mx-auto max-w-6xl',
    welcomeTitle: 'text-5xl font-bold mb-4 text-center text-white',
    welcomeSubtitle: 'text-xl text-center text-gray-300 mb-12',
    actionsGrid: 'grid grid-cols-1 md:grid-cols-2 gap-8 mb-16 max-w-7xl mx-auto',
    actionsSection: '',
  },
  featureCard: 'w-full p-8 flex flex-col items-center text-center bg-white/10 hover:bg-white/20 text-white border border-white/10 rounded-2xl shadow-lg hover:scale-105 transition-transform duration-300',
  actionCard: 'bg-[#232946] bg-opacity-90 rounded-2xl p-8 text-white border border-white/10 shadow-lg transition-all duration-300 hover:bg-white/20 hover:scale-105 cursor-pointer block',
};

export const HomePageConfig = {
  routes: {
    register: '/auth/register',
    login: '/auth/login',
    game: '/game',
    tournaments: '/tournaments',
  },
  defaultUserName: 'Player',
};
