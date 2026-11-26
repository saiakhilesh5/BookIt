import { spawn } from 'node:child_process';
import { env } from './config/env.js';

if (process.env.NODE_ENV !== 'development' || !env.EMBEDDED_DB || (env.MONGO_URI && process.env.EMBEDDED_DB !== 'true')) {
  console.error('seed:safe only resets the default embedded development database.');
  console.error('Refusing to run with EMBEDDED_DB=auto and a Mongo URI configured.');
  process.exit(1);
}

const child = spawn(process.execPath, ['src/seed.js'], {
  stdio: 'inherit',
  env: { ...process.env, MONGO_URI: '' },
});

child.on('error', (error) => {
  console.error(error);
  process.exit(1);
});
child.on('exit', (code) => process.exit(code ?? 1));
