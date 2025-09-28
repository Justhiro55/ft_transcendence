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
import { TournamentSizeValidation } from './TournamentSizeValidation.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { api } from '@shared/utils/api.js';

export class TournamentSidebar {
  private tournament: TournamentInfo;
  private onPlayerRegister: (alias: string) => Promise<void>;
  private onPlayerRemove: (player: Player) => Promise<void>;
  private onTournamentStart: () => Promise<void>;
  private onNavigateBack: () => void;
  private currentSidebarElement: HTMLElement | null = null;
  private playersSection: HTMLElement | null = null;
  private isUserParticipating: boolean = false;
  private playerProfiles = new Map<number, { avatar: string | null; displayName: string | null }>();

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
    this.checkUserParticipation();
    void this.preloadPlayerProfiles(this.tournament.players || []);

    if (this.playersSection && this.currentSidebarElement) {
      const newPlayersSection = this.renderTournamentPlayersSection();
      this.currentSidebarElement.replaceChild(newPlayersSection, this.playersSection);
      this.playersSection = newPlayersSection;

      this.updateRegisterSection();
    }
  }

  private checkUserParticipation(): void {
    const currentUser = UserStore.getCurrentUser();
    if (!currentUser || !this.tournament?.players) {
      this.isUserParticipating = false;
      return;
    }
    
    // Check if current user has already joined the tournament
    this.isUserParticipating = !!currentUser.id && this.tournament.players.some(
      player => player.userId === parseInt(currentUser.id as string, 10)
    );
  }

  private updateRegisterSection(): void {
    if (!this.currentSidebarElement) return;

    const existingRegisterSection = this.currentSidebarElement.querySelector('.join-section');
    if (existingRegisterSection) {
      existingRegisterSection.remove();
    }

    if (this.tournament.status === 'registration' && !this.isUserParticipating) {
      const currentPlayerCount = this.tournament?.players?.length || 0;
      if (currentPlayerCount < TournamentSidebarConfig.maxPlayers) {
        const joinSection = this.renderJoinTournamentSection();
        this.currentSidebarElement.appendChild(joinSection);
      }
    }
  }

  private async preloadPlayerProfiles(players: Player[]): Promise<void> {
    const missingUserIds = players
      .map(player => player.userId)
      .filter((userId): userId is number => typeof userId === 'number' && !this.playerProfiles.has(userId));

    if (missingUserIds.length === 0) return;

    await Promise.all(missingUserIds.map(async userId => {
      try {
        const profile = await api.getUserById(userId);
        this.playerProfiles.set(userId, {
          avatar: profile?.avatar ?? null,
          displayName: profile?.displayName ?? null,
        });
      } catch (error) {
        console.error(`[TournamentSidebar] Failed to load profile for user ${userId}:`, error);
        this.playerProfiles.set(userId, { avatar: null, displayName: null });
      }
    }));

    if (this.playersSection && this.currentSidebarElement) {
      const newPlayersSection = this.renderTournamentPlayersSection(true);
      this.currentSidebarElement.replaceChild(newPlayersSection, this.playersSection);
      this.playersSection = newPlayersSection;
    }
  }

  render(): HTMLElement {
    this.checkUserParticipation();
    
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

    // Show join button only if user hasn't joined yet and tournament is in registration
    if (this.tournament.status === 'registration') {
      const currentPlayerCount = this.tournament?.players?.length || 0;
      if (!this.isUserParticipating && currentPlayerCount < TournamentSidebarConfig.maxPlayers) {
        const joinSection = this.renderJoinTournamentSection();
        children.push(joinSection);
      } else if (this.isUserParticipating) {
        const joinedSection = Card({
          className: 'join-section bg-white rounded-lg border border-gray-200 p-4 mt-4',
          content: Container({
            children: [
              Text({
                as: 'h4',
                className: 'text-lg font-semibold mb-3 text-gray-800 text-center',
                children: '参加済み'
              }),
              Text({
                as: 'p',
                className: 'text-sm text-gray-600 mb-3 text-center',
                children: 'あなたはこのトーナメントに参加しています'
              })
            ]
          })
        });
        children.push(joinedSection);
      }
    }

    const sidebar = Container({
      className: TournamentSidebarClassnames.sidebar,
      children
    });

    this.currentSidebarElement = sidebar;
    return sidebar;
  }

  private renderTournamentPlayersSection(skipProfilePreload = false): HTMLElement {
    const players = this.tournament?.players || [];

    if (!skipProfilePreload) {
      void this.preloadPlayerProfiles(players);
    }

    const playersHeader = Container({
      className: 'flex justify-between items-center mb-3',
      children: [
        Text({
          as: 'h3',
          className: TournamentSidebarClassnames.playersTitle,
          children: `${TournamentSidebarText.playersTitle} (${players.length})`
        }),
        ...(this.tournament?.status === 'registration' ? [
          Button({
            text: 'プレイヤーを招待',
            className: 'text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-md transition duration-200',
            onClick: () => {
              void (async () => {
                const { InvitePlayerDialog } = await import('./InvitePlayerDialog.js');
                const dialog = new InvitePlayerDialog(this.tournament.id);
                const result = await dialog.show();
                if (result.confirmed && result.selectedUser) {
                  alert(`${result.selectedUser.displayName || result.selectedUser.email}に招待しました`);
                }
              })();
            }
          })
        ] : [])
      ]
    });

    const children = [playersHeader];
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
    const profile = player.userId ? this.playerProfiles.get(player.userId) : undefined;
    const isOwner = this.isTournamentOwnerPlayer(player);
    const normalizedPlayer: Player = {
      ...player,
      alias: profile?.displayName?.trim() || player.displayName?.trim() || player.alias,
      avatar: profile?.avatar ?? player.avatar ?? null,
      displayName: profile?.displayName ?? player.displayName,
    };

    return PlayerCard({
      player: normalizedPlayer,
      avatarUrl: normalizedPlayer.avatar ?? null,
      isOwner,
      showRemoveButton: this.tournament?.status === 'registration' && !isOwner,
      onRemove: (removalTarget: Player) => void this.onPlayerRemove(removalTarget)
    });
  }

  private isTournamentOwnerPlayer(player: Player): boolean {
    if (!this.tournament?.ownerId) {
      return false;
    }

    if (typeof player.userId === 'number') {
      return player.userId === this.tournament.ownerId;
    }

    return false;
  }

  private renderJoinTournamentSection(): HTMLElement {
    const currentUser = UserStore.getCurrentUser();
    
    // If user is not authenticated, show login prompt
    if (!currentUser) {
      return Card({
        className: 'join-section bg-white rounded-lg border border-gray-200 p-4 mt-4',
        content: Container({
          children: [
            Text({
              as: 'p',
              className: 'text-center text-gray-600 mb-3',
              children: 'ログインして参加'
            }),
            Button({
              text: 'ログイン',
              className: 'w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md',
              onClick: () => {
                // Navigate to login or show login modal
                window.location.href = '/auth';
              }
            })
          ]
        })
      });
    }

    // Get user's display name from profile or fallback to email
    const profileDisplayName = UserStore.getState().profile?.displayName;
    const displayName = profileDisplayName || currentUser.displayName || currentUser.email || 'Anonymous';

    return Card({
      className: 'join-section bg-white rounded-lg border border-gray-200 p-4 mt-4',
      content: Container({
        children: [
          Text({
            as: 'h4',
            className: 'text-lg font-semibold mb-3 text-gray-800 text-center',
            children: 'トーナメントに参加'
          }),
          Text({
            as: 'p',
            className: 'text-sm text-gray-600 mb-3',
            children: `あなたの名前: ${displayName}`
          }),
          Button({
            text: '参加する',
            className: 'w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition duration-200',
            onClick: () => {
              // Use display name as alias
              void this.onPlayerRegister(displayName);
            }
          })
        ]
      })
    });
  }

  private renderTournamentSizeValidation(playerCount: number): HTMLElement {
    const currentUser = UserStore.getCurrentUser();
    const isOwner = (
      typeof this.tournament?.ownerId === 'number' &&
      !!currentUser?.id &&
      this.tournament.ownerId === parseInt(currentUser.id as string, 10)
    );
    return TournamentSizeValidation({
      playerCount,
      tournamentStatus: this.tournament?.status || 'registration',
      onTournamentStart: () => void this.onTournamentStart(),
      isOwner
    });
  }

  destroy(): void {
    this.currentSidebarElement = null;
    this.playersSection = null;
    this.playerProfiles.clear();
  }
}
