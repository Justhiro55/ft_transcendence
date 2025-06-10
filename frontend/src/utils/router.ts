import { HomePage } from '../pages/HomePage.js';
import { LoginPage } from '../pages/LoginPage.js';
import { RegisterPage } from '../pages/RegisterPage.js';
import { GamePage } from '../pages/GamePage.js';
import { TournamentListPage } from '../pages/TournamentListPage.js';
import { TournamentDetailPage } from '../pages/TournamentDetailPage.js';
import { ProfilePage } from '../pages/ProfilePage.js';
import { NotFoundPage } from '../pages/NotFoundPage.js';
import { UserStore } from '../store/UserStore.js';

type RouteComponent = new (params?: Record<string, string>) => {
  render(): HTMLElement | Promise<HTMLElement>;
  initialize?(): HTMLElement | Promise<HTMLElement>;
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
    { path: '/tournaments', component: TournamentListPage, requiresAuth: false },
    { path: '/tournament/:id', component: TournamentDetailPage, requiresAuth: true },
    { path: '/profile', component: ProfilePage, requiresAuth: true },
  ];
  private currentComponent: any | null = null;
  private isNavigating: boolean = false;
  private unsubscribe?: () => void;

  private constructor() {
    // Force a token validation on router initialization
    UserStore.debug();

    // Subscribe to authentication state changes
    this.unsubscribe = UserStore.subscribe((state) => {
      // Only handle navigation when authentication state changes
      const currentIsAuth = state.isAuthenticated;
      const path = window.location.pathname;

      if (import.meta.env.DEV) {
        console.log(`Auth state changed: ${currentIsAuth ? 'Authenticated' : 'Not authenticated'}`);
        console.log(`Current path: ${path}`);
      }

      // If user is now authenticated and on auth pages, redirect to home
      if (currentIsAuth &&
          (path === '/auth/login' || path === '/auth/register')) {
        if (import.meta.env.DEV) {
          console.log('Redirecting to home from auth page (now authenticated)');
        }
        this.redirectTo('/');
      }
      // If user is now not authenticated and on protected route, redirect to login
      else if (!currentIsAuth) {
        const route = this.matchRoute(path);
        if (route.requiresAuth) {
          if (import.meta.env.DEV) {
            console.log('Redirecting to login (protected route, not authenticated)');
          }
          this.redirectTo('/auth/login');
        }
      }
    });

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

    // Add a small delay to initial route handling to ensure store is initialized
    setTimeout(() => {
      this.handleRoute();
    }, 100);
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

  private handleRoute(): void {
    if (this.isNavigating) {
      return;
    }

    const path = window.location.pathname;
    const route = this.matchRoute(path);

    if (route.requiresAuth && !UserStore.isAuthenticated()) {
      if (import.meta.env.DEV) {
        console.log(`Route ${path} requires auth but user not authenticated, redirecting to login`);
      }
      this.redirectTo('/auth/login');
      return;
    }

    if ((path === '/auth/login' || path === '/auth/register') && UserStore.isAuthenticated()) {
      if (import.meta.env.DEV) {
        console.log('User already authenticated, redirecting from auth page to home');
      }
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
      this.currentComponent = new route.component(route.params);

      let element: HTMLElement;
      if (this.currentComponent.initialize && typeof this.currentComponent.initialize === 'function') {
        element = await this.currentComponent.initialize();
      } else {
        element = await this.currentComponent.render();
      }

      const appElement = document.getElementById('app');
      if (appElement) {
        appElement.innerHTML = '';
        appElement.appendChild(element);
      }
    } catch (error) {
      console.error('Error rendering route:', error);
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

  destroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    window.removeEventListener('popstate', this.handleRoute.bind(this));
    document.removeEventListener('click', this.handleLinkClick.bind(this));
  }
}
