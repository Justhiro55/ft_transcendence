import { Header } from '@shared/components/Header.js';
import { Footer } from '@shared/components/Footer.js';
import { api } from '@shared/utils/api.js';
import { Router } from '@app/router.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { Text } from '@shared/components/Text.js';
import { Input } from '@shared/components/Input.js';
import { Button } from '@shared/components/Button.js';
import { Checkbox } from '@shared/components/Checkbox.js';
import { Spinner } from '@shared/components/Spinner.js';
import { FormGroup } from '@shared/components/FormGroup.js';
import { ErrorMessage } from '@shared/components/ErrorMessage.js';
import { Section } from '@shared/components/Section.js';
import { Container } from '@shared/components/Container.js';

export class RegisterPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private api: typeof api;
  private router: Router;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900';
    this.header = new Header();
    this.footer = new Footer();
    this.api = api;
    this.router = Router.getInstance();
  }

  render(): HTMLElement {
    if (UserStore.isAuthenticated()) {
      this.router.navigate('/');
      return this.element;
    }
    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());
    const main = Section({
      className: 'grow flex items-center justify-center px-4 py-12',
      children: [
        Container({
          className: '',
          children: [this.renderRegisterContainer()]
        })
      ]
    });
    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());
    return this.element;
  }

  private renderRegisterContainer(): HTMLElement {
    return Section({
      className: 'bg-[#232946] bg-opacity-90 p-8 rounded-xl shadow-2xl border border-white/20 w-full max-w-md',
      children: [
        this.renderTitleSection(),
        this.renderRegisterForm(),
        this.renderLinkSection()
      ]
    });
  }

  private renderTitleSection(): HTMLElement {
    const title = Text({ as: 'h1', className: 'text-3xl font-bold text-white text-center mb-8', children: '🏓 Join the Championship' });
    return title;
  }

  private renderRegisterForm(): HTMLElement {
    const form = document.createElement('form');
    form.className = 'space-y-6';
    const errorDiv = ErrorMessage({ id: 'error-message' });
    form.appendChild(errorDiv);
    const emailLabel = Text({ as: 'label', className: 'block text-sm font-medium text-gray-200 mb-2', children: 'Email Address' });
    const emailInput = Input({ type: 'email', name: 'email', required: true, placeholder: 'Enter your email', className: 'w-full px-4 py-3 bg-[#232b36] border border-[#3a4250] rounded-lg text-gray-100 placeholder-gray-500 focus:outline-none focus:border-[#3a4250] focus:ring-0 transition duration-200' });
    const emailGroup = FormGroup({ label: emailLabel, input: emailInput });
    const passwordLabel = Text({ as: 'label', className: 'block text-sm font-medium text-gray-200 mb-2', children: 'Password' });
    const passwordInput = Input({ type: 'password', name: 'password', required: true, placeholder: 'Create a secure password', className: 'w-full px-4 py-3 bg-[#232b36] border border-[#3a4250] rounded-lg text-gray-100 placeholder-gray-500 focus:outline-none focus:border-[#3a4250] focus:ring-0 transition duration-200' });
    const passwordGroup = FormGroup({ label: passwordLabel, input: passwordInput });
    const confirmPasswordLabel = Text({ as: 'label', className: 'block text-sm font-medium text-gray-200 mb-2', children: 'Confirm Password' });
    const confirmPasswordInput = Input({ type: 'password', name: 'confirmPassword', required: true, placeholder: 'Confirm your password', className: 'w-full px-4 py-3 bg-[#232b36] border border-[#3a4250] rounded-lg text-gray-100 placeholder-gray-500 focus:outline-none focus:border-[#3a4250] focus:ring-0 transition duration-200' });
    const confirmPasswordGroup = FormGroup({ label: confirmPasswordLabel, input: confirmPasswordInput });
    const termsCheckbox = Checkbox({ name: 'terms', required: true, className: 'h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded' });
    const termsLabel = Text({ as: 'label', className: 'ml-2 block text-sm text-gray-200', children: 'I agree to the Terms of Service and Privacy Policy' });
    const termsGroup = document.createElement('div');
    termsGroup.className = 'flex items-center';
    termsGroup.appendChild(termsCheckbox);
    termsGroup.appendChild(termsLabel);
    const submitButton = Button({ text: '🚀 Create Account', type: 'submit', className: 'block w-full text-center bg-white/10 hover:bg-white/20 text-white font-medium py-3 px-6 rounded-lg border border-white/10 transition duration-200' });
    const loadingSpinner = document.createElement('div');
    loadingSpinner.id = 'loadingSpinner';
    loadingSpinner.className = 'hidden flex items-center justify-center py-3';
    loadingSpinner.appendChild(Spinner({}));
    loadingSpinner.appendChild(Text({ as: 'span', className: 'text-white ml-2', children: 'Creating account...' }));
    form.appendChild(emailGroup);
    form.appendChild(passwordGroup);
    form.appendChild(confirmPasswordGroup);
    form.appendChild(termsGroup);
    form.appendChild(submitButton);
    form.appendChild(loadingSpinner);
    form.addEventListener('submit', e => { void this.handleSubmit(e); });
    return form;
  }

  private renderLinkSection(): HTMLElement {
    const linkContainer = document.createElement('div');
    linkContainer.className = 'text-center mt-6';
    const linkText = Text({ as: 'span', className: 'text-gray-300', children: 'Already have an account? ' });
    const loginLink = document.createElement('a');
    loginLink.href = '/auth/login';
    loginLink.className = 'text-green-400 hover:text-green-300 font-medium transition duration-200';
    loginLink.textContent = 'Sign in here';
    linkContainer.appendChild(linkText);
    linkContainer.appendChild(loginLink);
    return linkContainer;
  }

  private async handleSubmit(event: Event): Promise<void> {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirmPassword') as string;
    const termsAccepted = formData.get('terms') === 'on';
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
      await this.api.register(email, password);
      const successMessage = document.createElement('div');
      successMessage.className = 'bg-green-500/20 border border-green-500/50 text-green-200 px-4 py-3 rounded-lg mb-4';
      successMessage.textContent = '✅ Registration successful! Redirecting...';
      form.insertBefore(successMessage, form.firstChild);
      setTimeout(() => {
        this.router.navigate('/auth/login');
      }, 1200);
    } catch {
      this.showError('❌ Registration failed. Please try again.');
    } finally {
      const submitButton = form.querySelector('button[type="submit"]') as HTMLButtonElement;
      const loadingSpinner = document.getElementById('loadingSpinner') as HTMLElement;
      submitButton.style.display = 'block';
      loadingSpinner.classList.add('hidden');
    }
  }

  private showError(message: string): void {
    const errorDiv = document.getElementById('error-message') as HTMLElement;
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
    setTimeout(() => {
      errorDiv.classList.add('hidden');
    }, 5000);
  }

  destroy(): void {}
}
