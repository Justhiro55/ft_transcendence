interface ErrorMessageProps {
  id?: string;
  message?: string;
  className?: string;
}

export function ErrorMessage({ id, message, className }: ErrorMessageProps): HTMLElement {
  const div = document.createElement('div');
  if (id) div.id = id;
  div.className = className || 'hidden bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-4';
  if (message) div.textContent = message;
  return div;
}
