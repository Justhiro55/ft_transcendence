import { Card } from '../atoms/Card.js';
import { Text } from '../atoms/Text.js';
import { Icon, IconNames } from '../atoms/Icon.js';
import { CardBackgrounds, CardBorders } from '../atoms/constants/Card.constants.js';
import { featureCardClasses } from './constants/FeatureCard.constants.js';

interface FeatureCardProps {
  title: string;
  description: string;
  icon?: keyof typeof IconNames;
  bgColor?: keyof typeof CardBackgrounds;
  borderColor?: keyof typeof CardBorders;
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
  contentDiv.className = featureCardClasses.content;

  if (icon) {
    const iconElement = Icon({
      icon,
      className: featureCardClasses.icon
    });
    contentDiv.appendChild(iconElement);
  }

  const titleElement = Text({
    as: 'h3',
    className: featureCardClasses.title,
    children: title
  });

  const descriptionElement = Text({
    as: 'p',
    className: featureCardClasses.description,
    children: description
  });

  contentDiv.appendChild(titleElement);
  contentDiv.appendChild(descriptionElement);

  return Card({
    bgColor,
    borderColor,
    className,
    content: contentDiv
  });
}
