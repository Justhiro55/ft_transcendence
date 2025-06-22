interface ContainerProps {
  id?: string;
  className?: string;
  children: HTMLElement[];
}

export function Container({ className, children }: ContainerProps): HTMLElement {
  const el = document.createElement('div');
  if (className) el.className = className;
  children.forEach(child => el.appendChild(child));
  return el;
}
