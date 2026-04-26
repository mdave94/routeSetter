import { applyMigrations } from './index.js';

await applyMigrations();
console.log('Migrations applied');
process.exit(0);
