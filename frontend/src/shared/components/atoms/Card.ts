import { CardDefaults, CardClassnames, CardBackgrounds, CardBorders } from './constants/Card.constants.js';

interface CardProps {
  bgColor?: keyof typeof CardBackgrounds;
  borderColor?: keyof typeof CardBorders;
  className?: string;
  content?: HTMLElement | string;
  children?: HTMLElement[];
}

export function Card({
  bgColor,
  borderColor,
  className,
  content,
  children = []
}: CardProps): HTMLElement {
  const cardElement = document.createElement('div');

  if (className) {
    cardElement.className = className;
  } else {
    const classes = [
      CardClassnames.base,
      bgColor ? CardBackgrounds[bgColor] : CardDefaults.bgColor,
      borderColor ? CardBorders[borderColor] : CardDefaults.borderColor
    ];
    cardElement.className = classes.join(' ');
  }

  if (content) {
    if (typeof content === 'string') {
      cardElement.innerHTML = content;
    } else {
      cardElement.appendChild(content);
    }
  }

  children.forEach(child => cardElement.appendChild(child));

  return cardElement;
}
