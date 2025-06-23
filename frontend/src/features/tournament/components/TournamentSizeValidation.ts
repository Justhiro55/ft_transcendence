import { TournamentSidebarConfig } from '../constants/TournamentSidebarConstants.js';
import { Container } from '@shared/components/index.js';

interface TournamentSizeValidationProps {
  playerCount: number;
  tournamentStatus: string;
  onTournamentStart: () => void;
}

export function TournamentSizeValidation({
  playerCount,
  tournamentStatus,
  onTournamentStart
}: TournamentSizeValidationProps): HTMLElement {
  const validTournamentSizes = TournamentSidebarConfig.validTournamentSizes;
  const isValid = validTournamentSizes.includes(playerCount as typeof validTournamentSizes[number]);
  const nextSize = validTournamentSizes.find(size => size > playerCount) || null;

  const validationMessage = document.createElement('div');
  validationMessage.className = 'text-sm text-center font-medium';

  if (playerCount === 0) {
    validationMessage.textContent = `Valid tournament sizes: ${validTournamentSizes.join(', ')} players`;
    validationMessage.className += ' text-gray-700';
  } else if (isValid) {
    validationMessage.textContent = `✓ Ready to start tournament with ${playerCount} players`;
    validationMessage.className += ' text-green-800 bg-green-100 px-2 py-1 rounded-md inline-block';
  } else {
    const remaining = nextSize ? nextSize - playerCount : 0;
    validationMessage.textContent = `✗ Needs ${remaining} more player(s) for the next size (${nextSize}). Valid sizes: 2, 4, 8, 16.`;
    validationMessage.className += ' text-yellow-800 bg-yellow-100 px-2 py-1 rounded-md';
  }

  const infoSection = Container({
    className: 'p-3 rounded-lg mt-4 bg-white border border-gray-200 shadow-sm',
    children: [validationMessage]
  });

  const children = [infoSection];

  if (tournamentStatus === 'registration') {
    const startButton = document.createElement('button');
    startButton.className = 'start-tournament-btn mt-3 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
    startButton.textContent = `Start Tournament (${playerCount} players)`;
    startButton.addEventListener('click', onTournamentStart);
    children.push(startButton);
  }

  return Container({
    children
  });
}
