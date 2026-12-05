import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const appDirectory = process.cwd();
const repositoryDirectory = resolve(appDirectory, '../..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function run(args, cwd) {
  const result = spawnSync(npm, args, { cwd, env: process.env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (process.env.VERCEL_ENV === 'production' && !process.env.DATABASE_URL) {
  throw new Error('Add DATABASE_URL to the Vercel Production environment before deploying.');
}

if (process.env.DATABASE_URL) {
  run(['run', 'db:deploy'], repositoryDirectory);
  run(['run', 'db:seed'], repositoryDirectory);
}

run(['run', 'build'], appDirectory);
