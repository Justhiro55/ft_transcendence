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


  // 툴팁 메시지만 버튼에 표시하고, 인라인 메시지는 제거
  const children = [];

  if (tournamentStatus === 'registration') {
    if (isOwner) {
      const startButton = Button({
        className: `${TournamentSizeValidationClassnames.startButton} ${!isValid ? 'opacity-50 cursor-not-allowed' : ''}`,
        text: TournamentSizeValidationText.startButton(playerCount),
        onClick: onTournamentStart,
        disabled: !isValid,
        title: !isValid ? TournamentSizeValidationText.needsMorePlayers(
          nextSize ? nextSize - playerCount : 0,
          nextSize
        ) : undefined,
        ariaLabel: !isValid ? TournamentSizeValidationText.needsMorePlayers(
          nextSize ? nextSize - playerCount : 0,
          nextSize
        ) : undefined,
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
        className: 'text-sm text-gray-600 mb-3 text-center',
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
