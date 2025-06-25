import { ErrorMessageClassnames } from '../constants/DefaultStyle.constants.js';

interface ErrorMessageProps {
  id?: string;
  message?: string;
  className?: string;
}

export function ErrorMessage({ id, message, className }: ErrorMessageProps): HTMLElement {
  const div = document.createElement('div');
  if (id) div.id = id;
  div.className = className || ErrorMessageClassnames.default;
  if (message) div.textContent = message;
  return div;
}
