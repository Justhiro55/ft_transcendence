import type { Player } from '../types/index.js';
import { TournamentSidebarClassnames, TournamentSidebarText } from '../constants/TournamentSidebar.constants.js';
import { Container, Text, Button } from '@shared/components/index.js';

interface PlayerCardProps {
  player: Player;
  showRemoveButton?: boolean;
  onRemove?: (player: Player) => void;
}

export function PlayerCard({ player, showRemoveButton = false, onRemove }: PlayerCardProps): HTMLElement {
  const playerInitial = Text({
    as: 'div',
    className: TournamentSidebarClassnames.playerInitial,
    children: player.alias.charAt(0).toUpperCase(),
  });

  const playerName = Text({
    as: 'span',
    className: TournamentSidebarClassnames.playerName,
    children: player.alias,
  });

  const playerInfo = Container({
    className: TournamentSidebarClassnames.playerInfo,
    children: [playerInitial, playerName]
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

  return Container({
    className: TournamentSidebarClassnames.playerCard,
    children
  });
}
