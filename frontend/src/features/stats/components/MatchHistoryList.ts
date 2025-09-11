import { Card } from '@shared/components/atoms/Card.js';
import { Text } from '@shared/components/atoms/Text.js';
import { Container } from '@shared/components/layout/Container.js';
import type { MatchHistory } from '../types/stats.types.js';

interface MatchHistoryListProps {
  matchHistory: MatchHistory[];
  isLoading: boolean;
  error: string | null;
}

export function MatchHistoryList({ matchHistory, isLoading, error }: MatchHistoryListProps): HTMLElement {
  if (isLoading) {
    return Card({
      className: 'bg-white rounded-lg shadow-md p-6',
      children: [
        Text({
          as: 'div',
          className: 'text-center text-gray-500',
          children: 'マッチ履歴を読み込み中...',
        }),
      ],
    });
  }

  if (error) {
    return Card({
      className: 'bg-white rounded-lg shadow-md p-6',
      children: [
        Text({
          as: 'div',
          className: 'text-center text-red-500',
          children: `エラー: ${error}`,
        }),
      ],
    });
  }

  const title = Text({
    as: 'h3',
    className: 'text-lg font-semibold text-gray-800 mb-4',
    children: 'マッチ履歴',
  });

  if (matchHistory.length === 0) {
    return Card({
      className: 'bg-white rounded-lg shadow-md p-6',
      children: [
        title,
        Text({
          as: 'div',
          className: 'text-center text-gray-500 mt-4',
          children: 'まだ試合履歴がありません',
        }),
      ],
    });
  }

  const historyItems = matchHistory.map(match => {
    const resultColor = match.result === 'win' ? 'text-green-600' : 'text-red-600';
    const resultText = match.result === 'win' ? '勝利' : '敗北';
    const gameTypeText = match.gameType === 'tournament' ? 'トーナメント' : '1v1';
    
    const dateText = Text({
      as: 'div',
      className: 'text-sm text-gray-500',
      children: new Date(match.date).toLocaleDateString('ja-JP'),
    });

    const opponentText = Text({
      as: 'div',
      className: 'font-medium text-gray-800',
      children: `vs ${match.opponent}`,
    });

    const resultText_element = Text({
      as: 'div',
      className: `font-semibold ${resultColor}`,
      children: resultText,
    });

    const scoreText = Text({
      as: 'div',
      className: 'text-sm text-gray-600',
      children: `${match.userScore} - ${match.opponentScore}`,
    });

    const gameTypeElement = Text({
      as: 'div',
      className: 'text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded',
      children: gameTypeText,
    });

    const leftSection = Container({
      className: 'flex-1',
      children: [dateText, opponentText],
    });

    const centerSection = Container({
      className: 'text-center',
      children: [resultText_element, scoreText],
    });

    const rightSection = Container({
      className: 'flex items-center',
      children: [gameTypeElement],
    });

    return Container({
      className: 'flex items-center justify-between py-3 border-b border-gray-200 last:border-b-0',
      children: [leftSection, centerSection, rightSection],
    });
  });

  return Card({
    className: 'bg-white rounded-lg shadow-md p-6',
    children: [title, ...historyItems],
  });
}