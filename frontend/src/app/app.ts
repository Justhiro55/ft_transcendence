import { Router } from './router.js';

export class App {
  private router: Router;

  constructor() {
    this.router = Router.getInstance();
  }

  init() {
    interface CustomWindow extends Window {
      router?: unknown;
    }
    (window as CustomWindow).router = this.router;
  }
}
