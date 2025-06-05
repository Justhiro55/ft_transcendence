import { Api } from '../utils/api';

export class RegisterPage {
  private element: HTMLElement;
  private api: Api;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900';
    this.api = new Api();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'bg-white/10 backdrop-blur-lg p-8 rounded-xl shadow-2xl border border-white/20 w-full max-w-md';

    const title = document.createElement('h1');
    title.className = 'text-3xl font-bold text-white text-center mb-8';
    title.textContent = '🏓 Join the Championship';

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

    const errorDiv = document.createElement('div');
    errorDiv.className = 'text-red-300 text-sm text-center hidden';
    errorDiv.id = 'error-message';

    form.appendChild(emailGroup);
    form.appendChild(passwordGroup);
    form.appendChild(confirmPasswordGroup);
    form.appendChild(termsGroup);
    form.appendChild(submitButton);
    form.appendChild(errorDiv);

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
    this.element.appendChild(container);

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

    if (password !== confirmPassword) {
      this.showError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      this.showError('Password must be at least 6 characters long');
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    submitButton.disabled = true;
    submitButton.textContent = '⏳ Creating Account...';

    try {
      const response = await this.api.register(email, password);

      if (response) {
        localStorage.setItem('token', response.token);
        window.location.href = '/';
      } else {
        this.showError('Registration failed. Please try again.');
      }
    } catch (error) {
      console.error('Registration error:', error);
      this.showError('An error occurred during registration.');
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = '🚀 Create Account';
    }
  }

  private showError(message: string): void {
    const errorDiv = document.getElementById('error-message');
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.classList.remove('hidden');
    setTimeout(() => {
        errorDiv.classList.add('hidden');
    }, 5000);
    }
  }

  destroy(): void {}
}
