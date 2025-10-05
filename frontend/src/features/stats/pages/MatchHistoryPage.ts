import { BasePage } from '@app/pages/BasePage.js';
import { Router } from '@app/router.js';

export class MatchHistoryPage extends BasePage {
  private router: Router;

  constructor() {
    super();
    this.router = Router.getInstance();
  }

  mount(_target: HTMLElement): void {
    // MatchHistoryPageは統合されたStatsPageにリダイレクト
    this.router.navigate('/stats');
  }

  update(): void {
    // リダイレクトのため実装不要
  }

  unmount(): void {
    // リダイレクトのため実装不要
  }
}