import { HomePage } from '../pages/HomePage';
import { GamePage } from '../pages/GamePage';
import { PlayersPage } from '../pages/PlayersPage';
import { PlayerDetailPage } from '../pages/PlayerDetailPage';
import { PlayerEditPage } from '../pages/PlayerEditPage';
import { TournamentPage } from '../pages/TournamentPage';

type Route = {
  path: string;
  component: any;
  params?: Record<string, string>;
};

export class Router {
  private static instance: Router;
  private routes: Route[] = [];
  private appElement: HTMLElement | null = null;
  private currentPage: any = null;
  private initialized: boolean = false;

  private constructor() {
    this.appElement = document.getElementById('app');
    this.setupEventListeners();
  }

  public static getInstance(): Router {
    if (!Router.instance) {
      Router.instance = new Router();
    }
    return Router.instance;
  }

  private setupEventListeners(): void {
    window.addEventListener('popstate', () => {
      this.handleRouteChange().catch(error => {});
    });

    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');

      if (anchor && anchor.getAttribute('href')?.startsWith('/')) {
        e.preventDefault();
        this.navigateTo(anchor.getAttribute('href') || '/').catch(error => {});
      }
    });

    window.addEventListener('app:navigation', () => {
      this.handleRouteChange().catch(error => {});
    });
  }

  public async initRoutes(): Promise<void> {
    if (this.initialized) {
      return;
    }

    this.routes = [
      { path: '/', component: HomePage },
      { path: '/game', component: GamePage },
      { path: '/players', component: PlayersPage },
      { path: '/players/:id', component: PlayerDetailPage },
      { path: '/players/:id/edit', component: PlayerEditPage },
      { path: '/tournament', component: TournamentPage }
    ];

    this.initialized = true;
    await this.handleRouteChange();
  }

  public async navigateTo(path: string): Promise<void> {
    window.history.pushState({}, '', path);
    await this.handleRouteChange();
  }

  private async handleRouteChange(): Promise<void> {
    const path = window.location.pathname;

    let matchedRoute: Route | undefined;
    const params: Record<string, string> = {};

    for (const route of this.routes) {
      if (route.path === path) {
        matchedRoute = { ...route };
        break;
      }
    }

    if (!matchedRoute) {
      const sortedRoutes = [...this.routes].sort((a, b) => {
        const aSegments = a.path.split('/').filter(Boolean).length;
        const bSegments = b.path.split('/').filter(Boolean).length;
        return bSegments - aSegments;
      });

      for (const route of sortedRoutes) {
        if (!route.path.includes(':')) continue;

        const routeParts = route.path.split('/').filter(Boolean);
        const pathParts = path.split('/').filter(Boolean);

        if (pathParts.length < routeParts.length) {
          continue;
        }

        let isMatch = true;
        const routeParams: Record<string, string> = {};

        for (let i = 0; i < routeParts.length; i++) {
          if (i >= pathParts.length) {
            isMatch = false;
            break;
          }

          if (routeParts[i].startsWith(':')) {
            const paramName = routeParts[i].substring(1);
            routeParams[paramName] = pathParts[i];
          } else if (routeParts[i] !== pathParts[i]) {
            isMatch = false;
            break;
          }
        }

        if (isMatch) {
          if (routeParts.length === pathParts.length) {
            matchedRoute = { ...route, params: routeParams };
            break;
          } else if (!matchedRoute) {
            matchedRoute = { ...route, params: routeParams };
          }
        }
      }
    }

    if (!matchedRoute) {
      matchedRoute = { ...this.routes[0] };
    }

    if (!matchedRoute) {
      matchedRoute = {
        path: '/',
        component: this.routes[0]?.component || (() => {
          const div = document.createElement('div');
          div.innerHTML = '<h1>Error: No routes defined</h1>';
          return div;
        })
      };
    }
    await this.renderPage(matchedRoute);
  }

  private async renderPage(route: Route): Promise<void> {
    if (!this.appElement) {
      return;
    }

    if (this.currentPage && typeof this.currentPage.destroy === 'function') {
      try {
        this.currentPage.destroy();
      } catch (error) {}
    }

    try {
      this.currentPage = new route.component(route.params);
      this.appElement.innerHTML = '';

      const renderedElement = this.currentPage.render();

      if (renderedElement instanceof Promise) {
        try {
          const element = await renderedElement;
          this.appElement.appendChild(element);
        } catch (error) {
          this.appElement.innerHTML = '<div class="error">Error loading page</div>';
          throw error;
        }
      } else {
        this.appElement.appendChild(renderedElement);
      }
    } catch (error) {
      this.appElement.innerHTML = '<div class="error">Error loading page</div>';
      throw error;
    }
  }

  private showErrorPage(message: string): void {
    if (!this.appElement) return;

    this.appElement.innerHTML = `
      <div class="error-page">
        <h1>An error occurred</h1>
        <p>${message}</p>
        <button id="error-retry">Retry</button>
      </div>
    `;

    document.getElementById('error-retry')?.addEventListener('click', () => {
      this.handleRouteChange().catch(() => {});
    });
  }
}
