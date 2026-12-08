import { config } from '@n8n/node-cli/eslint';
import { createRequire } from 'module';

var require = createRequire(import.meta.url);
var module = { exports: {} };

export default config;
