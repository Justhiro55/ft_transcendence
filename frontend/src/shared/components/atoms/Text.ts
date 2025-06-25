import { TextDefaults, TextElements } from './constants/Text.constants.js';

interface TextProps {
  as?: keyof typeof TextElements;
  className?: string;
  children: string;
}

export function Text({ as = TextDefaults.as, className, children }: TextProps): HTMLElement {
  const el = document.createElement(as);
  if (className) el.className = className;
  el.textContent = children;
  return el;
}
