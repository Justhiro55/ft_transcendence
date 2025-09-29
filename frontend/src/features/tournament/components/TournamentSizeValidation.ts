import { TournamentSidebarConfig } from '../constants/TournamentSidebar.constants.js';
import {
  TournamentSizeValidationClassnames,
  TournamentSizeValidationText,
} from '../constants/TournamentSizeValidation.constants.js';
import { Container, Text, Button, Card } from '@shared/components/index.js';

interface TournamentSizeValidationProps {
  playerCount: number;
  tournamentStatus: string;
  onTournamentStart: () => void;
}

export function TournamentSizeValidation({
  playerCount,
  tournamentStatus,
  onTournamentStart,
  isOwner = false,
}: TournamentSizeValidationProps & { isOwner?: boolean }): HTMLElement {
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

  // Add owner-only message if not owner
  if (!isOwner && isValid && tournamentStatus === 'registration') {
    message += '\n(トーナメントオーナーのみが開始できます)';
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
    if (isOwner) {
      const startButton = Button({
        className: TournamentSizeValidationClassnames.startButton,
        text: TournamentSizeValidationText.startButton(playerCount),
        onClick: onTournamentStart,
      });
      children.push(startButton);
    } else {
      // オーナー以外は「待機中」表示
      const waitingText = Text({
        as: 'div',
        className: 'text-gray-800 text-center font-semibold mb-2',
        children: '待機中',
      });
      const waitingDesc = Text({
        as: 'p',
        className: 'text-sm text-gray-600 mb-3',
        children: 'トーナメントオーナーが開始するまでお待ちください'
      });
      const waitingCard = Card({
        className: 'join-section bg-white rounded-lg border border-gray-200 p-4 mt-4',
        content: Container({
          children: [waitingText, waitingDesc]
        })
      });
      children.push(waitingCard);
    }
  }

  return Container({
    children,
  });
}
