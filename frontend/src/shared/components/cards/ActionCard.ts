import { Button, ButtonProps } from '../atoms/Button.js';
import { Card } from '../atoms/Card.js';
import { Icon } from '../atoms/Icon.js';
import { IconNames } from '../atoms/constants/Icon.constant.js';
import { Link } from '../atoms/Link.js';
import { Text } from '../atoms/Text.js';
import { actionCardClasses } from './constants/ActionCard.constants.js';

export interface ActionCardProps {
  title: string;
  description: string;
  icon?: keyof typeof IconNames;
  buttonProps?: ButtonProps;
  href?: string;
  className?: string;
  children?: HTMLElement[];
}

export function ActionCard({
  title,
  description,
  icon,
  buttonProps,
  href,
  className,
  children,
}: ActionCardProps): HTMLElement {
  const container = Card({ className: `${actionCardClasses.base} ${className || ''}` });

  if (icon) {
    container.appendChild(Icon({ icon, className: actionCardClasses.icon }));
  }

  container.appendChild(Text({ children: title, as: 'h3', className: actionCardClasses.title }));
  container.appendChild(Text({ children: description, as: 'p', className: actionCardClasses.description }));

  if (buttonProps) {
    container.appendChild(Button(buttonProps));
  }

  if (children) {
    container.append(...children);
  }

  if (href) {
    const link = Link({ href, children: '', className: 'contents' }); // Use 'contents' to make the link not affect layout
    link.appendChild(container);
    return link;
  }

  return container;
}
