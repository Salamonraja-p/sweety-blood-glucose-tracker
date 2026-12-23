const { spawnSync } = require('node:child_process');
const path = require('node:path');
const result = spawnSync(process.execPath, [path.join(__dirname, '../node_modules/vitest/vitest.mjs'), 'run', 'tests/database.test.mjs', '--pool=threads', '--maxWorkers=1'], { cwd: path.join(__dirname, '..'), env: { ...process.env, RUN_DATABASE_TESTS: '1' }, stdio: 'inherit' });
process.exitCode = result.status ?? 1;
