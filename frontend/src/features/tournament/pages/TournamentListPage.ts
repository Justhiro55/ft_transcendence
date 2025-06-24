import { Header, Footer, Text, Container } from '@shared/components/index.js';
import { TournamentList } from '../components/TournamentList.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import { tournamentStore } from '../store/TournamentStore.js';
import type { TournamentState } from '../types/index.js';
import {
  TournamentListPageText,
  TournamentListPageClassnames
} from '../constants/index.js';

export class TournamentListPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private tournamentList: TournamentList;
  private tournamentListContainer: HTMLElement;
  private isInitialized: boolean = false;
  private notificationStore: NotificationStore;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = TournamentListPageClassnames.pageContainer;
    this.header = new Header();
    this.footer = new Footer();
    this.tournamentList = new TournamentList();
    this.tournamentListContainer = Container({
      children: []
    });
    this.notificationStore = NotificationStore.getInstance();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());
    const main = document.createElement('main');
    main.className = TournamentListPageClassnames.main;

    const headerSection = document.createElement('div');
    headerSection.className = TournamentListPageClassnames.headerSection;

    const pageTitle = Text({
      as: 'h1',
      className: TournamentListPageClassnames.pageTitle,
      children: TournamentListPageText.pageTitle
    });

    const addButton = document.createElement('button');
    addButton.className = TournamentListPageClassnames.createButton;
    addButton.textContent = TournamentListPageText.createButton;
    addButton.addEventListener('click', () => this.showCreateTournamentModal());

    headerSection.appendChild(pageTitle);
    headerSection.appendChild(addButton);
    main.appendChild(headerSection);
    main.appendChild(this.renderTournamentListOrganism());
    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    if (!this.isInitialized) {
      this.setupEventListeners();
      this.isInitialized = true;
    }

    return this.element;
  }

  private setupEventListeners(): void {
      this.tournamentList.setContainer(this.tournamentListContainer);
      this.tournamentList.setDeleteHandler((tournamentId: number, tournamentName: string) => {
        this.showDeleteTournamentModal(tournamentId, tournamentName);
      });
      this.tournamentList.setupEventListeners();
  }

  private renderTournamentListOrganism(): HTMLElement {
    this.tournamentListContainer.innerHTML = '';
    const renderedList = this.tournamentList.render();
    this.tournamentListContainer.appendChild(renderedList);

    return this.tournamentListContainer;
  }

  async initialize(): Promise<HTMLElement> {
    // Subscribe to store state changes
    this.unsubscribe = tournamentStore.subscribe((state: TournamentState) => this.updateTournamentList(state));

    // Load tournaments using store action
    await tournamentStore.loadTournaments();

    return this.render();
  }

  private updateTournamentList(state: TournamentState): void {
    // Update the TournamentList component with new data
    this.tournamentList.tournaments = state.tournaments;

    // Re-render the tournament list
    this.tournamentListContainer.innerHTML = '';
    const renderedList = this.tournamentList.render();
    this.tournamentListContainer.appendChild(renderedList);
  }

  destroy(): void {
    this.tournamentList.destroy();
    this.isInitialized = false;

    // Unsubscribe from store
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }

    // Reset store list state when leaving page
    tournamentStore.resetListState();
  }

  private showCreateTournamentModal(): void {
    const modal = document.createElement('div');
    modal.className = TournamentListPageClassnames.modal.overlay;

    const closeModal = () => {
      document.body.removeChild(modal);
      document.removeEventListener('keydown', handleKeyDown);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    const modalContent = document.createElement('div');
    modalContent.className = 'bg-white rounded-lg p-6 max-w-md mx-4 shadow-md border border-gray-200 text-gray-800';

    const title = document.createElement('h3');
    title.className = 'text-xl font-bold mb-4 text-gray-800';
    title.textContent = 'Create New Tournament';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.placeholder = 'Tournament name';
    nameInput.className = 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4';

    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'flex gap-4 justify-end';

    const cancelButton = document.createElement('button');
    cancelButton.className = 'bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors';
    cancelButton.textContent = 'Cancel';
    cancelButton.addEventListener('click', closeModal);

    const createButton = document.createElement('button');
    createButton.className = 'bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition-colors';
    createButton.textContent = 'Create';
    createButton.addEventListener('click', () => {
      const name = nameInput.value.trim();
      if (name) {
        void this.createTournament(name);
        closeModal();
      }
    });

    nameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const name = nameInput.value.trim();
        if (name) {
          void this.createTournament(name);
          closeModal();
        }
      }
    });

    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(createButton);
    modalContent.appendChild(title);
    modalContent.appendChild(nameInput);
    modalContent.appendChild(buttonContainer);
    modal.appendChild(modalContent);

    document.addEventListener('keydown', handleKeyDown);
    document.body.appendChild(modal);
    nameInput.focus();
  }

  private async createTournament(name: string): Promise<void> {
    // Use store action instead of direct API call
    await tournamentStore.createTournament(name);
  }

  showDeleteTournamentModal(tournamentId: number, tournamentName: string): void {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';

    const closeModal = () => {
      document.body.removeChild(modal);
      document.removeEventListener('keydown', handleKeyDown);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    const modalContent = document.createElement('div');
    modalContent.className = 'bg-white rounded-lg p-6 max-w-md mx-4 shadow-md border border-gray-200 text-gray-800';

    const title = document.createElement('h3');
    title.className = 'text-xl font-bold mb-4 text-gray-800';
    title.textContent = 'Delete Tournament';

    const message = document.createElement('p');
    message.className = 'text-gray-600 mb-6';
    message.textContent = `Are you sure you want to delete "${tournamentName}"?`;

    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'flex gap-4 justify-end';

    const cancelButton = document.createElement('button');
    cancelButton.className = 'bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors';
    cancelButton.textContent = 'Cancel';
    cancelButton.addEventListener('click', closeModal);

    const deleteButton = document.createElement('button');
    deleteButton.className = 'bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition-colors';
    deleteButton.textContent = 'OK';
    deleteButton.addEventListener('click', () => {
      void this.deleteTournament(tournamentId, tournamentName);
      closeModal();
    });

    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(deleteButton);
    modalContent.appendChild(title);
    modalContent.appendChild(message);
    modalContent.appendChild(buttonContainer);
    modal.appendChild(modalContent);

    document.addEventListener('keydown', handleKeyDown);
    document.body.appendChild(modal);
    deleteButton.focus();
  }

  private async deleteTournament(tournamentId: number, _tournamentName: string): Promise<void> {
    // Use store action instead of direct API call
    await tournamentStore.deleteTournament(tournamentId);
    }
}
