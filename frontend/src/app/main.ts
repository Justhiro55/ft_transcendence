import '../shared/styles/index.css';
import { App } from './app.js';
import { Bootstrap } from './bootstrap.js';

const bootstrap = new Bootstrap();
bootstrap.init();

// Make bootstrap available globally for router access
(window as any).bootstrap = bootstrap;

const app = new App();
app.init();
