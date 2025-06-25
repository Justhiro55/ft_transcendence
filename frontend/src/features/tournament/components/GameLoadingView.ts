import { TournamentDetailPageConstants } from '../constants/TournamentDetailPage.constants.js';

export class GameLoadingView {
  private element: HTMLElement;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = TournamentDetailPageConstants.cssClasses.gameLoading;
  }

  render(): HTMLElement {
    this.element.innerHTML = `
      <div class="${TournamentDetailPageConstants.cssClasses.gameLoadingContent}">
        <div class="${TournamentDetailPageConstants.cssClasses.gameLoadingTitle}">${TournamentDetailPageConstants.messages.gameStarting}</div>
        <div class="${TournamentDetailPageConstants.cssClasses.gameLoadingSubtitle}">${TournamentDetailPageConstants.messages.gameLoadingSubtitle}</div>
      </div>
    `;

    return this.element;
  }

  destroy(): void {
    this.element.innerHTML = '';
  }
}
