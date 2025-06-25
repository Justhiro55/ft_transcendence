import { TournamentListPageText, TournamentListPageClassnames } from '../constants/TournamentListPage.constants.js';

interface CreateTournamentModalProps {
  onClose: () => void;
  onCreate: (name: string) => void;
}

export class CreateTournamentModal {
  private props: CreateTournamentModalProps;
  private modal: HTMLDivElement;
  private input: HTMLInputElement;

  constructor(props: CreateTournamentModalProps) {
    this.props = props;
    this.modal = document.createElement('div');
    this.modal.className = TournamentListPageClassnames.modal.overlay;

    const modalContent = document.createElement('div');
    modalContent.className = TournamentListPageClassnames.modal.content;

    const title = document.createElement('h3');
    title.className = TournamentListPageClassnames.modal.title;
    title.textContent = TournamentListPageText.createModal.title;

    this.input = document.createElement('input');
    this.input.type = 'text';
    this.input.placeholder = TournamentListPageText.createModal.placeholder;
    this.input.className = TournamentListPageClassnames.modal.input;
    this.input.autofocus = true;

    const buttonContainer = document.createElement('div');
    buttonContainer.className = TournamentListPageClassnames.modal.buttonContainer;

    const cancelButton = document.createElement('button');
    cancelButton.className = TournamentListPageClassnames.modal.cancelButton;
    cancelButton.textContent = TournamentListPageText.createModal.cancel;
    cancelButton.addEventListener('click', this.handleClose);

    const createButton = document.createElement('button');
    createButton.className = TournamentListPageClassnames.modal.createButton;
    createButton.textContent = TournamentListPageText.createModal.create;
    createButton.addEventListener('click', this.handleCreate);

    this.input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.handleCreate();
    });

    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(createButton);
    modalContent.appendChild(title);
    modalContent.appendChild(this.input);
    modalContent.appendChild(buttonContainer);
    this.modal.appendChild(modalContent);

    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.handleClose();
    });
    document.addEventListener('keydown', this.handleKeyDown);
  }

  private handleClose = () => {
    this.remove();
    this.props.onClose();
  };

  private handleCreate = () => {
    const name = this.input.value.trim();
    if (name) {
      this.remove();
      this.props.onCreate(name);
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.handleClose();
    }
  };

  public render(): void {
    document.body.appendChild(this.modal);
    this.input.focus();
  }

  public remove(): void {
    document.removeEventListener('keydown', this.handleKeyDown);
    if (this.modal.parentNode) {
      this.modal.parentNode.removeChild(this.modal);
    }
  }
}
