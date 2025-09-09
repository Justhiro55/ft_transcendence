import { Text, Card, Button, Container } from '@shared/components/index.js';
import { Badge } from '@shared/components/atoms/Badge.js';
import {
  TournamentSidebarText,
  TournamentSidebarClassnames,
  TournamentSidebarConfig,
  getStatusColor,
  getTournamentStatusText,
} from '../constants/index.js';
import type { Player, TournamentInfo } from '../types/index.js';
import { PlayerCard } from './PlayerCard.js';
import { RegisterPlayerForm } from './RegisterPlayerForm.js';
import { TournamentSizeValidation } from './TournamentSizeValidation.js';

export class TournamentSidebar {
  private tournament: TournamentInfo;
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
    const backButton = Button({
      text: TournamentSidebarText.backToTournaments,
      className: TournamentSidebarClassnames.backButton,
      onClick: this.onNavigateBack
    });

    const statusBadge = Badge({
      text: getTournamentStatusText(this.tournament.status),
      color: getStatusColor(this.tournament.status),
      size: 'sm',
    });

    const statusRow = Container({
      className: TournamentSidebarClassnames.statusRow,
      children: [statusBadge] as HTMLElement[]
    });

    const tournamentInfo = Card({
      className: TournamentSidebarClassnames.tournamentCard,
      content: Container({
        children: [
          Text({
            as: 'h2',
            className: TournamentSidebarClassnames.tournamentTitle,
            children: this.tournament.name
          }),
          statusRow,
          Text({
            as: 'p',
            className: TournamentSidebarClassnames.roundText,
            children: `${TournamentSidebarText.roundPrefix}${this.tournament.currentRound || TournamentSidebarText.notStarted}`
          })
        ]
      })
    });

    this.playersSection = this.renderTournamentPlayersSection();

    const children: HTMLElement[] = [backButton, tournamentInfo, this.playersSection];

    if (this.tournament.status === 'registration') {
      const currentPlayerCount = this.tournament?.players?.length || 0;
      if (currentPlayerCount < TournamentSidebarConfig.maxPlayers) {
        const registerPlayerSection = this.renderRegisterPlayerSection();
        children.push(registerPlayerSection);
      }
    }

    const sidebar = Container({
      className: TournamentSidebarClassnames.sidebar,
      children
    });

    this.currentSidebarElement = sidebar;
    return sidebar;
  }

  private renderTournamentPlayersSection(): HTMLElement {
    const players = this.tournament?.players || [];
    const children = [
      Text({
        as: 'h3',
        className: TournamentSidebarClassnames.playersTitle,
        children: `${TournamentSidebarText.playersTitle} (${players.length})`
      })
    ];
  
    if (players.length === 0) {
      const emptyMessage = Text({
        as: 'p',
        className: TournamentSidebarClassnames.emptyMessage,
        children: TournamentSidebarText.noPlayersMessage
      });
      children.push(emptyMessage);
    } else {
      const playersContainer = Container({
        className: TournamentSidebarClassnames.playersContainer,
        children: players.map(player => this.renderTournamentPlayerCard(player))
      });
      children.push(playersContainer);
    }

    // 招待ボタンをプレイヤー一覧の下に追加
    if (this.tournament?.status !== 'started') {
      const inviteButton = Button({
        text: 'プレイヤーを招待',
        className: 'btn btn-primary mt-4',
        onClick: async () => {
          const { InvitePlayerDialog } = await import('./InvitePlayerDialog.js');
          const dialog = new InvitePlayerDialog(this.tournament.id);
          const result = await dialog.show();
          if (result.confirmed && result.selectedUser) {
            // ここで招待APIやチャット送信処理を追加
            alert(`${result.selectedUser.displayName || result.selectedUser.email}に招待しました`);
          }
        }
      });
      children.push(inviteButton);
    }
  
    if (this.tournament?.status === 'registration') {
      children.push(this.renderTournamentSizeValidation(players.length));
    }
  
    const section = Card({
      className: TournamentSidebarClassnames.playersSection,
      content: Container({
        children
      })
    });
    return section;
  }

  private renderTournamentPlayerCard(player: Player): HTMLElement {
    return PlayerCard({
      player,
      showRemoveButton: this.tournament?.status === 'registration',
      onRemove: (player: Player) => void this.onPlayerRemove(player)
    });
  }

  private renderRegisterPlayerSection(): HTMLElement {
    return RegisterPlayerForm({
      onRegister: (alias: string) => void this.onPlayerRegister(alias)
    });
  }

  private renderTournamentSizeValidation(playerCount: number): HTMLElement {
    return TournamentSizeValidation({
      playerCount,
      tournamentStatus: this.tournament?.status || 'registration',
      onTournamentStart: () => void this.onTournamentStart()
    });
  }

  destroy(): void {
    this.currentSidebarElement = null;
    this.playersSection = null;
  }
}
