import { HomePage } from './pages/HomePage.js';
import { LoginPage } from '@features/auth/pages/LoginPage.js';
import { RegisterPage } from '@features/auth/pages/RegisterPage.js';
import { GamePage } from '@features/game/pages/GamePage.js';
import { InviteGamePage } from '@features/game/pages/InviteGamePage.js';
import { TournamentListPage } from '@features/tournament/pages/TournamentListPage.js';
import { TournamentDetailPage } from '@features/tournament/pages/TournamentDetailPage.js';
import { ProfilePage } from '@features/user/pages/ProfilePage.js';
import { ProfileViewPage } from '@features/user/pages/ProfileViewPage.js';
import { ChatPage } from '@features/chat/pages/ChatPage.js';
import { StatsPage } from '@features/stats/pages/StatsPage.js';
import { MatchHistoryPage } from '@features/stats/pages/MatchHistoryPage.js';
import { NotFoundPage } from './pages/NotFoundPage.js';
import { ErrorPage } from './pages/ErrorPage.js';
import { UserStore } from '@features/user/store/UserStore.js';
import { NavigationProgress } from '@shared/components/index.js';
import { BasePage } from './pages/BasePage.js';

type RouteComponent = new (params?: Record<string, string>) => BasePage;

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
    {
      path: '/tournaments',
      component: TournamentListPage,
      requiresAuth: false,
    },
    {
      path: '/tournament/:id',
      component: TournamentDetailPage,
      requiresAuth: true,
    },
    { path: '/profile', component: ProfilePage, requiresAuth: true },
    { path: '/profile/:id', component: ProfileViewPage, requiresAuth: true },
    { path: '/stats', component: StatsPage, requiresAuth: true },
    { path: '/stats/:id', component: StatsPage, requiresAuth: true },
    { path: '/match-history', component: MatchHistoryPage, requiresAuth: true },
    { path: '/chat', component: ChatPage, requiresAuth: true },
    {
      path: '/game/invite/:token',
      component: InviteGamePage,
      requiresAuth: false,
    },
  ];
  private currentComponent: BasePage | null = null;
  private isNavigating: boolean = false;
  private unsubscribe?: () => void;
  private navigationProgress: NavigationProgress;

  private constructor() {
    this.navigationProgress = new NavigationProgress();
    this.navigationProgress.mount();

    this.unsubscribe = UserStore.subscribe(state => {
      const currentIsAuth = state.isAuthenticated;
      const path = window.location.pathname;

      if (
        currentIsAuth &&
        (path === '/auth/login' || path === '/auth/register')
      ) {
        if (import.meta.env.DEV) {
          console.log('Redirecting to home from auth page (now authenticated)');
        }
        this.redirectTo('/');
      } else if (!currentIsAuth) {
        const route = this.matchRoute(path);
        if (route.requiresAuth) {
          if (import.meta.env.DEV) {
            console.log(
              'Redirecting to login (protected route, not authenticated)'
            );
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

    setTimeout(() => {
      void this.handleRoute();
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
        console.log(
          `Route ${path} requires auth but user not authenticated, redirecting to login`
        );
      }
      this.redirectTo('/auth/login');
      return;
    }

    if (
      (path === '/auth/login' || path === '/auth/register') &&
      UserStore.isAuthenticated()
    ) {
      if (import.meta.env.DEV) {
        console.log(
          'User already authenticated, redirecting from auth page to home'
        );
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

  private renderRoute(route: Route): void {
    this.navigationProgress.start();

    if (this.currentComponent) {
      this.currentComponent.unmount();
    }

    try {
      const appElement = document.getElementById('app');
      if (!appElement) {
        throw new Error("Root element '#app' not found");
      }

      // Special handling for ChatPage to pass global ChatStore
      if (route.component === ChatPage) {
        this.currentComponent = new ChatPage();
        // Pass route params if needed
        if (route.params) {
          (this.currentComponent as any).params = route.params;
        }
      } else {
        this.currentComponent = new route.component(route.params);
      }

      this.currentComponent.mount(appElement);

      this.navigationProgress.complete();
    } catch (error) {
      console.error('Error rendering route:', error);
      this.navigationProgress.error();

      const errorComponent = new ErrorPage({
        error: error instanceof Error ? error.message : String(error),
      });
      const appElement = document.getElementById('app');
      if (appElement) {
        appElement.innerHTML = '';
        errorComponent.mount(appElement);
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
      void this.handleRoute();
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
