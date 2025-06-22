import { Header } from './Header.js';
import { Footer } from './Footer.js';

interface PageElement extends HTMLElement {
  _destroy?: () => void;
}

export interface PageProps {
  className?: string;
  children: HTMLElement[];
  includeHeader?: boolean;
  includeFooter?: boolean;
  onDestroy?: () => void;
}

export function Page({
  className = '',
  children,
  includeHeader = true,
  includeFooter = true,
  onDestroy
}: PageProps): HTMLElement {
  const pageElement = document.createElement('div') as PageElement;
  pageElement.className = `min-h-screen ${className}`.trim();

  if (includeHeader) {
    pageElement.appendChild(new Header().render());
  }

  children.forEach(child => {
    pageElement.appendChild(child);
  });

  if (includeFooter) {
    pageElement.appendChild(new Footer().render());
  }

  if (onDestroy) {
    pageElement._destroy = onDestroy;
  }

  return pageElement;
}
