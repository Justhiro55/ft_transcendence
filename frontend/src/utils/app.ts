import { Router } from './router';

export class App {
  private router: Router;

  constructor() {
    this.router = Router.getInstance();
  }

  public async init(): Promise<void> {
    await this.router.initRoutes();
  }
}
