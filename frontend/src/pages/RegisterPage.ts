import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { api } from '../utils/api.js';
import { UserStore } from '../store/UserStore.js';

export class RegisterPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private api: typeof api;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900';

    this.header = new Header();
    this.footer = new Footer();
    this.api = api;
  }

  render(): HTMLElement {
    // Force token validation before rendering
    UserStore.debug();

    // Redirect to home if already authenticated
    if (UserStore.isAuthenticated()) {
      window.location.href = '/';
      return this.element;
    }

    this.element.innerHTML = '';

    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'flex-grow flex items-center justify-center px-4 py-12';

    const container = document.createElement('div');
    container.className = 'bg-white/10 backdrop-blur-lg p-8 rounded-xl shadow-2xl border border-white/20 w-full max-w-md';

    const title = document.createElement('h1');
    title.className = 'text-3xl font-bold text-white text-center mb-8';
    title.textContent = '🏓 Join the Championship';

    const form = document.createElement('form');
    form.className = 'space-y-6';

    const errorDiv = document.createElement('div');
    errorDiv.className = 'bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-4 hidden';
    errorDiv.id = 'error-message';
    form.appendChild(errorDiv);

    const emailGroup = document.createElement('div');
    const emailLabel = document.createElement('label');
    emailLabel.className = 'block text-sm font-medium text-gray-200 mb-2';
    emailLabel.textContent = 'Email Address';

    const emailInput = document.createElement('input');
    emailInput.type = 'email';
    emailInput.name = 'email';
    emailInput.required = true;
    emailInput.placeholder = 'Enter your email';
    emailInput.className = 'w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition duration-200';

    emailGroup.appendChild(emailLabel);
    emailGroup.appendChild(emailInput);

    const passwordGroup = document.createElement('div');
    const passwordLabel = document.createElement('label');
    passwordLabel.className = 'block text-sm font-medium text-gray-200 mb-2';
    passwordLabel.textContent = 'Password';

    const passwordInput = document.createElement('input');
    passwordInput.type = 'password';
    passwordInput.name = 'password';
    passwordInput.required = true;
    passwordInput.placeholder = 'Create a secure password';
    passwordInput.className = 'w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition duration-200';

    passwordGroup.appendChild(passwordLabel);
    passwordGroup.appendChild(passwordInput);

    const confirmPasswordGroup = document.createElement('div');
    const confirmPasswordLabel = document.createElement('label');
    confirmPasswordLabel.className = 'block text-sm font-medium text-gray-200 mb-2';
    confirmPasswordLabel.textContent = 'Confirm Password';

    const confirmPasswordInput = document.createElement('input');
    confirmPasswordInput.type = 'password';
    confirmPasswordInput.name = 'confirmPassword';
    confirmPasswordInput.required = true;
    confirmPasswordInput.placeholder = 'Confirm your password';
    confirmPasswordInput.className = 'w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition duration-200';

    confirmPasswordGroup.appendChild(confirmPasswordLabel);
    confirmPasswordGroup.appendChild(confirmPasswordInput);

    const termsGroup = document.createElement('div');
    termsGroup.className = 'flex items-center';

    const termsCheckbox = document.createElement('input');
    termsCheckbox.type = 'checkbox';
    termsCheckbox.name = 'terms';
    termsCheckbox.required = true;
    termsCheckbox.className = 'h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded';

    const termsLabel = document.createElement('label');
    termsLabel.className = 'ml-2 block text-sm text-gray-200';
    termsLabel.textContent = 'I agree to the Terms of Service and Privacy Policy';

    termsGroup.appendChild(termsCheckbox);
    termsGroup.appendChild(termsLabel);

    const submitButton = document.createElement('button');
    submitButton.type = 'submit';
    submitButton.className = 'w-full bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 text-white font-bold py-3 px-4 rounded-lg transition duration-200 transform hover:scale-105 shadow-lg';
    submitButton.textContent = '🚀 Create Account';

    const loadingSpinner = document.createElement('div');
    loadingSpinner.id = 'loadingSpinner';
    loadingSpinner.className = 'hidden flex items-center justify-center py-3';
    loadingSpinner.innerHTML = `
      <div class="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
      <span class="text-white">Creating account...</span>
    `;

    form.appendChild(emailGroup);
    form.appendChild(passwordGroup);
    form.appendChild(confirmPasswordGroup);
    form.appendChild(termsGroup);
    form.appendChild(submitButton);
    form.appendChild(loadingSpinner);

    const linkContainer = document.createElement('div');
    linkContainer.className = 'text-center mt-6';

    const linkText = document.createElement('span');
    linkText.className = 'text-gray-300';
    linkText.textContent = 'Already have an account? ';

    const loginLink = document.createElement('a');
    loginLink.href = '/auth/login';
    loginLink.className = 'text-green-400 hover:text-green-300 font-medium transition duration-200';
    loginLink.textContent = 'Sign in here';

    linkContainer.appendChild(linkText);
    linkContainer.appendChild(loginLink);

    container.appendChild(title);
    container.appendChild(form);
    container.appendChild(linkContainer);
    main.appendChild(container);

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    form.addEventListener('submit', this.handleSubmit.bind(this));

    return this.element;
  }

  private async handleSubmit(event: Event): Promise<void> {
    event.preventDefault();

    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirmPassword') as string;
    const termsAccepted = formData.get('terms') === 'on';

    // Validate inputs
    if (!email || !password || !confirmPassword) {
      this.showError('❌ All fields are required');
      return;
    }

    if (!termsAccepted) {
      this.showError('❌ You must agree to the Terms of Service');
      return;
    }

    if (password !== confirmPassword) {
      this.showError('❌ Passwords do not match');
      return;
    }

    if (password.length < 6) {
      this.showError('❌ Password must be at least 6 characters long');
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const loadingSpinner = document.getElementById('loadingSpinner') as HTMLElement;

    submitButton.style.display = 'none';
    loadingSpinner.classList.remove('hidden');

    try {
      // Call the API and ignore the response - we only care if it succeeds or throws
      await this.api.register(email, password);

      const successMessage = document.createElement('div');
      successMessage.className = 'bg-green-500/20 border border-green-500/50 text-green-200 px-4 py-3 rounded-lg mb-4';
      successMessage.textContent = '✅ Registration successful! Redirecting...';
      form.insertBefore(successMessage, form.firstChild);

      // Verify the token was stored correctly
      if (import.meta.env.DEV) {
        console.log('Registration successful, checking token:', !!UserStore.getToken());
      }

      setTimeout(() => {
        window.location.href = '/';
      }, 1500);
    } catch (error) {
      console.error('Registration error:', error);

      // Display the specific error message from the API
      if (error instanceof Error) {
        this.showError(`❌ ${error.message}`);
      } else {
        this.showError('❌ Registration failed. Please check your information and try again.');
      }
    } finally {
      submitButton.style.display = 'block';
      loadingSpinner.classList.add('hidden');
    }
  }

  private showError(message: string): void {
    const errorDiv = document.getElementById('error-message');
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.classList.remove('hidden');

      // Auto-hide non-critical errors after 5 seconds
      if (!message.includes('required') && !message.includes('agree')) {
    setTimeout(() => {
        errorDiv.classList.add('hidden');
    }, 5000);
      }
    }
  }

  destroy(): void {
    this.header.destroy();
  }
}
