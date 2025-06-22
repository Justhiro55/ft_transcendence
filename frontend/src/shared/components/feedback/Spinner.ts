import { SpinnerClassnames } from '../constants/DefaultStyleConstants.js';

interface SpinnerProps {
  className?: string;
}

export function Spinner({ className }: SpinnerProps): HTMLElement {
  const div = document.createElement('div');
  div.className = className || SpinnerClassnames.default;
  return div;
}
