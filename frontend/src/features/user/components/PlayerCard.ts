import { api } from '@shared/utils/api.js';
import { Router } from '@app/router.js';
import { Button } from '@shared/components/index.js';
import {
  PlayerCardText,
  PlayerCardClassnames,
  DeleteModalText,
  DeleteModalClassnames,
  EditModalText,
  EditModalClassnames,
  PlayerCardConfig,
  PlayerCardIcons
} from '../constants/PlayerCardConstants.js';

interface Player {
  id: number;
  alias: string;
  isTwoFactorEnabled: boolean;
}

export class PlayerCard {
  private element: HTMLElement;
  private player: Player;
  private refreshCallback: () => Promise<void>;
  private router: Router;

  constructor(player: Player, refreshCallback: () => Promise<void>) {
    this.element = document.createElement('div');
    this.element.className = PlayerCardClassnames.card;
    this.player = player;
    this.refreshCallback = refreshCallback;
    this.router = Router.getInstance();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const content = document.createElement('div');
    content.className = PlayerCardClassnames.content;

    const header = document.createElement('div');
    header.className = PlayerCardClassnames.header;

    const title = document.createElement('h3');
    title.className = PlayerCardClassnames.title;
    title.textContent = this.player.alias;

    const badge = document.createElement('span');
    badge.className = this.player.isTwoFactorEnabled
      ? PlayerCardClassnames.badgeEnabled
      : PlayerCardClassnames.badgeDisabled;
    badge.textContent = this.player.isTwoFactorEnabled
      ? PlayerCardText.twoFaEnabled
      : PlayerCardText.noTwoFa;

    header.appendChild(title);
    header.appendChild(badge);

    const idText = document.createElement('p');
    idText.className = PlayerCardClassnames.idText;
    idText.textContent = `${PlayerCardText.playerIdPrefix}${this.player.id}`;

    const buttonGroup = document.createElement('div');
    buttonGroup.className = PlayerCardClassnames.buttonGroup;

    const viewButton = Button({
      text: PlayerCardText.viewButton,
      className: PlayerCardClassnames.viewButton,
      onClick: () => {
        try {
          this.router.navigate(`/players/${this.player.id}`);
        } catch (error) {
          console.error('Error navigating to player detail:', error);
          window.location.href = `/players/${this.player.id}`;
        }
      }
    });

    const editButton = Button({
      text: PlayerCardText.editButton,
      className: PlayerCardClassnames.editButton,
      onClick: () => this.showEditModal()
    });

    const deleteButton = Button({
      text: PlayerCardText.deleteButton,
      className: PlayerCardClassnames.deleteButton,
      onClick: () => this.showDeleteModal()
    });

    buttonGroup.appendChild(viewButton);
    buttonGroup.appendChild(editButton);
    buttonGroup.appendChild(deleteButton);

    content.appendChild(header);
    content.appendChild(idText);
    content.appendChild(buttonGroup);

    this.element.appendChild(content);

    return this.element;
  }

  private showDeleteModal(): void {
    const modal = document.createElement('div');
    modal.className = DeleteModalClassnames.overlay;

    const modalContent = document.createElement('div');
    modalContent.className = DeleteModalClassnames.content;

    const modalHeader = document.createElement('div');
    modalHeader.className = DeleteModalClassnames.header;

    const modalTitle = document.createElement('h3');
    modalTitle.className = DeleteModalClassnames.title;
    modalTitle.textContent = DeleteModalText.title;

    const closeButton = document.createElement('button');
    closeButton.className = DeleteModalClassnames.closeButton;
    closeButton.innerHTML = PlayerCardIcons.close;
    closeButton.addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    modalHeader.appendChild(modalTitle);
    modalHeader.appendChild(closeButton);

    const messageContainer = document.createElement('div');
    messageContainer.className = DeleteModalClassnames.messageContainer;

    const warningIcon = document.createElement('div');
    warningIcon.className = DeleteModalClassnames.warningIcon;
    warningIcon.innerHTML = PlayerCardIcons.warning;

    const message = document.createElement('p');
    message.className = DeleteModalClassnames.message;
    message.textContent = `${DeleteModalText.confirmMessage} ${this.player.alias}? ${DeleteModalText.warningMessage}`;

    messageContainer.appendChild(warningIcon);
    messageContainer.appendChild(message);

    const buttonGroup = document.createElement('div');
    buttonGroup.className = DeleteModalClassnames.buttonGroup;

    const cancelButton = Button({
      text: DeleteModalText.cancelButton,
      type: 'button',
      className: DeleteModalClassnames.cancelButton,
      onClick: () => {
        document.body.removeChild(modal);
      }
    });

    const deleteModalButton = Button({
      text: DeleteModalText.deleteButton,
      type: 'button',
      className: DeleteModalClassnames.deleteButton,
      onClick: () => {
        void (async () => {
          try {
            const success = await api.deletePlayer(this.player.id);
            if (success) {
              document.body.removeChild(modal);
              await this.refreshCallback();
            } else {
              alert(DeleteModalText.errorDefault);
            }
          } catch (error) {
            alert(DeleteModalText.errorGeneric);
            console.error(error);
          }
        })();
      }
    });

    buttonGroup.appendChild(cancelButton);
    buttonGroup.appendChild(deleteModalButton);

    modalContent.appendChild(modalHeader);
    modalContent.appendChild(messageContainer);
    modalContent.appendChild(buttonGroup);

    modal.appendChild(modalContent);
    document.body.appendChild(modal);
  }

