interface SectionProps {
  className?: string;
  children: HTMLElement[];
}

export function Section({ className, children }: SectionProps): HTMLElement {
  const el = document.createElement('section');
  if (className) el.className = className;
  children.forEach(child => el.appendChild(child));
  return el;
}
