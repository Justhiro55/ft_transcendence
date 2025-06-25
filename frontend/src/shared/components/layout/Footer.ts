import { FooterText, FooterClassnames } from '../constants/Footer.constants.js';

export class Footer {
  private element: HTMLElement;

  constructor() {
    this.element = document.createElement('footer');
    this.element.className = FooterClassnames.footer;
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const container = document.createElement('div');
    container.className = FooterClassnames.container;

    const copyright = document.createElement('p');
    copyright.className = FooterClassnames.copyright;
    copyright.textContent = FooterText.copyright.replace('2024', new Date().getFullYear().toString());

    container.appendChild(copyright);
    this.element.appendChild(container);

    return this.element;
  }
}
