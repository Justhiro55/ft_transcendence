import './styles/index.css';
import { App } from './utils/app';
import { ErrorComponent } from './components/ErrorComponent';

document.addEventListener('DOMContentLoaded', () => {
  try {
    const appContainer = document.getElementById('app');
    if (!appContainer) {
      document.body.innerHTML = '<div style="color: red; padding: 20px;">Error: App container not found</div>';
      return;
    }

    const app = new App();
    app.init().catch(error => {
      appContainer.innerHTML = '';
      const errorComponent = new ErrorComponent(
        error.message,
        () => window.location.reload()
      );
      appContainer.appendChild(errorComponent.render());
    });
  } catch (error) {
    document.body.innerHTML = '';
    const errorComponent = new ErrorComponent(
      error instanceof Error ? error.message : 'Unknown error',
      () => window.location.reload()
    );
    document.body.appendChild(errorComponent.render());
  }
});
