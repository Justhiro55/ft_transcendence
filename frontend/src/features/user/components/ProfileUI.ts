import {
  Text,
  Input,
  Button,
  Checkbox,
  LoadingSpinner,
  FormGroup,
  ErrorMessage,
} from '@shared/components/index.js';
import { UserStore, type UserProfile } from '../store/UserStore.js';

export function renderLoadingIndicator(): HTMLElement {
  return LoadingSpinner({
    text: 'Loading profile...',
    className: 'flex items-center justify-center p-8',
    textClassName: 'ml-3 text-xl text-white',
    spinnerClassName: 'h-12 w-12 border-b-2 border-white',
  });
}

export function renderErrorSection(message: string): HTMLElement {
  const errorContainer = ErrorMessage({
    className: 'p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-white text-center',
  });
  errorContainer.textContent = message;

  const retryButton = Button({
    text: 'Try Again',
    className: 'mt-4 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded',
    onClick: () => {
      void UserStore.loadUserProfile();
    },
  });
  errorContainer.appendChild(retryButton);
  return errorContainer;
}

export function renderProfileForm(profile: UserProfile): HTMLElement {
  const form = document.createElement('form');
  form.className = 'space-y-6';

  const emailLabel = Text({ as: 'label', className: 'block text-sm font-medium text-white mb-1', children: 'Email' });
  const emailInput = Input({
    type: 'email',
    name: 'email',
    className: 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white',
    value: profile.email,
  });
  if ('htmlFor' in emailLabel) (emailLabel as HTMLLabelElement).htmlFor = 'email';
  const emailGroup = FormGroup({ label: emailLabel, input: emailInput });

  const twoFactorCheckbox = Checkbox({
    name: 'twoFactor',
    className: 'h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded',
  });
  twoFactorCheckbox.checked = profile.isTwoFactorEnabled;
  const twoFactorLabel = Text({ as: 'label', className: 'text-sm font-medium text-white', children: 'Enable Two-Factor Authentication' });
  if ('htmlFor' in twoFactorLabel) (twoFactorLabel as HTMLLabelElement).htmlFor = 'twoFactor';

  const twoFactorGroup = document.createElement('div');
  twoFactorGroup.className = 'flex items-center space-x-3';
  twoFactorGroup.appendChild(twoFactorCheckbox);
  twoFactorGroup.appendChild(twoFactorLabel);

  const updateButton = Button({
    text: 'Update Profile',
    type: 'submit',
    className: 'flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition duration-200',
  });
  const cancelButton = Button({
    text: 'Cancel',
    type: 'button',
    className: 'flex-1 bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-md transition duration-200',
    onClick: () => (window.location.href = '/'),
  });

  const buttonGroup = document.createElement('div');
  buttonGroup.className = 'flex gap-4 pt-4';
  buttonGroup.appendChild(updateButton);
  buttonGroup.appendChild(cancelButton);

  form.appendChild(emailGroup);
  form.appendChild(twoFactorGroup);
  form.appendChild(buttonGroup);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void UserStore.updateUserProfile({
      email: emailInput.value,
      isTwoFactorEnabled: twoFactorCheckbox.checked,
    });
  });

  return form;
}
