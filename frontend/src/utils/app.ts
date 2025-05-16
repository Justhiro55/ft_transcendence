import { Router } from './router';

export class App {
  private router: Router;

  constructor() {
    this.router = Router.getInstance();
  }

  public async init(): Promise<void> {
    try {
      await this.router.initRoutes();
    } catch (error) {
      throw error;
    }
  }
}
