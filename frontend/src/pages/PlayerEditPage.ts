import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { api } from '../utils/api';
import { Router } from '../utils/router';

interface Player {
  id: number;
  alias: string;
  isTwoFactorEnabled: boolean;
}

export class PlayerEditPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private player: Player | null = null;
  private playerId: number;
  private router: Router;

  constructor(params: Record<string, string> = {}) {
    console.log('PlayerEditPage constructor called with params:', params);
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';

    this.header = new Header();
    this.footer = new Footer();
    this.router = Router.getInstance();

    this.playerId = parseInt(params.id || '0', 10);
    console.log('Parsed player ID for edit:', this.playerId);
  }

  async render(): Promise<HTMLElement> {
    console.log('PlayerEditPage render method called');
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
        console.log(
          'Attempting to fetch player with ID for edit:',
          this.playerId
        );
        this.player = await api.getPlayerById(this.playerId);
        console.log('Player data received for edit:', this.player);

        if (!this.player) {
          console.error('Player not found for edit ID:', this.playerId);
          main.appendChild(this.renderError('Player not found'));
        } else {
          console.log('Rendering player edit form');
          main.appendChild(this.renderEditForm());
        }
      } catch (error) {
        console.error('Error loading player for edit:', error);
        main.appendChild(this.renderError('Failed to load player data'));
      }

      this.element.appendChild(main);
      this.element.appendChild(this.footer.render());

      return this.element;
    } catch (error) {
      console.error('Critical error in PlayerEditPage render:', error);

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
    backButton.textContent = 'Back to Player';
    backButton.addEventListener('click', () => {
      this.router.navigateTo(`/players/${this.playerId}`);
    });

    container.appendChild(errorTitle);
    container.appendChild(errorMessage);
    container.appendChild(backButton);

    return container;
  }

  private renderEditForm(): HTMLElement {
    if (!this.player) {
      console.error('Player is null in renderEditForm');
      return document.createElement('div');
    }

    try {
      const container = document.createElement('div');
      container.className = 'bg-white rounded-lg shadow-md p-6';

      const title = document.createElement('h1');
      title.className = 'text-3xl font-bold mb-6';
      title.textContent = `Edit Player: ${this.player.alias}`;

      const form = document.createElement('form');
      form.className = 'space-y-6';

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
      aliasInput.value = this.player.alias;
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
      twoFACheckbox.checked = this.player.isTwoFactorEnabled;

      const twoFALabel = document.createElement('label');
      twoFALabel.htmlFor = 'player-2fa';
      twoFALabel.className = 'block text-sm text-gray-700';
      twoFALabel.textContent = 'Enable Two-Factor Authentication';

      twoFAGroup.appendChild(twoFACheckbox);
      twoFAGroup.appendChild(twoFALabel);

      const buttonGroup = document.createElement('div');
      buttonGroup.className =
        'flex justify-between mt-6 pt-4 border-t border-gray-200';

      const cancelButton = document.createElement('button');
      cancelButton.type = 'button';
      cancelButton.className =
        'bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500';
      cancelButton.textContent = 'Cancel';
      cancelButton.addEventListener('click', () => {
        this.router.navigateTo(`/players/${this.player?.id}`);
      });

      const saveButton = document.createElement('button');
      saveButton.type = 'submit';
      saveButton.className =
        'ml-3 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500';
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
          console.log('Updating player with ID:', this.playerId, updatedPlayer);
          const result = await api.updatePlayer(this.playerId, updatedPlayer);

          if (result) {
            console.log('Player updated successfully:', result);
            this.router.navigateTo(`/players/${this.playerId}`);
          } else {
            console.error('Failed to update player');
            alert('Failed to update player. Please try again.');
          }
        } catch (error) {
          console.error('Error updating player:', error);
          alert(
            'An error occurred while updating the player. Please try again.'
          );
        }
      });

      container.appendChild(title);
      container.appendChild(form);

      return container;
    } catch (error) {
      console.error('Error rendering edit form:', error);

      const errorContainer = document.createElement('div');
      errorContainer.className = 'bg-red-100 text-red-800 p-4 rounded';
      errorContainer.textContent = 'Error displaying edit form';
      return errorContainer;
    }
  }

  navigateTo(path: string): void {
    console.log('Navigating to:', path);
    try {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new CustomEvent('app:navigation'));
    } catch (error) {
      console.error('Navigation error:', error);
    }
  }

  destroy(): void {
    console.log('PlayerEditPage destroy method called');
  }
}
