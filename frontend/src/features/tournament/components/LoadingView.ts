import { Header, Footer, Container } from '@shared/components/index.js';
import { TournamentDetailPageConstants } from '../constants/TournamentDetailPage.constants.js';

export class LoadingView {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = TournamentDetailPageConstants.cssClasses.container;
    this.header = new Header();
    this.footer = new Footer();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const container = Container({
      className: TournamentDetailPageConstants.cssClasses.container,
      children: [
        this.header.render(),
        (() => {
          const main = document.createElement('main');
          main.className = TournamentDetailPageConstants.cssClasses.loadingMain;
          main.textContent = TournamentDetailPageConstants.messages.loading;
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
