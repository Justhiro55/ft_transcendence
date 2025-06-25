import { LinkTargets } from './constants/Link.constants.js';

interface LinkProps {
  href: string;
  children: string;
  className?: string;
  target?: keyof typeof LinkTargets;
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
    a.target = LinkTargets[target];
  }

  if (id) {
    a.id = id;
  }

  return a;
}
