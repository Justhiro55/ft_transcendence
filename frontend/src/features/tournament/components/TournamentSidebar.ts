import { Text } from '@shared/components/Text.js';
import { Card } from '@shared/components/Card.js';
import { Button } from '@shared/components/Button.js';

interface Player {
  id: number;
  alias: string;
  userId?: number;
}

interface TournamentInfo {
  id: number;
  name: string;
  status: string;
  currentRound: number;
  winnerId?: number;
  createdAt: string;
  updatedAt: string;
  players?: Player[];
}

export class TournamentSidebar {
  private tournament: TournamentInfo;
  private readonly validTournamentSizes = [2, 4, 8, 16];
  private onPlayerRegister: (alias: string) => Promise<void>;
  private onPlayerRemove: (player: Player) => Promise<void>;
  private onTournamentStart: () => Promise<void>;
  private onNavigateBack: () => void;
  private currentSidebarElement: HTMLElement | null = null;
  private playersSection: HTMLElement | null = null;

  constructor(
    tournament: TournamentInfo,
    handlers: {
      onPlayerRegister: (alias: string) => Promise<void>;
      onPlayerRemove: (player: Player) => Promise<void>;
      onTournamentStart: () => Promise<void>;
      onNavigateBack: () => void;
    }
  ) {
    this.tournament = tournament;
    this.onPlayerRegister = handlers.onPlayerRegister;
    this.onPlayerRemove = handlers.onPlayerRemove;
    this.onTournamentStart = handlers.onTournamentStart;
    this.onNavigateBack = handlers.onNavigateBack;
  }

  updateTournament(tournament: TournamentInfo): void {
    this.tournament = tournament;

    // 🔄 플레이어 섹션만 업데이트
    if (this.playersSection && this.currentSidebarElement) {
      const newPlayersSection = this.renderTournamentPlayersSection();
      this.currentSidebarElement.replaceChild(newPlayersSection, this.playersSection);
      this.playersSection = newPlayersSection;

      // 플레이어 등록 섹션도 업데이트 (16명 미만일 때만 표시)
      this.updateRegisterSection();
    }
  }

  private updateRegisterSection(): void {
    if (!this.currentSidebarElement) return;

    // 기존 등록 섹션 제거
    const existingRegisterSection = this.currentSidebarElement.querySelector('.register-section');
    if (existingRegisterSection) {
      existingRegisterSection.remove();
    }

    // 새 등록 섹션 추가 (조건에 맞으면)
    if (this.tournament.status === 'registration') {
      const currentPlayerCount = this.tournament?.players?.length || 0;
      if (currentPlayerCount < 16) {
        const registerPlayerSection = this.renderRegisterPlayerSection();
        this.currentSidebarElement.appendChild(registerPlayerSection);
      }
    }
  }

  render(): HTMLElement {
    const sidebar = document.createElement('div');
    sidebar.className = 'w-80 bg-[#232946] bg-opacity-90 border-r border-gray-200 p-6 overflow-y-auto text-gray-100';

    // 현재 사이드바 엘리먼트 참조 저장
    this.currentSidebarElement = sidebar;

    const backButton = Button({
      text: '← Back to Tournaments',
      className: 'mb-4 text-white hover:text-blue-300 flex items-center',
      onClick: this.onNavigateBack
    });

    const tournamentInfo = Card({
      className: 'mb-6 p-4 bg-white rounded-lg border border-gray-200 text-gray-800 shadow-md',
      content: (() => {
        const container = document.createElement('div');
        container.appendChild(Text({ as: 'h2', className: 'text-xl font-bold mb-2', children: this.tournament.name }));
        const statusRow = document.createElement('div');
        statusRow.className = 'flex items-center gap-2 mb-2';
        const statusBadge = document.createElement('span');
        statusBadge.className = `px-2 py-1 rounded-full text-xs font-medium ${this.getStatusBadgeClass(this.tournament.status)}`;
        statusBadge.textContent = this.getStatusText(this.tournament.status);
        statusRow.appendChild(statusBadge);
        container.appendChild(statusRow);
        container.appendChild(Text({ as: 'p', className: 'text-gray-600 text-sm', children: `Round: ${this.tournament.currentRound || 'Not started'}` }));
        return container;
      })()
    });

    this.playersSection = this.renderTournamentPlayersSection();

    sidebar.appendChild(backButton);
    sidebar.appendChild(tournamentInfo);
    sidebar.appendChild(this.playersSection);

    if (this.tournament.status === 'registration') {
      const currentPlayerCount = this.tournament?.players?.length || 0;
      if (currentPlayerCount < 16) {
        const registerPlayerSection = this.renderRegisterPlayerSection();
        sidebar.appendChild(registerPlayerSection);
      }
    }

    return sidebar;
  }

