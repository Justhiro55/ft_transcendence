import type { Player } from '../types/index.js';
import { TournamentSidebarClassnames, TournamentSidebarText } from '../constants/TournamentSidebarConstants.js';
import { Container } from '@shared/components/index.js';

interface PlayerCardProps {
  player: Player;
  showRemoveButton?: boolean;
  onRemove?: (player: Player) => void;
}

export function PlayerCard({ player, showRemoveButton = false, onRemove }: PlayerCardProps): HTMLElement {
  const playerInitial = document.createElement('div');
  playerInitial.className = TournamentSidebarClassnames.playerInitial;
  playerInitial.textContent = player.alias.charAt(0).toUpperCase();

  const playerName = document.createElement('span');
  playerName.className = TournamentSidebarClassnames.playerName;
  playerName.textContent = player.alias;

  const playerInfo = Container({
    className: TournamentSidebarClassnames.playerInfo,
    children: [playerInitial, playerName]
  });

  const children = [playerInfo];

  if (showRemoveButton && onRemove) {
    const removeButton = document.createElement('button');
    removeButton.className = TournamentSidebarClassnames.removeButton;
    removeButton.textContent = TournamentSidebarText.removeButton;
    removeButton.addEventListener('click', () => onRemove(player));
    children.push(removeButton);
  }

  return Container({
    className: TournamentSidebarClassnames.playerCard,
    children
  });
}
