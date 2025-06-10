import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { UserStore } from '../store/UserStore.js';
import { api } from '../utils/api.js';

export class LoginPage {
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

    const loginContainer = document.createElement('div');
    loginContainer.className = 'bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 w-full max-w-md border border-white/20';

    const titleContainer = document.createElement('div');
    titleContainer.className = 'text-center mb-8';

    const gameIcon = document.createElement('div');
    gameIcon.className = 'text-6xl mb-4';
    gameIcon.textContent = '🏓';

    const title = document.createElement('h1');
    title.className = 'text-3xl font-bold text-white mb-2';
    title.textContent = 'Welcome Back';

    const subtitle = document.createElement('p');
    subtitle.className = 'text-gray-300';
    subtitle.textContent = 'Sign in to continue your Pong journey';

    titleContainer.appendChild(gameIcon);
    titleContainer.appendChild(title);
    titleContainer.appendChild(subtitle);

    const form = document.createElement('form');
    form.className = 'space-y-6';

    const emailGroup = document.createElement('div');
    const emailLabel = document.createElement('label');
    emailLabel.className = 'block text-sm font-medium text-gray-200 mb-2';
    emailLabel.textContent = 'Email Address';

    const emailInput = document.createElement('input');
    emailInput.type = 'email';
    emailInput.name = 'email';
    emailInput.required = true;
    emailInput.placeholder = 'Enter your email';
    emailInput.className = 'w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200';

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
    passwordInput.placeholder = 'Enter your password';
    passwordInput.className = 'w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200';

    passwordGroup.appendChild(passwordLabel);
    passwordGroup.appendChild(passwordInput);

    const submitButton = document.createElement('button');
    submitButton.type = 'submit';
    submitButton.className = 'w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-3 px-6 rounded-lg transition duration-200 transform hover:scale-105 shadow-lg';
    submitButton.textContent = 'Sign In';

    const loadingSpinner = document.createElement('div');
    loadingSpinner.id = 'loadingSpinner';
    loadingSpinner.className = 'hidden flex items-center justify-center py-3';
    loadingSpinner.innerHTML = `
      <div class="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
      <span class="text-white">Signing in...</span>
    `;

    const divider = document.createElement('div');
    divider.className = 'relative my-6';
    divider.innerHTML = `
      <div class="absolute inset-0 flex items-center">
        <div class="w-full border-t border-white/20"></div>
      </div>
      <div class="relative flex justify-center text-sm">
        <span class="px-4 bg-transparent text-gray-400">New to Pong Championship?</span>
      </div>
    `;

    const registerLink = document.createElement('a');
    registerLink.href = '/auth/register';
    registerLink.className = 'block w-full text-center bg-white/10 hover:bg-white/20 text-white font-medium py-3 px-6 rounded-lg border border-white/20 transition duration-200';
    registerLink.textContent = 'Create Account';

    const errorMessage = document.createElement('div');
    errorMessage.id = 'errorMessage';
    errorMessage.className = 'hidden bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-4';

    form.appendChild(errorMessage);
    form.appendChild(emailGroup);
    form.appendChild(passwordGroup);
    form.appendChild(submitButton);
    form.appendChild(loadingSpinner);

    form.addEventListener('submit', this.handleLogin.bind(this));

    loginContainer.appendChild(titleContainer);
    loginContainer.appendChild(form);
    loginContainer.appendChild(divider);
    loginContainer.appendChild(registerLink);

    main.appendChild(loginContainer);
    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    return this.element;
  }

  private async handleLogin(event: Event): Promise<void> {
    event.preventDefault();

    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const loadingSpinner = document.getElementById('loadingSpinner') as HTMLElement;
    const errorMessage = document.getElementById('errorMessage') as HTMLElement;

    // Validate input
    if (!email || !password) {
      this.showError('Email and password are required');
      return;
    }

    submitButton.style.display = 'none';
    loadingSpinner.classList.remove('hidden');
    errorMessage.classList.add('hidden');

    try {
      // Use the API service instead of direct fetch
      const loginResult = await this.api.login(email, password);

      if (loginResult) {
        const successMessage = document.createElement('div');
        successMessage.className = 'bg-green-500/20 border border-green-500/50 text-green-200 px-4 py-3 rounded-lg mb-4';
        successMessage.textContent = '✅ Login successful! Redirecting...';
        form.insertBefore(successMessage, form.firstChild);

        // Verify the token was stored correctly
        if (import.meta.env.DEV) {
          console.log('Login successful, checking token:', !!UserStore.getToken());
        }

        setTimeout(() => {
          window.location.href = '/';
        }, 1000);
      } else {
        this.showError('Login failed. Please check your credentials.');
      }
    } catch (error) {
      console.error('Login error:', error);
      this.showError('Network error. Please try again.');
    } finally {
      submitButton.style.display = 'block';
      loadingSpinner.classList.add('hidden');
    }
  }

  private showError(message: string): void {
    const errorMessage = document.getElementById('errorMessage') as HTMLElement;
    errorMessage.textContent = `❌ ${message}`;
    errorMessage.classList.remove('hidden');

    // Don't auto-hide critical errors
    if (!message.includes('Network error') && !message.includes('required')) {
      setTimeout(() => {
        errorMessage.classList.add('hidden');
      }, 5000);
    }
  }

  destroy(): void {
    this.header.destroy();
  }
}
