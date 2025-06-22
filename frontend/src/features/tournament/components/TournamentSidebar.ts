import { Text, Card, Button } from '@shared/components/index.js';
import {
  TournamentSidebarText,
  TournamentSidebarClassnames,
  TournamentSidebarConfig,
  StatusBadgeClasses,
  StatusTexts
} from '../constants/TournamentSidebarConstants.js';
import type { Player, TournamentInfo } from '../types/index.js';

export class TournamentSidebar {
  private tournament: TournamentInfo;
  private readonly validTournamentSizes = TournamentSidebarConfig.validTournamentSizes;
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

    if (this.playersSection && this.currentSidebarElement) {
      const newPlayersSection = this.renderTournamentPlayersSection();
      this.currentSidebarElement.replaceChild(newPlayersSection, this.playersSection);
      this.playersSection = newPlayersSection;

      this.updateRegisterSection();
    }
  }

  private updateRegisterSection(): void {
    if (!this.currentSidebarElement) return;

    const existingRegisterSection = this.currentSidebarElement.querySelector('.register-section');
    if (existingRegisterSection) {
      existingRegisterSection.remove();
    }

    if (this.tournament.status === 'registration') {
      const currentPlayerCount = this.tournament?.players?.length || 0;
      if (currentPlayerCount < TournamentSidebarConfig.maxPlayers) {
        const registerPlayerSection = this.renderRegisterPlayerSection();
        this.currentSidebarElement.appendChild(registerPlayerSection);
      }
    }
  }

  render(): HTMLElement {
    const sidebar = document.createElement('div');
    sidebar.className = TournamentSidebarClassnames.sidebar;

    this.currentSidebarElement = sidebar;

    const backButton = Button({
      text: TournamentSidebarText.backToTournaments,
      className: TournamentSidebarClassnames.backButton,
      onClick: this.onNavigateBack
    });

    const tournamentInfo = Card({
      className: TournamentSidebarClassnames.tournamentCard,
      content: (() => {
        const container = document.createElement('div');
        container.appendChild(Text({
          as: 'h2',
          className: TournamentSidebarClassnames.tournamentTitle,
          children: this.tournament.name
        }));

        const statusRow = document.createElement('div');
        statusRow.className = TournamentSidebarClassnames.statusRow;

        const statusBadge = document.createElement('span');
        statusBadge.className = `${TournamentSidebarClassnames.statusBadge} ${this.getStatusBadgeClass(this.tournament.status)}`;
        statusBadge.textContent = this.getStatusText(this.tournament.status);
        statusRow.appendChild(statusBadge);
        container.appendChild(statusRow);

        container.appendChild(Text({
          as: 'p',
          className: TournamentSidebarClassnames.roundText,
          children: `${TournamentSidebarText.roundPrefix}${this.tournament.currentRound || TournamentSidebarText.notStarted}`
        }));

        return container;
      })()
    });

    this.playersSection = this.renderTournamentPlayersSection();

    sidebar.appendChild(backButton);
    sidebar.appendChild(tournamentInfo);
    sidebar.appendChild(this.playersSection);

    if (this.tournament.status === 'registration') {
      const currentPlayerCount = this.tournament?.players?.length || 0;
      if (currentPlayerCount < TournamentSidebarConfig.maxPlayers) {
        const registerPlayerSection = this.renderRegisterPlayerSection();
        sidebar.appendChild(registerPlayerSection);
      }
    }

    return sidebar;
  }

  private renderTournamentPlayersSection(): HTMLElement {
    const players = this.tournament?.players || [];
    const section = Card({
      className: TournamentSidebarClassnames.playersSection,
      content: (() => {
        const container = document.createElement('div');
        container.appendChild(Text({
          as: 'h3',
          className: TournamentSidebarClassnames.playersTitle,
          children: `${TournamentSidebarText.playersTitle} (${players.length})`
        }));

        if (players.length === 0) {
          const emptyMessage = Text({
            as: 'p',
            className: TournamentSidebarClassnames.emptyMessage,
            children: TournamentSidebarText.noPlayersMessage
          });
          container.appendChild(emptyMessage);
        } else {
          const playersContainer = document.createElement('div');
          playersContainer.className = TournamentSidebarClassnames.playersContainer;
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
    card.className = TournamentSidebarClassnames.playerCard;

    const playerInfo = document.createElement('div');
    playerInfo.className = TournamentSidebarClassnames.playerInfo;

    const playerInitial = document.createElement('div');
    playerInitial.className = TournamentSidebarClassnames.playerInitial;
    playerInitial.textContent = player.alias.charAt(0).toUpperCase();

    const playerName = document.createElement('span');
    playerName.className = TournamentSidebarClassnames.playerName;
    playerName.textContent = player.alias;

    playerInfo.appendChild(playerInitial);
    playerInfo.appendChild(playerName);

    if (this.tournament?.status === 'registration') {
      const removeButton = document.createElement('button');
      removeButton.className = TournamentSidebarClassnames.removeButton;
      removeButton.textContent = TournamentSidebarText.removeButton;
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
      className: TournamentSidebarClassnames.registerSection,
      content: (() => {
        const container = document.createElement('div');
        container.appendChild(Text({
          as: 'h4',
          className: TournamentSidebarClassnames.registerTitle,
          children: TournamentSidebarText.registerNewPlayer
        }));

        const inputGroup = document.createElement('div');
        inputGroup.className = TournamentSidebarClassnames.inputGroup;

        const aliasInput = document.createElement('input');
        aliasInput.type = 'text';
        aliasInput.placeholder = TournamentSidebarText.playerAlias;
        aliasInput.className = TournamentSidebarClassnames.aliasInput;

        const registerButton = Button({
          text: TournamentSidebarText.registerPlayer,
          className: TournamentSidebarClassnames.registerButton,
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
      case 'registration':
        return StatusBadgeClasses.registration;
      case 'inProgress':
        return StatusBadgeClasses.inProgress;
      case 'completed':
        return StatusBadgeClasses.completed;
      case 'cancelled':
        return StatusBadgeClasses.cancelled;
      default:
        return StatusBadgeClasses.registration;
    }
  }

  private getStatusText(status: string): string {
    switch (status) {
      case 'registration':
        return StatusTexts.registration;
      case 'inProgress':
        return StatusTexts.inProgress;
      case 'completed':
        return StatusTexts.completed;
      case 'cancelled':
        return StatusTexts.cancelled;
      default:
        return StatusTexts.registration;
    }
  }

  destroy(): void {
    this.currentSidebarElement = null;
    this.playersSection = null;
  }
}
