import { Card } from './Card';
import { Icon } from './Icon';
import { Text } from './Text';

interface FeatureCardProps {
  icon: string;
  title: string;
  description: string;
  className?: string;
}

export function FeatureCard({ icon, title, description, className }: FeatureCardProps): HTMLElement {
  return Card({
    className: className || 'bg-[#232946] bg-opacity-90 rounded-xl p-8 text-white border border-white/10 shadow-none',
    content: [
      Icon({ icon, className: 'text-5xl mb-4' }),
      Text({ as: 'h3', className: 'text-white font-bold text-xl mb-2', children: title }),
      Text({ as: 'p', className: 'text-indigo-100', children: description })
    ].reduce((frag, el) => { frag.appendChild(el); return frag; }, document.createDocumentFragment())
  });
}
