import { actionCardClasses } from './constants/ActionCard.constants.js';
import { Text } from '../atoms/Text.js';
import { Icon } from '../atoms/Icon.js';
import { Link } from '../atoms/Link.js';
import { Card } from '../atoms/Card.js';

interface ActionCardProps {
  title: string;
  description: string;
  href?: string;
  icon?: string;
  className?: string;
  children?: HTMLElement[];
}

export function ActionCard({
  title,
  description,
  href,
  icon,
  className,
  children = []
}: ActionCardProps): HTMLElement {
  // If href is provided, use Link component; otherwise, use Card component
  const containerElement = href
    ? Link({ href, children: '', className: className || actionCardClasses.base })
    : Card({ className: className || actionCardClasses.base });

  if (icon) {
    const iconElement = Icon({
      icon,
      className: actionCardClasses.icon
    });
    containerElement.appendChild(iconElement);
  }

  const titleElement = Text({
    as: 'h3',
    className: actionCardClasses.title,
    children: title
  });
  containerElement.appendChild(titleElement);

  const descriptionElement = Text({
    as: 'p',
    className: actionCardClasses.description,
    children: description
  });
  containerElement.appendChild(descriptionElement);

  children.forEach(child => containerElement.appendChild(child));

  return containerElement;
}
