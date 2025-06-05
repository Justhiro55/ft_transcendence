import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { Tournament } from '../components/Tournament.js';
import { PongGame } from '../components/PongGame.js';

interface Player {
  id: number;
  alias: string;
}

export class TournamentPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private tournament: Tournament;
  private gameArea: HTMLElement;
  private currentGame: PongGame | null = null;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'min-h-screen flex flex-col';
    this.header = new Header();
    this.footer = new Footer();
    this.gameArea = document.createElement('div');
    this.gameArea.className = 'h-96 bg-gray-200 border border-gray-300 rounded-lg';

    this.tournament = new Tournament(this.startGame.bind(this));
  }

  private startGame(player1: Player, player2: Player): void {
    this.currentGame = new PongGame({
      player1Name: player1.alias,
      player2Name: player2.alias,
      player1Color: 'red',
      player2Color: 'blue',
      winningScore: 5,
      showControls: true,
      showResetButton: false,
      onGameEnd: async (leftScore: number, rightScore: number) => {
        await this.tournament.updateMatchResult(leftScore, rightScore);
        this.gameArea.className = 'hidden';
      }
    });

    this.renderGameArea();
    this.currentGame.startGame();

    this.gameArea.scrollIntoView({ behavior: 'smooth' });
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'flex-grow container mx-auto px-4 py-8';

    const pageTitle = document.createElement('h1');
    pageTitle.className = 'text-3xl font-bold mb-6';
    pageTitle.textContent = 'Pong Tournament';

    main.appendChild(pageTitle);
    main.appendChild(this.tournament.render());
    main.appendChild(this.gameArea);

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    return this.element;
  }

  private renderGameArea(): void {
    if (!this.currentGame) return;

    this.gameArea.innerHTML = '';

    const gameElement = this.currentGame.render();

    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'mt-4 flex justify-center gap-4';

    const resetMatchButton = document.createElement('button');
    resetMatchButton.className = 'bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-md transition duration-200';
    resetMatchButton.textContent = 'Reset Match';
    resetMatchButton.addEventListener('click', () => {
      if (this.currentGame) {
        this.currentGame.startGame(); // Restart the current match
        // Optional: Update UI if needed, e.g., score display
      }
    });

    const endMatchButton = document.createElement('button');
    endMatchButton.className = 'bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
    endMatchButton.textContent = 'End Match';
    endMatchButton.addEventListener('click', async () => {
      if (this.currentGame) {
        const scores = this.currentGame.getScores();
        await this.tournament.updateMatchResult(scores.left, scores.right);
        this.gameArea.className = 'hidden';
      }
    });

    buttonContainer.appendChild(resetMatchButton);
    buttonContainer.appendChild(endMatchButton);

    this.gameArea.appendChild(gameElement);
    this.gameArea.appendChild(buttonContainer);
  }

  destroy(): void {
    if (this.currentGame) {
      this.currentGame.destroy();
    }
  }
}
