import '../shared/styles/index.css';
import { App } from './app.js';
import { Bootstrap } from './bootstrap.js';

const bootstrap = new Bootstrap();
bootstrap.init();

const app = new App();
app.init();
