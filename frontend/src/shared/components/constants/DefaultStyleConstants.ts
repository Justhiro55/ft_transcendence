export const ErrorMessageClassnames = {
  default: 'hidden bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-4'
} as const;

export const CardClassnames = {
  default: 'bg-white rounded-lg shadow-md p-6 border border-gray-200'
} as const;

export const ActionCardClassnames = {
  default: 'bg-[#232946] bg-opacity-90 rounded-xl p-6 text-white border border-white/10 shadow-none transition duration-200 transform hover:bg-white/20 hover:text-white hover:scale-105 block text-center',
  icon: 'text-4xl mb-4',
  title: 'text-white font-bold text-xl mb-2',
  description: 'text-indigo-100'
} as const;

export const SpinnerClassnames = {
  default: 'animate-spin rounded-full h-5 w-5 border-b-2 border-white'
} as const;



export const NavigationProgressClassnames = {
  container: 'fixed top-0 left-0 w-full h-1 z-[9999] hidden',
  progressBar: 'progress-bar h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300 ease-out'
} as const;
