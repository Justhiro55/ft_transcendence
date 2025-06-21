import { Header } from '@shared/components/Header.js';
import { Footer } from '@shared/components/Footer.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { api } from '@shared/utils/api.js';
import { Router } from '@app/router.js';
import { Text } from '@shared/components/Text.js';
import { Input } from '@shared/components/Input.js';
import { Button } from '@shared/components/Button.js';
import { Spinner } from '@shared/components/Spinner.js';
import { FormGroup } from '@shared/components/FormGroup.js';
import { ErrorMessage } from '@shared/components/ErrorMessage.js';
import { Section } from '@shared/components/Section.js';
import { Container } from '@shared/components/Container.js';

export class LoginPage {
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
          children: [this.renderLoginContainer()]
        })
      ]
    });
    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());
    return this.element;
  }

  private renderLoginContainer(): HTMLElement {
    return Section({
      className: 'bg-[#232946] bg-opacity-90 p-8 rounded-xl shadow-2xl border border-white/20 w-full max-w-md',
      children: [
        this.renderTitleSection(),
        this.renderLoginForm(),
        this.renderLinkSection()
      ]
    });
  }

  private renderTitleSection(): HTMLElement {
    const title = Text({ as: 'h1', className: 'text-3xl font-bold text-white text-center mb-8', children: '🏓 Welcome Back' });
    return title;
  }

  private renderLoginForm(): HTMLElement {
    const form = document.createElement('form');
    form.className = 'space-y-6';
    const errorMessage = ErrorMessage({ id: 'errorMessage' });
    const emailLabel = Text({ as: 'label', className: 'block text-sm font-medium text-gray-200 mb-2', children: 'Email Address' });
    const emailInput = Input({ type: 'email', name: 'email', required: true, placeholder: 'Enter your email', className: 'w-full px-4 py-3 bg-[#232b36] border border-[#3a4250] rounded-lg text-gray-100 placeholder-gray-500 focus:outline-none focus:border-[#3a4250] focus:ring-0 transition duration-200' });
    const emailGroup = FormGroup({ label: emailLabel, input: emailInput });
    const passwordLabel = Text({ as: 'label', className: 'block text-sm font-medium text-gray-200 mb-2', children: 'Password' });
    const passwordInput = Input({ type: 'password', name: 'password', required: true, placeholder: 'Enter your password', className: 'w-full px-4 py-3 bg-[#232b36] border border-[#3a4250] rounded-lg text-gray-100 placeholder-gray-500 focus:outline-none focus:border-[#3a4250] focus:ring-0 transition duration-200' });
    const passwordGroup = FormGroup({ label: passwordLabel, input: passwordInput });
    const submitButton = Button({ text: 'Sign In', type: 'submit', className: 'block w-full text-center bg-white/10 hover:bg-white/20 text-white font-medium py-3 px-6 rounded-lg border border-white/10 transition duration-200' });
    const loadingSpinner = document.createElement('div');
    loadingSpinner.id = 'loadingSpinner';
    loadingSpinner.className = 'hidden flex items-center justify-center py-3';
    loadingSpinner.appendChild(Spinner({}));
    loadingSpinner.appendChild(Text({ as: 'span', className: 'text-white ml-2', children: 'Signing in...' }));
    form.appendChild(errorMessage);
    form.appendChild(emailGroup);
    form.appendChild(passwordGroup);
    form.appendChild(submitButton);
    form.appendChild(loadingSpinner);
    form.addEventListener('submit', e => { void this.handleLogin(e); });
    return form;
  }

  private renderLinkSection(): HTMLElement {
    const linkContainer = document.createElement('div');
    linkContainer.className = 'text-center mt-6';
    const linkText = Text({ as: 'span', className: 'text-gray-300', children: 'New to Pong Championship? ' });
    const registerLink = document.createElement('a');
    registerLink.href = '/auth/register';
    registerLink.className = 'text-green-400 hover:text-green-300 font-medium transition duration-200';
    registerLink.textContent = 'Create Account';
    linkContainer.appendChild(linkText);
    linkContainer.appendChild(registerLink);
    return linkContainer;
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
    if (!email || !password) {
      this.showError('Email and password are required');
      return;
    }
    submitButton.style.display = 'none';
    loadingSpinner.classList.remove('hidden');
    errorMessage.classList.add('hidden');
    try {
      const loginResult = await this.api.login(email, password);
      if (loginResult) {
        const successMessage = document.createElement('div');
        successMessage.className = 'bg-green-500/20 border border-green-500/50 text-green-200 px-4 py-3 rounded-lg mb-4';
        successMessage.textContent = '✅ Login successful! Redirecting...';
        form.insertBefore(successMessage, form.firstChild);
        if (import.meta.env.DEV) {

        }
        setTimeout(() => {
          this.router.navigate('/');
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
    if (!message.includes('Network error') && !message.includes('required')) {
      setTimeout(() => {
        errorMessage.classList.add('hidden');
      }, 5000);
    }
  }

  destroy(): void {}
}
