import { actionCardClasses } from './constants/CardConstants.js';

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
  // If href is provided, create a link element as the container
  const containerElement = href ? document.createElement('a') : document.createElement('div');

  if (href && containerElement instanceof HTMLAnchorElement) {
    containerElement.href = href;
  }

  containerElement.className = className || actionCardClasses.base;

  if (icon) {
    const iconElement = document.createElement('div');
    iconElement.className = actionCardClasses.icon;
    iconElement.textContent = icon;
    containerElement.appendChild(iconElement);
  }

  const titleElement = document.createElement('h3');
  titleElement.className = actionCardClasses.title;
  titleElement.textContent = title;
  containerElement.appendChild(titleElement);

  const descriptionElement = document.createElement('p');
  descriptionElement.className = actionCardClasses.description;
  descriptionElement.textContent = description;
  containerElement.appendChild(descriptionElement);

  children.forEach(child => containerElement.appendChild(child));

  return containerElement;
}
