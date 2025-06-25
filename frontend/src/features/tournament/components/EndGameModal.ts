import { EndGameModalConstants } from '../constants/EndGameModal.constants.js';

export interface EndGameModalOptions {
  leftScore: number;
  rightScore: number;
  onConfirm: () => void;
  onCancel?: () => void;
}

export class EndGameModal {
  private element: HTMLElement;
  private options: EndGameModalOptions;

  constructor(options: EndGameModalOptions) {
    this.options = options;
    this.element = document.createElement('div');
    this.element.className = EndGameModalConstants.CSS_CLASSES.OVERLAY;
  }

  render(): HTMLElement {
    const modalContent = document.createElement('div');
    modalContent.className = EndGameModalConstants.CSS_CLASSES.CONTENT;

    const title = document.createElement('h3');
    title.className = EndGameModalConstants.CSS_CLASSES.TITLE;
    title.textContent = EndGameModalConstants.TEXT.TITLE;

    const message = document.createElement('p');
    message.className = EndGameModalConstants.CSS_CLASSES.MESSAGE;
    message.innerHTML = EndGameModalConstants.TEXT.MESSAGE_TEMPLATE(
      this.options.leftScore,
      this.options.rightScore
    );

    const buttonContainer = document.createElement('div');
    buttonContainer.className = EndGameModalConstants.CSS_CLASSES.BUTTON_CONTAINER;

    const cancelButton = document.createElement('button');
    cancelButton.className = EndGameModalConstants.CSS_CLASSES.CANCEL_BUTTON;
    cancelButton.textContent = EndGameModalConstants.TEXT.CANCEL;

    const confirmButton = document.createElement('button');
    confirmButton.className = EndGameModalConstants.CSS_CLASSES.CONFIRM_BUTTON;
    confirmButton.textContent = EndGameModalConstants.TEXT.CONFIRM;

    this.setupEventListeners(cancelButton, confirmButton);

    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(confirmButton);
    modalContent.appendChild(title);
    modalContent.appendChild(message);
    modalContent.appendChild(buttonContainer);
    this.element.appendChild(modalContent);

    document.body.appendChild(this.element);
    confirmButton.focus();

    return this.element;
  }

  private setupEventListeners(cancelButton: HTMLButtonElement, confirmButton: HTMLButtonElement): void {
    const handleConfirm = () => {
      this.close();
      this.options.onConfirm();
    };

    const handleCancel = () => {
      this.close();
      this.options.onCancel?.();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === EndGameModalConstants.KEYS.ESCAPE) {
        e.preventDefault();
        e.stopPropagation();
        handleCancel();
      }
    };

    this.element.addEventListener('click', (e) => {
      if (e.target === this.element) handleCancel();
    });

    cancelButton.addEventListener('click', handleCancel);
    confirmButton.addEventListener('click', handleConfirm);
    document.addEventListener('keydown', handleKeyDown);
  }

  close(): void {
    if (this.element.parentNode) {
      document.body.removeChild(this.element);
    }
  }

  destroy(): void {
    this.close();
  }
}
