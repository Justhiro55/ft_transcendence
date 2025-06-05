import { HomePage } from '../pages/HomePage';
import { GamePage } from '../pages/GamePage';
import { PlayersPage } from '../pages/PlayersPage';
import { TournamentListPage } from '../pages/TournamentListPage';
import { TournamentDetailPage } from '../pages/TournamentDetailPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ProfilePage } from '../pages/ProfilePage';

type RouteComponent = new (params?: Record<string, string>) => {
  render(): HTMLElement | Promise<HTMLElement>;
  destroy?(): void;
};

type Route = {
  path: string;
  component: RouteComponent;
  params?: Record<string, string>;
  requiresAuth?: boolean;
};

export class Router {
  private static instance: Router;
  private routes: Route[] = [
    { path: '/', component: HomePage },
    { path: '/auth/login', component: LoginPage },
    { path: '/auth/register', component: RegisterPage },
    { path: '/game', component: GamePage, requiresAuth: false },
    { path: '/players', component: PlayersPage, requiresAuth: false },
    { path: '/tournaments', component: TournamentListPage, requiresAuth: false },
    { path: '/tournament/:id', component: TournamentDetailPage, requiresAuth: true },
    { path: '/profile', component: ProfilePage, requiresAuth: true },
  ];
  private currentComponent: any = null;
  private isNavigating: boolean = false;

  private constructor() {
    this.init();
  }

  static getInstance(): Router {
    if (!Router.instance) {
      Router.instance = new Router();
    }
    return Router.instance;
  }

  private init(): void {
    window.addEventListener('popstate', this.handleRoute.bind(this));
    document.addEventListener('click', this.handleLinkClick.bind(this));
    this.handleRoute();
  }

  private handleLinkClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A') {
      const href = target.getAttribute('href');
      if (href && href.startsWith('/')) {
        event.preventDefault();
        this.navigate(href);
      }
    }
  }

  private isAuthenticated(): boolean {
    const token = localStorage.getItem('token');
    if (!token) return false;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (!payload.exp) {
        return true;
      }

      const isValid = payload.exp > Date.now() / 1000;
      if (!isValid) {
        localStorage.removeItem('token');
      }
      return isValid;
    } catch {
      localStorage.removeItem('token');
      return false;
    }
  }

  private handleRoute(): void {
    if (this.isNavigating) {
      return;
    }

    const path = window.location.pathname;
    const route = this.matchRoute(path);

    if (route.requiresAuth && !this.isAuthenticated()) {
      this.redirectTo('/auth/login');
      return;
    }

    if ((path === '/auth/login' || path === '/auth/register') && this.isAuthenticated()) {
      this.redirectTo('/');
      return;
    }

    this.renderRoute(route);
  }

  private matchRoute(path: string): Route {
    for (const route of this.routes) {
      const match = this.pathMatches(route.path, path);
      if (match.matches) {
        return { ...route, params: match.params };
      }
    }
    return { path: '*', component: NotFoundPage };
  }

  private pathMatches(
    routePath: string,
    actualPath: string
  ): { matches: boolean; params: Record<string, string> } {
    const routeParts = routePath.split('/');
    const actualParts = actualPath.split('/');

    if (routeParts.length !== actualParts.length) {
      return { matches: false, params: {} };
    }

    const params: Record<string, string> = {};

    for (let i = 0; i < routeParts.length; i++) {
      const routePart = routeParts[i];
      const actualPart = actualParts[i];

      if (routePart.startsWith(':')) {
        const paramName = routePart.slice(1);
        params[paramName] = actualPart;
      } else if (routePart !== actualPart) {
        return { matches: false, params: {} };
      }
    }

    return { matches: true, params };
  }

  private async renderRoute(route: Route): Promise<void> {
    if (this.currentComponent?.destroy) {
      this.currentComponent.destroy();
    }

    try {
      console.log('Router: Rendering route:', route.path, 'Component:', route.component.name);
      this.currentComponent = new route.component(route.params);

      let element: HTMLElement;
      if (this.currentComponent.initialize && typeof this.currentComponent.initialize === 'function') {
        console.log('Router: Using initialize method');
        element = await this.currentComponent.initialize();
      } else {
        console.log('Router: Using render method');
        element = await this.currentComponent.render();
      }

      const appElement = document.getElementById('app');
      if (appElement) {
        appElement.innerHTML = '';
        appElement.appendChild(element);
      }
      console.log('Router: Route rendered successfully');
    } catch (error) {
      console.error('Error rendering route:', error);

      // 이미 NotFoundPage를 렌더링하려고 하다가 실패한 경우 기본 에러 페이지를 표시
      if (route.component === NotFoundPage) {
        const appElement = document.getElementById('app');
        if (appElement) {
          appElement.innerHTML = `
            <div class="min-h-screen bg-red-100 flex items-center justify-center px-4">
              <div class="max-w-md w-full text-center">
                <h1 class="text-6xl font-bold text-red-500 mb-4">Error</h1>
                <p class="text-xl text-red-700 mb-8">Something went wrong</p>
                <button onclick="window.location.reload()" class="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-lg">
                  Reload Page
                </button>
              </div>
            </div>
          `;
        }
      } else {
        // NotFoundPage로 리다이렉트
        this.renderRoute({ path: '*', component: NotFoundPage });
      }
    }
  }

  navigate(path: string, pushState: boolean = true): void {
    if (pushState) {
      window.history.pushState({}, '', path);
    }
    this.handleRoute();
  }

  private redirectTo(path: string): void {
    this.isNavigating = true;
    window.history.replaceState({}, '', path);
    setTimeout(() => {
      this.isNavigating = false;
      this.handleRoute();
    }, 0);
  }

  back(): void {
    window.history.back();
  }

  forward(): void {
    window.history.forward();
  }

  getCurrentPath(): string {
    return window.location.pathname;
  }
}
