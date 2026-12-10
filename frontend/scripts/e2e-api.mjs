// Serveur isolé des tests navigateur : base et images temporaires, jamais la base réelle.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const backend = resolve(here, '../../backend');
const temp = mkdtempSync(join(tmpdir(), 'portfolio-e2e-'));
const dbFile = join(temp, 'test.db').replaceAll('\\', '/');
const python = process.env.PYTHON || 'python';
const env = {
  ...process.env,
  FLASK_ENV: 'development', FLASK_DEBUG: '0',
  DATABASE_URL: `sqlite:///${dbFile}`,
  SECRET_KEY: 'this-secret-is-for-isolated-e2e-tests-only',
  SMTP_HOST: '', SMTP_USERNAME: '', SMTP_PASSWORD: '', RATELIMIT_STORAGE_URI: 'memory://',
  UPLOAD_FOLDER: join(temp, 'uploads'),
};
for (const args of [['db', 'upgrade'], ['seed']]) {
  const result = spawnSync(python, ['-m', 'flask', '--app', 'run', ...args], { cwd: backend, env, stdio: 'inherit' });
  if (result.status !== 0) {
    rmSync(temp, { recursive: true, force: true });
    process.exit(result.status || 1);
  }
}
const server = spawn(python, ['-m', 'flask', '--app', 'run', 'run', '--host', '127.0.0.1', '--port', '5011', '--no-reload', '--no-debugger'], { cwd: backend, env, stdio: 'inherit' });
const stop = () => { server.kill('SIGTERM'); };
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
server.on('exit', (code) => {
  rmSync(temp, { recursive: true, force: true });
  process.exit(code ?? 0);
});
