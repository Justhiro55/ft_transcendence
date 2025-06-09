import { Router } from './router.js';

export class App {
  private router: Router;

  constructor() {
    this.router = Router.getInstance();
  }

  async init(): Promise<void> {
    (window as any).router = this.router;
  }
}
