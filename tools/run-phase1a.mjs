import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const script = fileURLToPath(new URL('./phase1a.py', import.meta.url));
const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const candidates =
  process.platform === 'win32'
    ? [
        [path.join(root, '.venv', 'Scripts', 'python.exe'), [script, ...args]],
        ['py', ['-3', script, ...args]],
        ['python', [script, ...args]],
      ]
    : [
        [path.join(root, '.venv', 'bin', 'python'), [script, ...args]],
        ['python3', [script, ...args]],
        ['python', [script, ...args]],
      ];

for (const [command, commandArgs] of candidates) {
  const result = spawnSync(command, commandArgs, { stdio: 'inherit' });
  if (result.error?.code === 'ENOENT') continue;
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
}

throw new Error(
  'Python nebyl nalezen. Nainstaluj Python 3 a vytvoř prostředí podle tools/README.md.',
);
