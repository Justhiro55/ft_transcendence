export const LoginPageText = {
  title: '🏓 Welcome Back!',
  emailLabel: 'Email Address',
  emailPlaceholder: 'Enter your email',
  passwordLabel: 'Password',
  passwordPlaceholder: 'Enter your password',
  signInButton: '🚀 Sign In',
  signingInStatus: 'Signing in...',
  newToText: "Don't have an account? ",
  createAccountLink: 'Create one now',
  successMessage: 'Login successful! Redirecting...',
  allFieldsRequiredError: 'Please fill in all fields.',
  loginFailedError: 'Login failed. Please check your credentials.',
  networkError: 'A network error occurred. Please try again later.',
};

export const LoginPageClassnames = {
  pageContainer: 'flex flex-col min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900',
  mainSection: 'grow flex items-center justify-center px-4 py-12',
  loginContainer: 'bg-[#232946] bg-opacity-90 p-8 rounded-xl shadow-2xl border border-white/20 w-full max-w-md mx-auto',
  formContent: 'space-y-6',
  title: 'text-3xl font-bold text-white text-center mb-8',
  form: 'space-y-6',
  emailLabel: 'block text-sm font-medium text-gray-200 mb-2',
  emailInput: 'w-full px-4 py-3 bg-[#232b36] border border-[#3a4250] rounded-lg text-gray-100 placeholder-gray-500 focus:outline-none focus:border-[#3a4250] focus:ring-0 transition duration-200',
  passwordLabel: 'block text-sm font-medium text-gray-200 mb-2',
  passwordInput: 'w-full px-4 py-3 bg-[#232b36] border border-[#3a4250] rounded-lg text-gray-100 placeholder-gray-500 focus:outline-none focus:border-[#3a4250] focus:ring-0 transition duration-200',
  submitButton: 'block w-full text-center bg-white/10 hover:bg-white/20 text-white font-medium py-3 px-6 rounded-lg border border-white/10 transition duration-200',
  loadingSpinner: 'hidden flex items-center justify-center py-3',
  loadingText: 'text-white ml-2',
  linkSection: 'text-center mt-6',
  linkText: 'text-gray-300',
  registerLink: 'text-green-400 hover:text-green-300 font-medium transition duration-200',
};

export const LoginPageConfig = {
  redirectDelay: 1200,
  loadingSpinnerId: 'loadingSpinner',
  formInputs: {
    email: 'email',
    password: 'password',
  },
};
