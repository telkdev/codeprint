// Entry point when the UI is served by scorer.mjs.
import { mount } from './app.js';
import { httpTransport } from './transport.js';

mount(document.getElementById('app'), httpTransport());
