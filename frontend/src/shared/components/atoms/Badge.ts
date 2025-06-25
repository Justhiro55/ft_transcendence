import { BadgeDefaults, BadgeColors, BadgeClassnames } from './constants/Badge.constant.js';

interface BadgeProps {
  text: string;
  color?: keyof typeof BadgeColors;
  size?: keyof typeof BadgeClassnames.sizes;
  className?: string;
}

export function Badge({
  text,
  color = BadgeDefaults.color,
  size = 'md',
  className = '',
}: BadgeProps): HTMLElement {
  const badge = document.createElement('span');

  const colorClasses = BadgeColors[color];
  const sizeClasses = BadgeClassnames.sizes[size];

  badge.className = `${BadgeClassnames.base} ${sizeClasses} ${colorClasses} ${className}`.trim();
  badge.textContent = text;

  return badge;
}
