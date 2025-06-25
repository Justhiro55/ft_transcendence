import { Page } from '@shared/components/layout/Page.js';
import { Container } from '@shared/components/layout/Container.js';
import { Section } from '@shared/components/layout/Section.js';
import { Text } from '@shared/components/atoms/Text.js';
import { PongGame } from '../components/PongGame.js';
import { GameStore } from '../store/GameStore.js';
import type { DefaultPongConfig, PongGameConfig } from '../types/index.js';
import {
  GamePageClassnames,
  GamePageText,
  GamePageConfig,
} from '../constants/GamePage.constants.js';
import { BasePage } from '@app/pages/BasePage.js';

export class GamePage extends BasePage {
  private pongGame: PongGame | null = null;
  private gameContainer: HTMLElement | null = null;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super();
  }

  mount(target: HTMLElement): void {
    if (!this.element) {
      this.element = this.createPageElement();
    }
    target.appendChild(this.element);

    this.initializeGame();
    this.subscribeToStore();
  }

  update(): void {
    if (!this.pongGame) return;
    const scores = GameStore.getScores();
    this.pongGame.setScores(scores.left, scores.right);
  }

  unmount(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.pongGame) {
      this.pongGame.destroy();
      this.pongGame = null;
    }
    this.element?.remove();
    this.element = null;
  }

  private createPageElement() {
    const main = Section({
      className: GamePageClassnames.mainSection,
      children: [
        Container({
          children: [
            Text({
              as: 'h1',
              children: GamePageText.title,
              className: GamePageClassnames.title,
            }),
            Text({
              as: 'p',
              children: GamePageText.subtitle,
              className: GamePageClassnames.subtitle,
            }),
            this.createGameContainer(),
          ],
        }),
      ],
    });

    return Page({
      className: GamePageClassnames.pageContainer,
      children: [main],
      onDestroy: () => this.unmount(),
    });
  }

  private createGameContainer(): HTMLElement {
    const el = Container({
      className: GamePageClassnames.gameContainer,
      children: [],
    });
    el.id = GamePageConfig.gameContainerId;
    this.gameContainer = el;
    return el;
  }

  private initializeGame() {
    if (!this.gameContainer) {
      console.error('Game container not found');
      return;
    }

    const plainDefaultConfig = JSON.parse(
      JSON.stringify(GamePageConfig.defaultPongConfig),
    ) as DefaultPongConfig;

    const gameConfig: PongGameConfig = {
      ...plainDefaultConfig,
      gameId: `game-${Date.now()}`,
      onGameEnd: winnerId => {
        console.log(`Game ended. Winner: ${winnerId}`);
      },
      onScoreChange: (leftScore: number, rightScore: number) => {
        GameStore.updateScore(plainDefaultConfig.player1Id, leftScore);
        GameStore.updateScore(plainDefaultConfig.player2Id, rightScore);
      },
    };

    this.pongGame = new PongGame(gameConfig);
    this.gameContainer.appendChild(this.pongGame.render());
    this.pongGame.startGame();
  }

  private subscribeToStore() {
    this.unsubscribe = GameStore.subscribe(() => this.update());
  }
}
