import type { Player } from '../types/index.js';
import { TournamentSidebarClassnames, TournamentSidebarText } from '../constants/TournamentSidebar.constants.js';
import { Container, Text, Button } from '@shared/components/index.js';

interface PlayerCardProps {
  player: Player;
  avatarUrl?: string | null;
  isOwner?: boolean;
  showRemoveButton?: boolean;
  onRemove?: (player: Player) => void;
}

export function PlayerCard({
  player,
  avatarUrl,
  isOwner = false,
  showRemoveButton = false,
  onRemove
}: PlayerCardProps): HTMLElement {
  const avatarChildren: HTMLElement[] = [];

  if (avatarUrl) {
    const avatarImage = document.createElement('img');
    avatarImage.src = avatarUrl;
    avatarImage.alt = `${player.alias} avatar`;
    avatarImage.className = TournamentSidebarClassnames.playerAvatarImage;
    avatarChildren.push(avatarImage as HTMLElement);
  } else {
    const fallback = document.createElement('div');
    fallback.className = TournamentSidebarClassnames.playerAvatarFallback;
    fallback.textContent = player.alias.charAt(0).toUpperCase();
    avatarChildren.push(fallback as HTMLElement);
  }

  const playerAvatar = Container({
    className: TournamentSidebarClassnames.playerAvatarWrapper,
    children: avatarChildren,
  });

  const playerName = Text({
    as: 'span',
    className: TournamentSidebarClassnames.playerName,
    children: player.alias,
  });

  const playerInfo = Container({
    className: TournamentSidebarClassnames.playerInfo,
    children: [playerAvatar, playerName]
  });

  const children = [playerInfo];

  if (showRemoveButton && onRemove) {
    const removeButton = Button({
      className: TournamentSidebarClassnames.removeButton,
      text: TournamentSidebarText.removeButton,
      onClick: () => onRemove(player),
    });
    children.push(removeButton);
  }

  const card = Container({
    className: TournamentSidebarClassnames.playerCard,
    children
  });

  // 왕관을 카드 레벨에서 추가
  if (isOwner) {
    const crown = document.createElement('span');
    crown.className = TournamentSidebarClassnames.playerCrown;
    crown.textContent = '👑';
    crown.title = 'Owner';
    crown.setAttribute('aria-label', 'Owner');
    card.appendChild(crown as HTMLElement);
  }

  return card;
}
