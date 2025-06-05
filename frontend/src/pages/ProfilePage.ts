import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { api } from '../utils/api.js';

export class ProfilePage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private api: typeof api;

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

    const profileForm = document.createElement('form');
    profileForm.className = 'space-y-6';

    const emailGroup = document.createElement('div');
    const emailLabel = document.createElement('label');
    emailLabel.className = 'block text-sm font-medium text-gray-700 mb-1';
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

    this.loadProfile();

    profileForm.addEventListener('submit', this.handleProfileUpdate.bind(this));

    return this.element;
  }

  private async loadProfile(): Promise<void> {
    try {
      const profile = await this.api.getUserProfile();
      if (profile) {
        const emailInput = document.getElementById('email') as HTMLInputElement;
        const twoFactorCheckbox = document.getElementById('twoFactor') as HTMLInputElement;

        if (emailInput) emailInput.value = profile.email;
        if (twoFactorCheckbox) twoFactorCheckbox.checked = profile.isTwoFactorEnabled;
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  }

  private async handleProfileUpdate(event: Event): Promise<void> {
    event.preventDefault();

    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const twoFactor = formData.get('twoFactor') === 'on';

    try {
      const response = await this.api.updateUserProfile({
        isTwoFactorEnabled: twoFactor
      });

      if (response) {
        alert('Profile updated successfully!');
      } else {
        alert('Failed to update profile');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Error updating profile');
    }
  }

  destroy(): void {}
}
