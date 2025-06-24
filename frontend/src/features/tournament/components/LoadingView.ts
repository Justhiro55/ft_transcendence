import { Header, Footer, Container } from '@shared/components/index.js';
import { TournamentDetailPageConstants } from '../constants/TournamentDetailPageConstants.js';

export class LoadingView {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = TournamentDetailPageConstants.CSS_CLASSES.CONTAINER;
    this.header = new Header();
    this.footer = new Footer();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const container = Container({
      className: TournamentDetailPageConstants.CSS_CLASSES.CONTAINER,
      children: [
        this.header.render(),
        (() => {
          const main = document.createElement('main');
          main.className = TournamentDetailPageConstants.CSS_CLASSES.LOADING_MAIN;
          main.textContent = TournamentDetailPageConstants.MESSAGES.LOADING;
          return main;
        })(),
        this.footer.render()
      ]
    });

    this.element.appendChild(container);
    return this.element;
  }

  destroy(): void {
    this.header.destroy();
  }
}
