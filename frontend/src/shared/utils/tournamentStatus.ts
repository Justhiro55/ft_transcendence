export type TournamentStatus = 'registration' | 'ongoing' | 'inProgress' | 'completed' | 'cancelled' | 'pending' | 'active';
export type MatchStatus = 'pending' | 'ready' | 'announced' | 'in_progress' | 'ongoing' | 'finished' | 'completed' | 'cancelled';
export type BadgeColor = 'blue' | 'yellow' | 'green' | 'red' | 'gray';

export const TournamentStatusTexts = {
  registration: 'Registration',
  ongoing: 'In Progress',
  inProgress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  pending: 'Pending',
  active: 'Active'
} as const;

export const MatchStatusTexts = {
  pending: 'Pending',
  ready: 'Ready',
  announced: 'Announced',
  in_progress: 'In Progress',
  ongoing: 'In Progress',
  finished: 'Finished',
  completed: 'Completed',
  cancelled: 'Cancelled'
} as const;

export function getTournamentStatusText(status: string): string {
  const normalizedStatus = status.toLowerCase() as TournamentStatus;
  return TournamentStatusTexts[normalizedStatus] || status;
}

function getUnifiedStatusColor(status: string): BadgeColor {
  const normalizedStatus = status.toLowerCase();

  switch (normalizedStatus) {
    case 'registration':
      return 'blue';
    case 'pending':
      return 'yellow';
    case 'ready':
    case 'announced':
      return 'yellow';
    case 'ongoing':
    case 'inprogress':
    case 'in_progress':
    case 'active':
      return 'blue';
    case 'completed':
    case 'finished':
      return 'green';
    case 'cancelled':
      return 'red';
    default:
      return 'gray';
  }
}

export function getTournamentStatusColor(status: string): BadgeColor {
  return getUnifiedStatusColor(status);
}

export function getMatchStatusText(status: string): string {
  const normalizedStatus = status.toLowerCase().replace('_', '') as keyof typeof MatchStatusTexts;
  return MatchStatusTexts[normalizedStatus] || status.replace('_', ' ');
}

export function getMatchStatusColor(status: string): BadgeColor {
  return getUnifiedStatusColor(status);
}
