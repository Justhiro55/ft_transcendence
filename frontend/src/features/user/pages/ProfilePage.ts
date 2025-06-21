import { Header } from '@shared/components/Header.js';
import { Footer } from '@shared/components/Footer.js';
import { api } from '@shared/utils/api.js';
import { UserStore } from '../store/UserStore.js';
import { Text } from '@shared/components/Text.js';
import { Input } from '@shared/components/Input.js';
import { Button } from '@shared/components/Button.js';
import { Checkbox } from '@shared/components/Checkbox.js';
import { Spinner } from '@shared/components/Spinner.js';
import { FormGroup } from '@shared/components/FormGroup.js';
import { ErrorMessage } from '@shared/components/ErrorMessage.js';
import { Section } from '@shared/components/Section.js';
import { Container } from '@shared/components/Container.js';

export class ProfilePage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private api: typeof api;
  private loadingProfile: boolean = false;
  private profileLoaded: boolean = false;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';
    this.header = new Header();
    this.footer = new Footer();
    this.api = api;
  }

  render(): HTMLElement {
    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());
    const main = Section({
      className: 'grow bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900',
      children: [
        Container({
          className: 'container mx-auto px-4 py-8',
          children: [
            Text({ as: 'h1', className: 'text-4xl font-bold text-white text-center mb-8', children: '👤 My Profile' }),
            this.renderProfileCard()
          ]
        })
      ]
    });
    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());
    if (UserStore.isAuthenticated()) {
      void this.loadProfile();
    } else {
      this.showError('You must be logged in to view your profile');
    }
    return this.element;
  }

  private renderProfileCard(): HTMLElement {
    return Section({
      className: 'bg-[#232946] bg-opacity-90 rounded-xl p-8 max-w-2xl mx-auto border border-white/20',
      children: [
        this.renderLoadingIndicator(),
        this.renderErrorSection(),
        this.renderProfileForm()
      ]
    });
  }

  private renderLoadingIndicator(): HTMLElement {
    const loading = document.createElement('div');
    loading.id = 'profile-loading';
    loading.className = 'flex items-center justify-center p-8';
    loading.appendChild(Spinner({ className: 'h-12 w-12 border-b-2 border-white' }));
    loading.appendChild(Text({ as: 'span', className: 'ml-3 text-xl text-white', children: 'Loading profile...' }));
    return loading;
  }

  private renderErrorSection(): HTMLElement {
    return ErrorMessage({ id: 'profile-error', className: 'hidden p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-white text-center' });
  }

  private renderProfileForm(): HTMLElement {
    const form = document.createElement('form');
    form.id = 'profile-form';
    form.className = 'hidden space-y-6';
    const emailLabel = Text({ as: 'label', className: 'block text-sm font-medium text-white mb-1', children: 'Email' });
    const emailInput = Input({ type: 'email', id: 'email', name: 'email', className: 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500', value: '', });
    emailInput.disabled = false;
    if ('htmlFor' in emailLabel) (emailLabel as HTMLLabelElement).htmlFor = 'email';
    const emailGroup = FormGroup({ label: emailLabel, input: emailInput });
    const twoFactorCheckbox = Checkbox({ id: 'twoFactor', name: 'twoFactor', className: 'h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded' });
    const twoFactorLabel = Text({ as: 'label', className: 'text-sm font-medium text-white', children: 'Enable Two-Factor Authentication' });
    if ('htmlFor' in twoFactorLabel) (twoFactorLabel as HTMLLabelElement).htmlFor = 'twoFactor';
    const twoFactorGroup = document.createElement('div');
    twoFactorGroup.className = 'flex items-center space-x-3';
    twoFactorGroup.appendChild(twoFactorCheckbox);
    twoFactorGroup.appendChild(twoFactorLabel);
    const updateButton = Button({ text: 'Update Profile', type: 'submit', className: 'flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition duration-200' });
    const cancelButton = Button({ text: 'Cancel', type: 'button', className: 'flex-1 bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-md transition duration-200', onClick: () => window.location.href = '/' });
    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'flex gap-4 pt-4';
    buttonGroup.appendChild(updateButton);
    buttonGroup.appendChild(cancelButton);
    form.appendChild(emailGroup);
    form.appendChild(twoFactorGroup);
    form.appendChild(buttonGroup);
    form.addEventListener('submit', e => { void (async () => { await this.handleProfileUpdate(e); })(); });
    return form;
  }

  private async loadProfile(): Promise<void> {
    if (this.loadingProfile) return;
    this.loadingProfile = true;
    this.showLoading();
    try {
      const profile = await this.api.getUserProfile();
      if (profile) {
        const emailInput = document.getElementById('email') as HTMLInputElement;
        const twoFactorCheckbox = document.getElementById('twoFactor') as HTMLInputElement;
        if (emailInput) emailInput.value = profile.email;
        if (twoFactorCheckbox) twoFactorCheckbox.checked = profile.isTwoFactorEnabled;
        this.showForm();
        this.profileLoaded = true;
      } else {
        this.showError('Could not load profile data. Please try logging in again.');
      }
    } catch {
      this.showError('Error loading profile. Please try logging in again.');
    } finally {
      this.loadingProfile = false;
    }
  }

  private showLoading(): void {
    const loadingElement = document.getElementById('profile-loading');
    const formElement = document.getElementById('profile-form');
    const errorElement = document.getElementById('profile-error');
    if (loadingElement) loadingElement.classList.remove('hidden');
    if (formElement) formElement.classList.add('hidden');
    if (errorElement) errorElement.classList.add('hidden');
  }

  private showForm(): void {
    const loadingElement = document.getElementById('profile-loading');
    const formElement = document.getElementById('profile-form');
    const errorElement = document.getElementById('profile-error');
    if (loadingElement) loadingElement.classList.add('hidden');
    if (formElement) formElement.classList.remove('hidden');
    if (errorElement) errorElement.classList.add('hidden');
  }

  private showError(message: string): void {
    const loadingElement = document.getElementById('profile-loading');
    const formElement = document.getElementById('profile-form');
    const errorElement = document.getElementById('profile-error');
    if (loadingElement) loadingElement.classList.add('hidden');
    if (formElement) formElement.classList.add('hidden');
    if (errorElement) {
      errorElement.classList.remove('hidden');
      errorElement.textContent = message;
      const retryButton = Button({ text: 'Try Again', className: 'mt-4 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded', onClick: () => { void this.loadProfile(); } });
      errorElement.appendChild(retryButton);
    }
  }

  private async handleProfileUpdate(event: Event): Promise<void> {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const twoFactorCheckbox = form.querySelector('#twoFactor') as HTMLInputElement;
    const emailInput = form.querySelector('#email') as HTMLInputElement;
    if (emailInput && emailInput.value) {
      const email = emailInput.value.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        this.showError('Please enter a valid email address.');
        return;
      }
    }
    try {
      if (emailInput && emailInput.value) {
        await this.api.updateUserProfile({ isTwoFactorEnabled: twoFactorCheckbox.checked });
      } else {
        await this.api.updateUserProfile({ isTwoFactorEnabled: twoFactorCheckbox.checked });
      }
      this.showError('✅ Profile updated successfully!');
      setTimeout(() => window.location.reload(), 1000);
    } catch (error: unknown) {
      let msg: string | undefined;
      if (error instanceof Error) {
        msg = error.message;
      }
      this.showError(`\u274c Failed to update profile. ${msg ?? 'Please try again.'}`);
    }
  }

  destroy(): void {}
}
