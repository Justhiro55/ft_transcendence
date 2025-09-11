import { Card } from '@shared/components/atoms/Card.js';
import { Text } from '@shared/components/atoms/Text.js';
import { Container } from '@shared/components/layout/Container.js';
import type { UserStats } from '../types/stats.types.js';

interface StatsCardProps {
  stats: UserStats | null;
  isLoading: boolean;
  error: string | null;
}

export function StatsCard({ stats, isLoading, error }: StatsCardProps): HTMLElement {
  if (isLoading) {
    return Card({
      className: 'bg-white rounded-lg shadow-md p-6',
      children: [
        Text({
          as: 'div',
          className: 'text-center text-gray-500',
          children: '統計を読み込み中...',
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

  if (!stats) {
    return Card({
      className: 'bg-white rounded-lg shadow-md p-6',
      children: [
        Text({
          as: 'div',
          className: 'text-center text-gray-500',
          children: '統計データがありません',
        }),
      ],
    });
  }

  const title = Text({
    as: 'h3',
    className: 'text-lg font-semibold text-gray-800 mb-4',
    children: 'ゲーム統計',
  });

  const totalGamesRow = Container({
    className: 'flex justify-between items-center py-2 border-b border-gray-200',
    children: [
      Text({
        as: 'span',
        className: 'text-gray-600',
        children: '総試合数',
      }),
      Text({
        as: 'span',
        className: 'font-semibold text-gray-800',
        children: stats.totalGames.toString(),
      }),
    ],
  });

  const winsRow = Container({
    className: 'flex justify-between items-center py-2 border-b border-gray-200',
    children: [
      Text({
        as: 'span',
        className: 'text-gray-600',
        children: '勝利数',
      }),
      Text({
        as: 'span',
        className: 'font-semibold text-green-600',
        children: stats.wins.toString(),
      }),
    ],
  });

  const lossesRow = Container({
    className: 'flex justify-between items-center py-2 border-b border-gray-200',
    children: [
      Text({
        as: 'span',
        className: 'text-gray-600',
        children: '敗北数',
      }),
      Text({
        as: 'span',
        className: 'font-semibold text-red-600',
        children: stats.losses.toString(),
      }),
    ],
  });

  const winRateRow = Container({
    className: 'flex justify-between items-center py-2',
    children: [
      Text({
        as: 'span',
        className: 'text-gray-600',
        children: '勝率',
      }),
      Text({
        as: 'span',
        className: 'font-semibold text-blue-600',
        children: `${stats.winRate.toFixed(1)}%`,
      }),
    ],
  });

  return Card({
    className: 'bg-white rounded-lg shadow-md p-6',
    children: [title, totalGamesRow, winsRow, lossesRow, winRateRow],
  });
}