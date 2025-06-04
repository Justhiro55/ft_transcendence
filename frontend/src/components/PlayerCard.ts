import { api } from '../utils/api';
import { Router } from '../utils/router';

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
    this.element.className =
      'bg-white rounded-lg shadow border border-gray-200 hover:shadow-md transition-shadow duration-200';
    this.player = player;
    this.refreshCallback = refreshCallback;
    this.router = Router.getInstance();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const content = document.createElement('div');
    content.className = 'p-5';

    const header = document.createElement('div');
    header.className = 'flex justify-between items-center mb-4';

    const title = document.createElement('h3');
    title.className = 'text-xl font-bold text-gray-900';
    title.textContent = this.player.alias;

    const badge = document.createElement('span');
    badge.className = `text-xs font-semibold px-2.5 py-0.5 rounded ${
      this.player.isTwoFactorEnabled
        ? 'bg-green-100 text-green-800'
        : 'bg-gray-100 text-gray-800'
    }`;
    badge.textContent = this.player.isTwoFactorEnabled
      ? '2FA Enabled'
      : 'No 2FA';

    header.appendChild(title);
    header.appendChild(badge);

    const idText = document.createElement('p');
    idText.className = 'text-sm text-gray-500 mb-3';
    idText.textContent = `Player ID: ${this.player.id}`;

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'flex justify-between gap-2 mt-4';

    const viewButton = document.createElement('button');
    viewButton.className =
      'px-3 py-1.5 text-xs font-medium text-center text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-300';
    viewButton.textContent = 'View';
    viewButton.addEventListener('click', () => {
      console.log(`Navigating to player detail: ${this.player.id}`);
      try {
        this.router.navigateTo(`/players/${this.player.id}`);
      } catch (error) {
        console.error('Error navigating to player detail:', error);
        window.location.href = `/players/${this.player.id}`;
      }
    });

    const editButton = document.createElement('button');
    editButton.className =
      'px-3 py-1.5 text-xs font-medium text-center text-white bg-green-600 rounded-lg hover:bg-green-700 focus:ring-4 focus:outline-none focus:ring-green-300';
    editButton.textContent = 'Edit';
    editButton.addEventListener('click', () => {
      this.showEditModal();
    });

    const deleteButton = document.createElement('button');
    deleteButton.className =
      'px-3 py-1.5 text-xs font-medium text-center text-white bg-red-600 rounded-lg hover:bg-red-700 focus:ring-4 focus:outline-none focus:ring-red-300';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => {
      this.showDeleteModal();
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
    modal.className =
      'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50';

    const modalContent = document.createElement('div');
    modalContent.className =
      'bg-white rounded-lg shadow-xl p-6 w-full max-w-md';

    const modalHeader = document.createElement('div');
    modalHeader.className = 'flex justify-between items-center mb-4';

    const modalTitle = document.createElement('h3');
    modalTitle.className = 'text-xl font-bold';
    modalTitle.textContent = 'Delete Player';

    const closeButton = document.createElement('button');
    closeButton.className = 'text-gray-500 hover:text-gray-700';
    closeButton.innerHTML =
      '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" fill-rule="evenodd"></path></svg>';
    closeButton.addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    modalHeader.appendChild(modalTitle);
    modalHeader.appendChild(closeButton);

    const messageContainer = document.createElement('div');
    messageContainer.className = 'mb-6';

    const warningIcon = document.createElement('div');
    warningIcon.className =
      'mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4';
    warningIcon.innerHTML =
      '<svg class="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>';

    const message = document.createElement('p');
    message.className = 'text-center text-gray-700';
    message.textContent = `Are you sure you want to delete ${this.player.alias}? This action cannot be undone.`;

    messageContainer.appendChild(warningIcon);
    messageContainer.appendChild(message);

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'flex justify-center space-x-4';

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className =
      'px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500';
    cancelButton.textContent = 'Cancel';
    cancelButton.addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className =
      'px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', async () => {
      try {
        const success = await api.deletePlayer(this.player.id);

        if (success) {
          document.body.removeChild(modal);
          await this.refreshCallback();
        } else {
          alert('Failed to delete player. Please try again.');
        }
      } catch (error) {
        alert('An error occurred while deleting the player.');
        console.error(error);
      }
    });

    buttonGroup.appendChild(cancelButton);
    buttonGroup.appendChild(deleteButton);

    modalContent.appendChild(modalHeader);
    modalContent.appendChild(messageContainer);
    modalContent.appendChild(buttonGroup);

    modal.appendChild(modalContent);
    document.body.appendChild(modal);
  }

  private showEditModal(): void {
    const modal = document.createElement('div');
    modal.className =
      'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50';

    const modalContent = document.createElement('div');
    modalContent.className =
      'bg-white rounded-lg shadow-xl p-6 w-full max-w-md';

    const modalHeader = document.createElement('div');
    modalHeader.className = 'flex justify-between items-center mb-4';

    const modalTitle = document.createElement('h3');
    modalTitle.className = 'text-xl font-bold';
    modalTitle.textContent = `Edit Player: ${this.player.alias}`;

    const closeButton = document.createElement('button');
    closeButton.className = 'text-gray-500 hover:text-gray-700';
    closeButton.innerHTML =
      '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" fill-rule="evenodd"></path></svg>';
    closeButton.addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    modalHeader.appendChild(modalTitle);
    modalHeader.appendChild(closeButton);

    const form = document.createElement('form');
    form.className = 'space-y-4';

    const aliasGroup = document.createElement('div');

    const aliasLabel = document.createElement('label');
    aliasLabel.htmlFor = 'edit-alias';
    aliasLabel.className = 'block text-sm font-medium text-gray-700 mb-1';
    aliasLabel.textContent = 'Player Alias';

    const aliasInput = document.createElement('input');
    aliasInput.type = 'text';
    aliasInput.id = 'edit-alias';
    aliasInput.name = 'alias';
    aliasInput.className =
      'w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 px-4 py-2 border';
    aliasInput.value = this.player.alias;
    aliasInput.required = true;
    aliasInput.pattern = '[a-zA-Z0-9_-]{3,20}';

    aliasGroup.appendChild(aliasLabel);
    aliasGroup.appendChild(aliasInput);

    const twoFAGroup = document.createElement('div');
    twoFAGroup.className = 'flex items-center space-x-2';

    const twoFACheckbox = document.createElement('input');
    twoFACheckbox.type = 'checkbox';
    twoFACheckbox.id = 'edit-2fa';
    twoFACheckbox.name = 'twoFactorEnabled';
    twoFACheckbox.className =
      'h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded';
    twoFACheckbox.checked = this.player.isTwoFactorEnabled;

    const twoFALabel = document.createElement('label');
    twoFALabel.htmlFor = 'edit-2fa';
    twoFALabel.className = 'text-sm font-medium text-gray-700';
    twoFALabel.textContent = 'Enable Two-Factor Authentication';

    twoFAGroup.appendChild(twoFACheckbox);
    twoFAGroup.appendChild(twoFALabel);

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'flex justify-end space-x-3 mt-6';

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className =
      'px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500';
    cancelButton.textContent = 'Cancel';
    cancelButton.addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    const saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.className =
      'px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500';
    saveButton.textContent = 'Save Changes';

    buttonGroup.appendChild(cancelButton);
    buttonGroup.appendChild(saveButton);

    form.appendChild(aliasGroup);
    form.appendChild(twoFAGroup);
    form.appendChild(buttonGroup);

    form.addEventListener('submit', async e => {
      e.preventDefault();

      const formData = new FormData(form);
      const updatedPlayer = {
        alias: formData.get('alias') as string,
        isTwoFactorEnabled: formData.has('twoFactorEnabled'),
      };

      try {
        const result = await api.updatePlayer(this.player.id, updatedPlayer);

        if (result) {
          document.body.removeChild(modal);
          await this.refreshCallback();
        } else {
          alert('Failed to update player. Please try again.');
        }
      } catch (error) {
        alert('An error occurred while updating the player.');
        console.error(error);
      }
    });

    modalContent.appendChild(modalHeader);
    modalContent.appendChild(form);

    modal.appendChild(modalContent);
    document.body.appendChild(modal);
  }

  destroy(): void {}
}
