import { TournamentSidebarConfig } from '../constants/TournamentSidebar.constants.js';
import {
  TournamentSizeValidationClassnames,
  TournamentSizeValidationText,
} from '../constants/TournamentSizeValidation.constants.js';
import { Container, Text, Button } from '@shared/components/index.js';

interface TournamentSizeValidationProps {
  playerCount: number;
  tournamentStatus: string;
  onTournamentStart: () => void;
}

export function TournamentSizeValidation({
  playerCount,
  tournamentStatus,
  onTournamentStart,
}: TournamentSizeValidationProps): HTMLElement {
  const validTournamentSizes = TournamentSidebarConfig.validTournamentSizes;
  const isValid = validTournamentSizes.includes(playerCount as (typeof validTournamentSizes)[number]);
  const nextSize = validTournamentSizes.find(size => size > playerCount) || null;

  let message = '';
  let messageClass = TournamentSizeValidationClassnames.messageBase;

  if (playerCount === 0) {
    message = TournamentSizeValidationText.validSizes(validTournamentSizes);
    messageClass += ` ${TournamentSizeValidationClassnames.messageDefault}`;
  } else if (isValid) {
    message = TournamentSizeValidationText.readyToStart(playerCount);
    messageClass += ` ${TournamentSizeValidationClassnames.messageValid}`;
  } else {
    const remaining = nextSize ? nextSize - playerCount : 0;
    message = TournamentSizeValidationText.needsMorePlayers(remaining, nextSize);
    messageClass += ` ${TournamentSizeValidationClassnames.messageInvalid}`;
  }

  const validationMessage = Text({
    as: 'div',
    className: messageClass,
    children: message,
  });

  const infoSection = Container({
    className: TournamentSizeValidationClassnames.infoSection,
    children: [validationMessage],
  });

  const children = [infoSection];

  if (tournamentStatus === 'registration') {
    const startButton = Button({
      className: TournamentSizeValidationClassnames.startButton,
      text: TournamentSizeValidationText.startButton(playerCount),
      onClick: onTournamentStart,
    });
    children.push(startButton);
  }

  return Container({
    children,
  });
}
