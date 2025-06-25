import { Section, Text, Button } from '@shared/components/index.js';
import { Router } from '../router.js';
import { NotFoundPageText, NotFoundPageClassnames, NotFoundPageConfig } from '../constants/NotFoundPage.constants.js';
import { BasePage } from './BasePage.js';

export class NotFoundPage extends BasePage {
  private router: Router;

  constructor() {
    super();
    this.router = Router.getInstance();
  }

  mount(target: HTMLElement): void {
    if (!this.element) {
      this.element = this.createPageElement();
    }
    target.appendChild(this.element);
  }

  update(): void {
    // Not needed for this static page
  }

  unmount(): void {
    this.element?.remove();
    this.element = null;
  }

  private createPageElement(): HTMLElement {
    const title = Text({ as: 'h1', className: NotFoundPageClassnames.title, children: NotFoundPageText.title });
    const message = Text({ as: 'p', className: NotFoundPageClassnames.message, children: NotFoundPageText.message });
    const homeButton = Button({
      text: NotFoundPageText.homeButton,
      className: NotFoundPageClassnames.homeButton,
      onClick: () => this.router.navigate(NotFoundPageConfig.routes.home),
    });

    const backButton = Button({
      text: NotFoundPageText.backButton,
      className: NotFoundPageClassnames.backButton,
      onClick: () => this.router.back(),
    });
    return Section({
      className: NotFoundPageClassnames.container,
      children: [
        Section({
          className: NotFoundPageClassnames.content,
          children: [title, message, homeButton, backButton],
        }),
      ],
    });
  }
}
