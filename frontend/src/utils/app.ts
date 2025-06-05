import { Router } from './router.js';

export class App {
  private router: Router;

  constructor() {
    this.router = Router.getInstance();
  }

  async init(): Promise<void> {
    console.log('App: Initializing...');

    (window as any).router = this.router;

    console.log('App: Initialization complete');
  }
}
