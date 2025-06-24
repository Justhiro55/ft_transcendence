import { TournamentDetailPageConstants } from '../constants/TournamentDetailPageConstants.js';

export class GameLoadingView {
  private element: HTMLElement;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = TournamentDetailPageConstants.CSS_CLASSES.GAME_LOADING;
  }

  render(): HTMLElement {
    this.element.innerHTML = `
      <div class="${TournamentDetailPageConstants.CSS_CLASSES.GAME_LOADING_CONTENT}">
        <div class="${TournamentDetailPageConstants.CSS_CLASSES.GAME_LOADING_TITLE}">${TournamentDetailPageConstants.MESSAGES.GAME_STARTING}</div>
        <div class="${TournamentDetailPageConstants.CSS_CLASSES.GAME_LOADING_SUBTITLE}">${TournamentDetailPageConstants.MESSAGES.GAME_LOADING_SUBTITLE}</div>
      </div>
    `;

    return this.element;
  }

  destroy(): void {
    this.element.innerHTML = '';
  }
}
