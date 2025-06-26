export interface ButtonProps {
  text: string;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  id?: string;
  onClick?: (event: MouseEvent) => void;
  ariaLabel?: string;
}

export function Button({ text, className, type = 'button', id, onClick, ariaLabel }: ButtonProps): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = type;
  btn.textContent = text;
  if (className) btn.className = className;
  if (id) btn.id = id;
  if (onClick) btn.addEventListener('click', onClick);
  if (ariaLabel) btn.setAttribute('aria-label', ariaLabel);
  return btn;
}
