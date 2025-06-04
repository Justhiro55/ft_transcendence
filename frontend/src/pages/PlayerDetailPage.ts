import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { api } from '../utils/api';

interface Player {
  id: number;
  alias: string;
  isTwoFactorEnabled: boolean;
}

export class PlayerDetailPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private player: Player | null = null;
  private playerId: number;

  constructor(params: Record<string, string> = {}) {
    console.log('PlayerDetailPage constructor called with params:', params);
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';

    this.header = new Header();
    this.footer = new Footer();

    this.playerId = parseInt(params.id || '0', 10);
    console.log('Parsed player ID:', this.playerId);
  }

  async render(): Promise<HTMLElement> {
    console.log('PlayerDetailPage render method called');
    this.element.innerHTML = '';

    try {
      this.element.appendChild(this.header.render());

      const main = document.createElement('main');
      main.className = 'flex-grow container mx-auto px-4 py-8';

      if (!this.playerId || isNaN(this.playerId)) {
        console.error('Invalid player ID:', this.playerId);
        main.appendChild(this.renderError('Invalid player ID'));
        this.element.appendChild(main);
        this.element.appendChild(this.footer.render());
        return this.element;
      }

      try {
        console.log('Attempting to fetch player with ID:', this.playerId);
        this.player = await api.getPlayerById(this.playerId);
        console.log('Player data received:', this.player);

        if (!this.player) {
          console.error('Player not found for ID:', this.playerId);
          main.appendChild(this.renderError('Player not found'));
        } else {
          console.log('Rendering player details');
          main.appendChild(this.renderPlayerDetails());
        }
      } catch (error) {
        console.error('Error loading player:', error);
        main.appendChild(this.renderError('Failed to load player data'));
      }

      this.element.appendChild(main);

      this.element.appendChild(this.footer.render());

      return this.element;
    } catch (error) {
      console.error('Critical error in PlayerDetailPage render:', error);

      const errorElement = document.createElement('div');
      errorElement.className = 'flex flex-col min-h-screen';
      errorElement.innerHTML = `
        <div class="bg-red-100 text-red-800 p-4 m-4 rounded">
          <h2 class="text-lg font-bold">Error Rendering Page</h2>
          <p>${error instanceof Error ? error.message : 'Unknown error occurred'}</p>
          <button class="bg-blue-500 text-white px-4 py-2 mt-2 rounded" id="back-btn">Go Back</button>
        </div>
      `;

      setTimeout(() => {
        document.getElementById('back-btn')?.addEventListener('click', () => {
          window.history.back();
        });
      }, 100);

      return errorElement;
    }
  }

  private renderError(message: string): HTMLElement {
    console.log('Rendering error message:', message);
    const container = document.createElement('div');
    container.className = 'bg-white rounded-lg shadow-md p-6';

    const errorTitle = document.createElement('h2');
    errorTitle.className = 'text-2xl font-bold text-red-600 mb-4';
    errorTitle.textContent = 'Error';

    const errorMessage = document.createElement('p');
    errorMessage.className = 'text-gray-700 mb-6';
    errorMessage.textContent = message;

    const backButton = document.createElement('button');
    backButton.className =
      'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
    backButton.textContent = 'Back to Players';
    backButton.addEventListener('click', () => {
      this.navigateTo('/players');
    });

    container.appendChild(errorTitle);
    container.appendChild(errorMessage);
    container.appendChild(backButton);

    return container;
  }

  private renderPlayerDetails(): HTMLElement {
    if (!this.player) {
      console.error('Player is null in renderPlayerDetails');
      return document.createElement('div');
    }

    try {
      const container = document.createElement('div');
      container.className = 'bg-white rounded-lg shadow-md p-6';

      const header = document.createElement('div');
      header.className = 'flex justify-between items-center mb-6';

      const title = document.createElement('h1');
      title.className = 'text-3xl font-bold';
      title.textContent = this.player.alias;

      const buttons = document.createElement('div');
      buttons.className = 'space-x-4';

      const backButton = document.createElement('button');
      backButton.className =
        'bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-md transition duration-200';
      backButton.textContent = 'Back to List';
      backButton.addEventListener('click', () => {
        this.navigateTo('/players');
      });

      const editButton = document.createElement('button');
      editButton.className =
        'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
      editButton.textContent = 'Edit Player';
      editButton.addEventListener('click', () => {
        this.showEditModal(this.player!);
      });

      const deleteButton = document.createElement('button');
      deleteButton.className =
        'bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
      deleteButton.textContent = 'Delete Player';
      deleteButton.addEventListener('click', () => {
        this.showDeleteModal(this.player!);
      });

      buttons.appendChild(backButton);
      buttons.appendChild(editButton);
      buttons.appendChild(deleteButton);

      header.appendChild(title);
      header.appendChild(buttons);

      const details = document.createElement('div');
      details.className = 'space-y-4';

      const idRow = document.createElement('div');
      idRow.className = 'flex border-b border-gray-200 py-3';

      const idLabel = document.createElement('div');
      idLabel.className = 'w-1/3 font-semibold text-gray-700';
      idLabel.textContent = 'Player ID';

      const idValue = document.createElement('div');
      idValue.className = 'w-2/3 text-gray-900';
      idValue.textContent = String(this.player.id);

      idRow.appendChild(idLabel);
      idRow.appendChild(idValue);

      const aliasRow = document.createElement('div');
      aliasRow.className = 'flex border-b border-gray-200 py-3';

      const aliasLabel = document.createElement('div');
      aliasLabel.className = 'w-1/3 font-semibold text-gray-700';
      aliasLabel.textContent = 'Alias';

      const aliasValue = document.createElement('div');
      aliasValue.className = 'w-2/3 text-gray-900';
      aliasValue.textContent = this.player.alias;

      aliasRow.appendChild(aliasLabel);
      aliasRow.appendChild(aliasValue);

      const twoFARow = document.createElement('div');
      twoFARow.className = 'flex border-b border-gray-200 py-3';

      const twoFALabel = document.createElement('div');
      twoFALabel.className = 'w-1/3 font-semibold text-gray-700';
      twoFALabel.textContent = 'Two-Factor Authentication';

      const twoFAValue = document.createElement('div');
      twoFAValue.className = 'w-2/3';

      const twoFABadge = document.createElement('span');
      twoFABadge.className = `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        this.player.isTwoFactorEnabled
          ? 'bg-green-100 text-green-800'
          : 'bg-red-100 text-red-800'
      }`;
      twoFABadge.textContent = this.player.isTwoFactorEnabled
        ? 'Enabled'
        : 'Disabled';

      twoFAValue.appendChild(twoFABadge);
      twoFARow.appendChild(twoFALabel);
      twoFARow.appendChild(twoFAValue);

      details.appendChild(idRow);
      details.appendChild(aliasRow);
      details.appendChild(twoFARow);

      container.appendChild(header);
      container.appendChild(details);

      return container;
    } catch (error) {
      console.error('Error rendering player details:', error);

      const errorContainer = document.createElement('div');
      errorContainer.className = 'bg-red-100 text-red-800 p-4 rounded';
      errorContainer.textContent = 'Error displaying player details';
      return errorContainer;
    }
  }

  private showEditModal(player: Player): void {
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
    modalTitle.textContent = `Edit Player: ${player.alias}`;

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
    aliasGroup.className = 'space-y-1';

    const aliasLabel = document.createElement('label');
    aliasLabel.htmlFor = 'player-alias';
    aliasLabel.className = 'block text-sm font-medium text-gray-700';
    aliasLabel.textContent = 'Player Alias';

    const aliasInput = document.createElement('input');
    aliasInput.type = 'text';
    aliasInput.id = 'player-alias';
    aliasInput.name = 'alias';
    aliasInput.className =
      'mt-1 block w-full shadow-sm sm:text-sm rounded-md p-2 border border-gray-300 focus:ring-blue-500 focus:border-blue-500';
    aliasInput.value = player.alias;
    aliasInput.required = true;
    aliasInput.minLength = 3;
    aliasInput.maxLength = 20;

    aliasGroup.appendChild(aliasLabel);
    aliasGroup.appendChild(aliasInput);

    const twoFAGroup = document.createElement('div');
    twoFAGroup.className = 'flex items-center space-x-2';

    const twoFACheckbox = document.createElement('input');
    twoFACheckbox.type = 'checkbox';
    twoFACheckbox.id = 'player-2fa';
    twoFACheckbox.name = 'isTwoFactorEnabled';
    twoFACheckbox.className =
      'h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded';
    twoFACheckbox.checked = player.isTwoFactorEnabled;

    const twoFALabel = document.createElement('label');
    twoFALabel.htmlFor = 'player-2fa';
    twoFALabel.className = 'block text-sm text-gray-700';
    twoFALabel.textContent = 'Enable Two-Factor Authentication';

    twoFAGroup.appendChild(twoFACheckbox);
    twoFAGroup.appendChild(twoFALabel);

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'flex justify-end space-x-3 mt-6';

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className =
      'bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500';
    cancelButton.textContent = 'Cancel';
    cancelButton.addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    const saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.className =
      'inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500';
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
        isTwoFactorEnabled: formData.has('isTwoFactorEnabled'),
      };

      try {
        console.log('Updating player with ID:', player.id, updatedPlayer);
        const result = await api.updatePlayer(player.id, updatedPlayer);

        if (result) {
          console.log('Player updated successfully:', result);
          document.body.removeChild(modal);
          this.navigateTo(`/players/${player.id}`);
        } else {
          console.error('Failed to update player');
          alert('Failed to update player. Please try again.');
        }
      } catch (error) {
        console.error('Error updating player:', error);
        alert('An error occurred while updating the player. Please try again.');
      }
    });

    modalContent.appendChild(modalHeader);
    modalContent.appendChild(form);

    modal.appendChild(modalContent);
    document.body.appendChild(modal);
  }

  private showDeleteModal(player: Player): void {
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
    message.textContent = `Are you sure you want to delete ${player.alias}? This action cannot be undone.`;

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
        const success = await api.deletePlayer(player.id);

        if (success) {
          document.body.removeChild(modal);
          this.navigateTo('/players');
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

  private navigateTo(path: string): void {
    console.log('Navigating to:', path);
    try {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new CustomEvent('app:navigation'));
    } catch (error) {
      console.error('Navigation error:', error);
    }
  }

  destroy(): void {
    console.log('PlayerDetailPage destroy method called');
  }
}
