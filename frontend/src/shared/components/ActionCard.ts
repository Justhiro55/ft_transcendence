import { Icon } from './Icon';
import { Text } from './Text';

interface ActionCardProps {
  icon: string;
  title: string;
  description: string;
  href: string;
  className?: string;
}

export function ActionCard({ icon, title, description, href, className }: ActionCardProps): HTMLElement {
  const a = document.createElement('a');
  a.href = href;
  a.className = className || 'bg-[#232946] bg-opacity-90 rounded-xl p-6 text-white border border-white/10 shadow-none transition duration-200 transform hover:bg-white/20 hover:text-white hover:scale-105 block';
  a.appendChild(Icon({ icon, className: 'text-4xl mb-4' }));
  a.appendChild(Text({ as: 'h3', className: 'text-white font-bold text-xl mb-2', children: title }));
  a.appendChild(Text({ as: 'p', className: 'text-indigo-100', children: description }));
  return a;
}