  private showEditModal(): void {
    const modal = document.createElement('div');
    modal.className = EditModalClassnames.overlay;

    const modalContent = document.createElement('div');
    modalContent.className = EditModalClassnames.content;

    const modalHeader = document.createElement('div');
    modalHeader.className = EditModalClassnames.header;

    const modalTitle = document.createElement('h3');
    modalTitle.className = EditModalClassnames.title;
    modalTitle.textContent = `${EditModalText.titlePrefix}${this.player.alias}`;

    const closeButton = document.createElement('button');
    closeButton.className = EditModalClassnames.closeButton;
    closeButton.innerHTML = PlayerCardIcons.close;
    closeButton.addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    modalHeader.appendChild(modalTitle);
    modalHeader.appendChild(closeButton);

    const form = document.createElement('form');
    form.className = EditModalClassnames.form;

    const aliasGroup = document.createElement('div');

    const aliasLabel = document.createElement('label');
    aliasLabel.htmlFor = PlayerCardConfig.editInputId;
    aliasLabel.className = EditModalClassnames.label;
    aliasLabel.textContent = EditModalText.aliasLabel;

    const aliasInput = document.createElement('input');
    aliasInput.type = 'text';
    aliasInput.id = PlayerCardConfig.editInputId;
    aliasInput.name = PlayerCardConfig.editInputName;
    aliasInput.className = EditModalClassnames.input;
    aliasInput.value = this.player.alias;
    aliasInput.required = true;
    aliasInput.pattern = PlayerCardConfig.validationPattern;

    aliasGroup.appendChild(aliasLabel);
    aliasGroup.appendChild(aliasInput);

    const twoFAGroup = document.createElement('div');
    twoFAGroup.className = EditModalClassnames.twoFaGroup;

    const twoFACheckbox = document.createElement('input');
    twoFACheckbox.type = 'checkbox';
    twoFACheckbox.id = PlayerCardConfig.twoFaInputId;
    twoFACheckbox.name = PlayerCardConfig.twoFaInputName;
    twoFACheckbox.className = EditModalClassnames.checkbox;
    twoFACheckbox.checked = this.player.isTwoFactorEnabled;

    const twoFALabel = document.createElement('label');
    twoFALabel.htmlFor = PlayerCardConfig.twoFaInputId;
    twoFALabel.className = EditModalClassnames.label;
    twoFALabel.textContent = EditModalText.twoFaLabel;

    twoFAGroup.appendChild(twoFACheckbox);
    twoFAGroup.appendChild(twoFALabel);

    const buttonGroup = document.createElement('div');
    buttonGroup.className = EditModalClassnames.buttonGroup;

    const cancelButton = Button({
      text: EditModalText.cancelButton,
      type: 'button',
      className: EditModalClassnames.cancelButton,
      onClick: () => {
        document.body.removeChild(modal);
      }
    });

    const saveButton = Button({
      text: EditModalText.saveButton,
      type: 'submit',
      className: EditModalClassnames.saveButton,
      onClick: e => {
        e.preventDefault();
        void (async () => {
          const formData = new FormData(form);
          const updatedPlayer = {
            alias: formData.get(PlayerCardConfig.editInputName) as string,
            isTwoFactorEnabled: formData.has(PlayerCardConfig.twoFaInputName),
          };
          try {
            const result = await api.updatePlayer(this.player.id, updatedPlayer);
            if (result) {
              document.body.removeChild(modal);
              await this.refreshCallback();
            } else {
              alert(EditModalText.errorDefault);
            }
          } catch (error) {
            alert(EditModalText.errorGeneric);
            console.error(error);
          }
        })();
      }
    });

    buttonGroup.appendChild(cancelButton);
    buttonGroup.appendChild(saveButton);

    form.appendChild(aliasGroup);
    form.appendChild(twoFAGroup);
    form.appendChild(buttonGroup);

    modalContent.appendChild(modalHeader);
    modalContent.appendChild(form);

    modal.appendChild(modalContent);
    document.body.appendChild(modal);
  }

  destroy(): void {}
}
