import {
  cardDefaultBgColor,
  cardDefaultBorderColor,
  cardBaseClasses,
} from './constants/CardConstants.js';

interface CardProps {
  bgColor?: string;
  borderColor?: string;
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

  // Use the same logic as the original Card component
  if (className) {
    cardElement.className = className;
  } else {
    const classes = [cardBaseClasses, cardDefaultBgColor, cardDefaultBorderColor];
    if (bgColor) classes[1] = bgColor;
    if (borderColor) classes[2] = borderColor;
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
