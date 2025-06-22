import { api } from '@shared/utils/api.js';
import { Button, Input } from '@shared/components/index.js';
import {
  PlayerFormText,
  PlayerFormClassnames,
  PlayerFormConfig
} from '../constants/PlayerFormConstants.js';

export class PlayerForm {
  private element: HTMLFormElement;
  private refreshCallback: () => Promise<void>;

  constructor(refreshCallback: () => Promise<void>) {
    this.element = document.createElement('form');
    this.element.className = PlayerFormClassnames.form;
    this.refreshCallback = refreshCallback;
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const title = document.createElement('h2');
    title.className = PlayerFormClassnames.title;
    title.textContent = PlayerFormText.title;

    const formGroup = document.createElement('div');
    formGroup.className = PlayerFormClassnames.formGroup;

    const inputWrapper = document.createElement('div');
    inputWrapper.className = PlayerFormClassnames.inputWrapper;

    const label = document.createElement('label');
    label.htmlFor = PlayerFormConfig.inputId;
    label.className = PlayerFormClassnames.label;
    label.textContent = PlayerFormText.label;

    const input = Input({
      type: PlayerFormConfig.inputType,
      id: PlayerFormConfig.inputId,
      name: PlayerFormConfig.inputName,
      className: PlayerFormClassnames.input,
      placeholder: PlayerFormText.placeholder,
      required: true,
      pattern: PlayerFormConfig.validationPattern,
      title: PlayerFormText.validationTitle
    });

    const errorText = document.createElement('p');
    errorText.className = PlayerFormClassnames.error;
    errorText.id = PlayerFormConfig.errorId;

    inputWrapper.appendChild(label);
    inputWrapper.appendChild(input);
    inputWrapper.appendChild(errorText);

    const submitButton = Button({
      text: PlayerFormText.button,
      type: 'submit',
      className: PlayerFormClassnames.submitButton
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

        const errorText = document.getElementById(PlayerFormConfig.errorId);
        if (!errorText) return;

        try {
          errorText.classList.add('hidden');
          const result = await api.createPlayer();
          if (result) {
            this.element.reset();
            await this.refreshCallback();
          } else {
            errorText.textContent = PlayerFormText.errorDefault;
            errorText.classList.remove('hidden');
          }
        } catch (error: unknown) {
          errorText.textContent =
            error instanceof Error
              ? error.message
              : PlayerFormText.errorDefault;
          errorText.classList.remove('hidden');
        }
      })();
    });
  }

  destroy(): void {
    this.element.removeEventListener('submit', () => {});
  }
}
