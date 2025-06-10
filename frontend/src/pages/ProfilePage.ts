import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { api } from '../utils/api.js';
import { UserStore } from '../store/UserStore.js';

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

    const main = document.createElement('main');
    main.className = 'flex-grow bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900';

    const container = document.createElement('div');
    container.className = 'container mx-auto px-4 py-8';

    const title = document.createElement('h1');
    title.className = 'text-4xl font-bold text-white text-center mb-8';
    title.textContent = '👤 My Profile';

    const profileCard = document.createElement('div');
    profileCard.className = 'bg-white/10 backdrop-blur-lg rounded-xl p-8 max-w-2xl mx-auto border border-white/20';
    profileCard.id = 'profile-card';

    // Create loading indicator
    const loadingIndicator = document.createElement('div');
    loadingIndicator.id = 'profile-loading';
    loadingIndicator.className = 'flex items-center justify-center p-8';
    loadingIndicator.innerHTML = `
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      <span class="ml-3 text-xl text-white">Loading profile...</span>
    `;
    profileCard.appendChild(loadingIndicator);

    // Create error message container (hidden initially)
    const errorContainer = document.createElement('div');
    errorContainer.id = 'profile-error';
    errorContainer.className = 'hidden p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-white text-center';
    profileCard.appendChild(errorContainer);

    // Create profile form (hidden initially)
    const profileForm = document.createElement('form');
    profileForm.id = 'profile-form';
    profileForm.className = 'hidden space-y-6';

    const emailGroup = document.createElement('div');
    const emailLabel = document.createElement('label');
    emailLabel.className = 'block text-sm font-medium text-white mb-1';
    emailLabel.textContent = 'Email';

    const emailInput = document.createElement('input');
    emailInput.type = 'email';
    emailInput.id = 'email';
    emailInput.name = 'email';
    emailInput.className = 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500';
    emailInput.disabled = true;

    emailGroup.appendChild(emailLabel);
    emailGroup.appendChild(emailInput);

    const twoFactorGroup = document.createElement('div');
    twoFactorGroup.className = 'flex items-center space-x-3';

    const twoFactorCheckbox = document.createElement('input');
    twoFactorCheckbox.type = 'checkbox';
    twoFactorCheckbox.id = 'twoFactor';
    twoFactorCheckbox.name = 'twoFactor';
    twoFactorCheckbox.className = 'h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded';

    const twoFactorLabel = document.createElement('label');
    twoFactorLabel.htmlFor = 'twoFactor';
    twoFactorLabel.className = 'text-sm font-medium text-white';
    twoFactorLabel.textContent = 'Enable Two-Factor Authentication';

    twoFactorGroup.appendChild(twoFactorCheckbox);
    twoFactorGroup.appendChild(twoFactorLabel);

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'flex gap-4 pt-4';

    const updateButton = document.createElement('button');
    updateButton.type = 'submit';
    updateButton.className = 'flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition duration-200';
    updateButton.textContent = 'Update Profile';

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'flex-1 bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-md transition duration-200';
    cancelButton.textContent = 'Cancel';

    buttonGroup.appendChild(updateButton);
    buttonGroup.appendChild(cancelButton);

    profileForm.appendChild(emailGroup);
    profileForm.appendChild(twoFactorGroup);
    profileForm.appendChild(buttonGroup);

    profileCard.appendChild(profileForm);

    container.appendChild(title);
    container.appendChild(profileCard);
    main.appendChild(container);

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    // Check authentication before loading profile
    if (UserStore.isAuthenticated()) {
    this.loadProfile();
    } else {
      this.showError('You must be logged in to view your profile');
    }

    profileForm.addEventListener('submit', this.handleProfileUpdate.bind(this));
    cancelButton.addEventListener('click', () => window.location.href = '/');

    return this.element;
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
    } catch (error) {
      console.error('Error loading profile:', error);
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

      // Add a retry button
      const retryButton = document.createElement('button');
      retryButton.className = 'mt-4 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded';
      retryButton.textContent = 'Try Again';
      retryButton.addEventListener('click', () => {
        if (UserStore.isAuthenticated()) {
          this.loadProfile();
        } else {
          window.location.href = '/auth/login';
        }
      });

      errorElement.appendChild(document.createElement('br'));
      errorElement.appendChild(retryButton);
    }
  }

  private async handleProfileUpdate(event: Event): Promise<void> {
    event.preventDefault();

    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const twoFactor = formData.get('twoFactor') === 'on';

    const updateButton = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const originalText = updateButton.textContent;

    updateButton.disabled = true;
    updateButton.textContent = 'Updating...';

    try {
      const response = await this.api.updateUserProfile({
        isTwoFactorEnabled: twoFactor
      });

      if (response) {
        const successMessage = document.createElement('div');
        successMessage.className = 'mt-4 p-3 bg-green-500/20 border border-green-500/50 rounded-lg text-white';
        successMessage.textContent = '✅ Profile updated successfully!';
        form.appendChild(successMessage);

        setTimeout(() => {
          successMessage.remove();
        }, 3000);
      } else {
        throw new Error('Update failed');
      }
    } catch (error) {
      console.error('Error updating profile:', error);

      const errorMessage = document.createElement('div');
      errorMessage.className = 'mt-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-white';
      errorMessage.textContent = '❌ Failed to update profile. Please try again.';
      form.appendChild(errorMessage);

      setTimeout(() => {
        errorMessage.remove();
      }, 3000);
    } finally {
      updateButton.disabled = false;
      updateButton.textContent = originalText;
    }
  }

  destroy(): void {
    this.header.destroy();
  }
}
