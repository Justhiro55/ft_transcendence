import { Spinner } from './Spinner.js';
import { Text } from '../atoms/Text.js';
import { LoadingSpinnerClassnames } from '../constants/LoadingSpinner.constants.js';

interface LoadingSpinnerProps {
  text?: string;
  className?: string;
  textClassName?: string;
  spinnerClassName?: string;
  id?: string;
}

export function LoadingSpinner({
  text,
  className = LoadingSpinnerClassnames.container,
  textClassName = LoadingSpinnerClassnames.text,
  spinnerClassName,
  id
}: LoadingSpinnerProps): HTMLElement {
  const container = document.createElement('div');
  container.className = className;

  if (id) {
    container.id = id;
  }

  const spinner = Spinner({ className: spinnerClassName });
  container.appendChild(spinner);

  if (text) {
    const textElement = Text({
      as: 'span',
      className: textClassName,
      children: text
    });
    container.appendChild(textElement);
  }

  return container;
}
