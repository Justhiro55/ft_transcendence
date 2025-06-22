interface LinkProps {
  href: string;
  children: string;
  className?: string;
  target?: string;
  id?: string;
}

export function Link({ href, children, className, target, id }: LinkProps): HTMLAnchorElement {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = children;

  if (className) {
    a.className = className;
  }

  if (target) {
    a.target = target;
  }

  if (id) {
    a.id = id;
  }

  return a;
}
