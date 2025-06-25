import { BadgeDefaults, BadgeColors, BadgeClassnames } from './constants/Badge.constants.js';

interface BadgeProps {
  text: string;
  color?: keyof typeof BadgeColors;
  className?: string;
}

export function Badge({ text, color = BadgeDefaults.color, className = '' }: BadgeProps): HTMLElement {
  const badge = document.createElement('span');

  const colorClasses = BadgeColors[color];

  badge.className = `${BadgeClassnames.base} ${colorClasses} ${className}`.trim();
  badge.textContent = text;

  return badge;
}
