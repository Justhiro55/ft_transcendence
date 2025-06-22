import { Section, Text, Button } from '@shared/components/index.js';
import { Router } from '../router.js';
import { NotFoundPageText, NotFoundPageClassnames, NotFoundPageConfig } from '../constants/NotFoundPageConstants.js';

export class NotFoundPage {
  private router: Router;

  constructor() {
    this.router = Router.getInstance();
  }

  public render(): HTMLElement {
    const title = Text({ as: 'h1', className: NotFoundPageClassnames.title, children: NotFoundPageText.title });
    const message = Text({ as: 'p', className: NotFoundPageClassnames.message, children: NotFoundPageText.message });
    const homeButton = Button({
      text: NotFoundPageText.homeButton,
      className: NotFoundPageClassnames.homeButton,
      onClick: () => this.router.navigate(NotFoundPageConfig.routes.home)
    });

    const backButton = Button({
      text: NotFoundPageText.backButton,
      className: NotFoundPageClassnames.backButton,
      onClick: () => this.router.back()
    });
    return Section({
      className: NotFoundPageClassnames.container,
      children: [
        Section({
          className: NotFoundPageClassnames.content,
          children: [title, message, homeButton, backButton]
        })
      ]
    });
  }

  destroy(): void {}
}
