import { Text } from '../ui/Text.js';
import { Link } from './Link.js';

interface LinkSectionProps {
  text: string;
  linkText: string;
  linkHref: string;
  className?: string;
  textClassName?: string;
  linkClassName?: string;
}

export function LinkSection({
  text,
  linkText,
  linkHref,
  className,
  textClassName,
  linkClassName
}: LinkSectionProps): HTMLElement {
  const container = document.createElement('div');
  if (className) {
    container.className = className;
  }

  const textElement = Text({
    as: 'span',
    className: textClassName,
    children: text
  });

  const linkElement = Link({
    href: linkHref,
    className: linkClassName,
    children: linkText
  });

  container.appendChild(textElement);
  container.appendChild(linkElement);

  return container;
}
