import type { BadgeColor } from '../types/index.js';

export const TournamentStatusTexts = {
  registration: 'Registration',
  ongoing: 'In Progress',
  inProgress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  pending: 'Pending',
  active: 'Active',
} as const;

export const MatchStatusTexts = {
  pending: 'Pending',
  ready: 'Ready',
  announced: 'Announced',
  in_progress: 'In Progress',
  ongoing: 'In Progress',
  finished: 'Finished',
  completed: 'Completed',
  cancelled: 'Cancelled',
} as const;

type StatusKey =
  | 'registration'
  | 'pending'
  | 'ready'
  | 'announced'
  | 'ongoing'
  | 'inprogress'
  | 'active'
  | 'completed'
  | 'finished'
  | 'cancelled';

const statusColorMap: Record<StatusKey, BadgeColor> = {
  registration: 'blue',
  pending: 'yellow',
  ready: 'blue',
  announced: 'orange',
  ongoing: 'yellow',
  inprogress: 'yellow',
  active: 'purple',
  completed: 'green',
  finished: 'green',
  cancelled: 'red',
};

export function getStatusColor(status: string): BadgeColor {
  const normalizedStatus = status.toLowerCase().replace(/_/g, '') as StatusKey;
  return statusColorMap[normalizedStatus] ?? 'gray';
}

export function getTournamentStatusText(status: string): string {
  const normalizedStatus = status.toLowerCase() as keyof typeof TournamentStatusTexts;
  if (normalizedStatus in TournamentStatusTexts) {
    return TournamentStatusTexts[normalizedStatus];
  }
  return status;
}

export function getMatchStatusText(status: string): string {
  const normalizedStatus = status.toLowerCase().replace('_', '') as keyof typeof MatchStatusTexts;
  if (normalizedStatus in MatchStatusTexts) {
    return MatchStatusTexts[normalizedStatus];
  }
  return status.replace('_', ' ');
}
