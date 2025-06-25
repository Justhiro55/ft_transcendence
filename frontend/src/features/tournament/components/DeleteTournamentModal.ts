import { TournamentListPageText, TournamentListPageClassnames } from '../constants/TournamentListPage.constants.js';

interface DeleteTournamentModalProps {
  tournamentName: string;
  onClose: () => void;
  onConfirm: () => void;
}

export class DeleteTournamentModal {
  private props: DeleteTournamentModalProps;
  private modal: HTMLDivElement;

  constructor(props: DeleteTournamentModalProps) {
    this.props = props;
    this.modal = document.createElement('div');
    this.modal.className = TournamentListPageClassnames.modal.overlay;

    const modalContent = document.createElement('div');
    modalContent.className = TournamentListPageClassnames.modal.content;

    const title = document.createElement('h3');
    title.className = TournamentListPageClassnames.modal.title;
    title.textContent = TournamentListPageText.deleteModal.title;

    const message = document.createElement('p');
    message.className = TournamentListPageClassnames.modal.message;
    message.textContent = TournamentListPageText.deleteModal.message(props.tournamentName);

    const buttonContainer = document.createElement('div');
    buttonContainer.className = TournamentListPageClassnames.modal.buttonContainer;

    const cancelButton = document.createElement('button');
    cancelButton.className = TournamentListPageClassnames.modal.cancelButton;
    cancelButton.textContent = TournamentListPageText.deleteModal.cancel;
    cancelButton.addEventListener('click', this.handleClose);

    const confirmButton = document.createElement('button');
    confirmButton.className = TournamentListPageClassnames.modal.deleteButton;
    confirmButton.textContent = TournamentListPageText.deleteModal.confirm;
    confirmButton.addEventListener('click', this.handleConfirm);
    confirmButton.autofocus = true;
    confirmButton.setAttribute('data-confirm-btn', 'true');

    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(confirmButton);
    modalContent.appendChild(title);
    modalContent.appendChild(message);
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

  private handleConfirm = () => {
    this.remove();
    this.props.onConfirm();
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
    const confirmButton = this.modal.querySelector('[data-confirm-btn]') as HTMLButtonElement;
    if (confirmButton) confirmButton.focus();
  }

  public remove(): void {
    document.removeEventListener('keydown', this.handleKeyDown);
    if (this.modal.parentNode) {
      this.modal.parentNode.removeChild(this.modal);
    }
  }
}
