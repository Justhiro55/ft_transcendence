interface TextProps {
  as?: keyof HTMLElementTagNameMap;
  className?: string;
  children: string;
}

export function Text({ as = 'span', className, children }: TextProps): HTMLElement {
  const el = document.createElement(as);
  if (className) el.className = className;
  el.textContent = children;
  return el;
}