  private renderTournamentPlayersSection(): HTMLElement {
    const players = this.tournament?.players || [];
    const section = Card({
      className: 'mb-6',
      content: (() => {
        const container = document.createElement('div');
        container.appendChild(Text({ as: 'h3', className: 'text-lg font-semibold mb-3 text-white', children: `Players (${players.length})` }));
        if (players.length === 0) {
          const emptyMessage = Text({ as: 'p', className: 'text-gray-700 text-sm bg-white rounded-lg p-3 border border-gray-200 shadow-sm', children: 'No players registered yet.' });
          container.appendChild(emptyMessage);
        } else {
          const playersContainer = document.createElement('div');
          playersContainer.className = 'flex flex-col gap-2';
          players.forEach(player => {
            const playerCard = this.renderTournamentPlayerCard(player);
            playersContainer.appendChild(playerCard);
          });
          container.appendChild(playersContainer);
        }
        if (this.tournament?.status === 'registration') {
          container.appendChild(this.renderTournamentSizeValidation(players.length));
        }
        return container;
      })()
    });
    return section;
  }

  private renderTournamentPlayerCard(player: Player): HTMLElement {
    const card = document.createElement('div');
    card.className = 'flex justify-between items-center p-2 bg-white rounded-lg border border-gray-200 text-gray-800 shadow-md';

    const playerInfo = document.createElement('div');
    playerInfo.className = 'flex items-center';

    const playerInitial = document.createElement('div');
    playerInitial.className = 'w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold mr-3';
    playerInitial.textContent = player.alias.charAt(0).toUpperCase();

    const playerName = document.createElement('span');
    playerName.className = 'font-medium';
    playerName.textContent = player.alias;

    playerInfo.appendChild(playerInitial);
    playerInfo.appendChild(playerName);

    if (this.tournament?.status === 'registration') {
      const removeButton = document.createElement('button');
      removeButton.className = 'text-red-600 hover:text-red-800 text-sm';
      removeButton.textContent = 'Remove';
      removeButton.addEventListener('click', () => void this.onPlayerRemove(player));
      card.appendChild(playerInfo);
      card.appendChild(removeButton);
    } else {
      card.appendChild(playerInfo);
    }

    return card;
  }

  private renderRegisterPlayerSection(): HTMLElement {
    const section = Card({
      className: 'p-4 bg-white rounded-lg border border-gray-200 text-gray-800 shadow-md mt-6 register-section',
      content: (() => {
        const container = document.createElement('div');
        container.appendChild(Text({ as: 'h4', className: 'text-md font-semibold mb-3', children: 'Register New Player' }));
        const inputGroup = document.createElement('div');
        inputGroup.className = 'space-y-3';
        const aliasInput = document.createElement('input');
        aliasInput.type = 'text';
        aliasInput.placeholder = 'Player alias';
        aliasInput.className = 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800';
        const registerButton = Button({
          text: 'Register Player',
          className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors',
          onClick: () => {
            const alias = aliasInput.value.trim();
            if (alias) {
              void this.onPlayerRegister(alias);
              aliasInput.value = '';
            }
          }
        });
        aliasInput.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') {
            const alias = aliasInput.value.trim();
            if (alias) {
              void this.onPlayerRegister(alias);
              aliasInput.value = '';
            }
          }
        });
        inputGroup.appendChild(aliasInput);
        inputGroup.appendChild(registerButton);
        container.appendChild(inputGroup);
        return container;
      })()
    });
    return section;
  }

  private renderTournamentSizeValidation(playerCount: number): HTMLElement {
    const container = document.createElement('div');
    const isValid = this.isValidTournamentSize(playerCount);
    const nextSize = this.getNextValidSize(playerCount);

    const infoSection = document.createElement('div');
    infoSection.className = 'p-3 rounded-lg mt-4 bg-white border border-gray-200 shadow-sm';

    const validationMessage = document.createElement('div');
    validationMessage.className = 'text-sm text-center font-medium';

    if (playerCount === 0) {
      validationMessage.textContent = `Valid tournament sizes: ${this.validTournamentSizes.join(', ')} players`;
      validationMessage.className += ' text-gray-700';
    } else if (isValid) {
      validationMessage.textContent = `✓ Ready to start tournament with ${playerCount} players`;
      validationMessage.className += ' text-green-800 bg-green-100 px-2 py-1 rounded-md inline-block';
    } else {
      const remaining = nextSize ? nextSize - playerCount : 0;
      validationMessage.textContent = `✗ Needs ${remaining} more player(s) for the next size (${nextSize}). Valid sizes: 2, 4, 8, 16.`;
      validationMessage.className += ' text-yellow-800 bg-yellow-100 px-2 py-1 rounded-md';
    }

    infoSection.appendChild(validationMessage);

    if (this.tournament?.status === 'registration') {
      const startButton = document.createElement('button');
      startButton.className = 'start-tournament-btn mt-3 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
      startButton.textContent = `Start Tournament (${playerCount} players)`;
      startButton.addEventListener('click', () => void this.onTournamentStart());
      container.appendChild(infoSection);
      container.appendChild(startButton);
    }

    return container;
  }

  private isValidTournamentSize(playerCount: number): boolean {
    return this.validTournamentSizes.includes(playerCount);
  }

  private getNextValidSize(currentCount: number): number | null {
    return this.validTournamentSizes.find(size => size > currentCount) || null;
  }

  private getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'registration': return 'bg-yellow-100 text-yellow-800';
      case 'ongoing': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  private getStatusText(status: string): string {
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  destroy(): void {

  }
}
