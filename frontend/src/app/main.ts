import '../shared/styles/index.css';
import { App } from './app.js';

function initApp(): void {
  new App().init();
}

void (document.readyState === 'loading'
  ? document.addEventListener('DOMContentLoaded', initApp)
  : initApp());
