import { Card } from './Card.js';
import { FEATURE_CARD_CLASSES } from './constants/CardConstants.js';

interface FeatureCardProps {
  title: string;
  description: string;
  icon?: string;
  bgColor?: string;
  borderColor?: string;
  className?: string;
}

export function FeatureCard({
  title,
  description,
  icon,
  bgColor,
  borderColor,
  className
}: FeatureCardProps): HTMLElement {
  const contentDiv = document.createElement('div');
  contentDiv.className = FEATURE_CARD_CLASSES.content;

  if (icon) {
    const iconElement = document.createElement('div');
    iconElement.className = FEATURE_CARD_CLASSES.icon;
    iconElement.textContent = icon;
    contentDiv.appendChild(iconElement);
  }

  const titleElement = document.createElement('h3');
  titleElement.className = FEATURE_CARD_CLASSES.title;
  titleElement.textContent = title;

  const descriptionElement = document.createElement('p');
  descriptionElement.className = FEATURE_CARD_CLASSES.description;
  descriptionElement.textContent = description;

  contentDiv.appendChild(titleElement);
  contentDiv.appendChild(descriptionElement);

  return Card({
    bgColor,
    borderColor,
    className,
    content: contentDiv
  });
}
