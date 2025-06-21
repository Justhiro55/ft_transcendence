import { api } from '@shared/utils/api.js';
import { Button } from '@shared/components/Button.js';
import { Input } from '@shared/components/Input.js';

export class PlayerForm {
  private element: HTMLFormElement;
  private refreshCallback: () => Promise<void>;

  constructor(refreshCallback: () => Promise<void>) {
    this.element = document.createElement('form');
    this.element.className = 'space-y-4';
    this.refreshCallback = refreshCallback;
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const title = document.createElement('h2');
    title.className = 'text-xl font-semibold mb-4';
    title.textContent = 'Add New Player';

    const formGroup = document.createElement('div');
    formGroup.className = 'flex flex-col md:flex-row gap-4';

    const inputWrapper = document.createElement('div');
    inputWrapper.className = 'grow';

    const label = document.createElement('label');
    label.htmlFor = 'playerAlias';
    label.className = 'block text-sm font-medium text-gray-700 mb-1';
    label.textContent = 'Player Alias';

    const input = Input({
      type: 'text',
      id: 'playerAlias',
      name: 'alias',
      className: 'w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 px-4 py-2 border',
      placeholder: 'Enter player alias (3-20 characters)',
      required: true,
      pattern: '[a-zA-Z0-9_-]{3,20}',
      title: 'Alias must be 3-20 characters and contain only letters, numbers, underscores and hyphens'
    });

    const errorText = document.createElement('p');
    errorText.className = 'text-red-500 text-sm mt-1 hidden';
    errorText.id = 'aliasError';

    inputWrapper.appendChild(label);
    inputWrapper.appendChild(input);
    inputWrapper.appendChild(errorText);

    const submitButton = Button({
      text: 'Add Player',
      type: 'submit',
      className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition duration-200 self-end md:self-auto'
    });

    formGroup.appendChild(inputWrapper);
    formGroup.appendChild(submitButton);

    this.element.appendChild(title);
    this.element.appendChild(formGroup);

    this.setupEventListeners();

    return this.element;
  }

  private setupEventListeners(): void {
    this.element.addEventListener('submit', e => {
      void (async () => {
        e.preventDefault();

        const errorText = document.getElementById('aliasError');
        if (!errorText) return;

        try {
          errorText.classList.add('hidden');
          const result = await api.createPlayer();
          if (result) {
            this.element.reset();
            await this.refreshCallback();
          } else {
            errorText.textContent = 'Failed to create player. Please try again.';
            errorText.classList.remove('hidden');
          }
        } catch (error: unknown) {
          errorText.textContent =
            error instanceof Error
              ? error.message
              : 'Failed to create player. Please try again.';
          errorText.classList.remove('hidden');
        }
      })();
    });
  }

  destroy(): void {
    this.element.removeEventListener('submit', () => {});
  }
}
