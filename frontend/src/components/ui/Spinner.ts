interface SpinnerProps {
  className?: string;
}

export function Spinner({ className }: SpinnerProps): HTMLElement {
  const div = document.createElement('div');
  div.className = className || 'animate-spin rounded-full h-5 w-5 border-b-2 border-white';
  return div;
}
