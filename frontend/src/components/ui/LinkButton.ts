interface LinkButtonProps {
  href: string;
  className?: string;
  children: string;
}

export function LinkButton({ href, className, children }: LinkButtonProps): HTMLAnchorElement {
  const a = document.createElement('a');
  a.href = href;
  if (className) a.className = className;
  a.textContent = children;
  return a;
}
