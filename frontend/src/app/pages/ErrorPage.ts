import { Router } from '../router.js';
import { ErrorPageText, ErrorPageClassnames, ErrorPageConfig } from '../constants/ErrorPageConstants.js';
import { Text, Button, Container } from '@shared/components/index.js';

export class ErrorPage {
  private error?: Error;
  private router: Router;

  constructor(params?: Record<string, string>) {
    this.router = Router.getInstance();
    if (params?.error) {
      try {
        const parsed: unknown = JSON.parse(decodeURIComponent(params.error));
        if (this.isErrorLike(parsed)) {
          this.error = new Error(parsed.message);
        } else {
          this.error = new Error(String(parsed));
        }
      } catch {
        this.error = new Error(params.error);
      }
    }
  }

  setError(error: Error): void {
    this.error = error;
  }

  private isErrorLike(value: unknown): value is { message: string } {
    return typeof value === 'object' &&
           value !== null &&
           'message' in value &&
           typeof (value as Record<string, unknown>).message === 'string';
  }

  render(): HTMLElement {
    const title = Text({
      as: 'h1',
      className: ErrorPageClassnames.title,
      children: ErrorPageText.title
    });

    const message = Text({
      as: 'p',
      className: ErrorPageClassnames.message,
      children: this.error?.message || ErrorPageText.defaultMessage
    });

    const reloadButton = Button({
      text: ErrorPageText.reloadButton,
      className: ErrorPageClassnames.reloadButton,
      onClick: () => window.location.reload()
    });

    const homeButton = Button({
      text: ErrorPageText.homeButton,
      className: ErrorPageClassnames.homeButton,
      onClick: () => this.router.navigate(ErrorPageConfig.routerActions.home)
    });

    const backButton = Button({
      text: ErrorPageText.backButton,
      className: ErrorPageClassnames.backButton,
      onClick: () => this.router.back()
    });

    const content = Container({
      className: ErrorPageClassnames.content,
      children: [title, message, reloadButton, homeButton, backButton]
    });

    const container = Container({
      className: ErrorPageClassnames.container,
      children: [content]
    });

    return container;
  }
}
