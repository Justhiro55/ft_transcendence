import { Page } from '@shared/components/layout/Page.js';
import { Container } from '@shared/components/layout/Container.js';
import { Section } from '@shared/components/layout/Section.js';
import { Text } from '@shared/components/ui/Text.js';
import { PongGame } from '../components/PongGame.js';
import { GameStore } from '../store/GameStore.js';
import type { DefaultPongConfig, PongGameConfig } from '../types/index.js';
import {
  GamePageClassnames,
  GamePageText,
  GamePageConfig,
} from '../constants/GamePageConstants.js';

export class GamePage {
  private page: HTMLElement;
  private pongGame: PongGame | null = null;
  private gameContainer: HTMLElement | null = null;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    this.page = this.createPage();
    this.initializeGame();
    this.subscribeToStore();
  }

  render() {
    return this.page;
  }

  private createPage() {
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
      onDestroy: () => this.destroy(),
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

  private update() {
    if (!this.pongGame) return;
    const scores = GameStore.getScores();
    this.pongGame.setScores(scores.left, scores.right);
  }

  public destroy() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.pongGame) {
      this.pongGame.destroy();
      this.pongGame = null;
    }
  }
}
