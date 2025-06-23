interface BadgeProps {
  text: string;
  color?: 'blue' | 'yellow' | 'green' | 'red' | 'gray';
  className?: string;
}

const BadgeColors = {
  blue: 'bg-blue-100 text-blue-800',
  yellow: 'bg-yellow-100 text-yellow-800',
  green: 'bg-green-100 text-green-800',
  red: 'bg-red-100 text-red-800',
  gray: 'bg-gray-100 text-gray-800'
} as const;

export function Badge({ text, color = 'gray', className = '' }: BadgeProps): HTMLElement {
  const badge = document.createElement('span');

  const baseClasses = 'px-2 py-1 rounded-full text-xs font-medium';
  const colorClasses = BadgeColors[color];

  badge.className = `${baseClasses} ${colorClasses} ${className}`.trim();
  badge.textContent = text;

  return badge;
}
