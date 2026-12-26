// d8133c3 successfully applied this exact set of migrations to the live DB.
// An exhausted read quota can block even a no-op migration check. Only allow
// that specific failure with an identical target and identical migration files.
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';

const digest = createHash('sha256');
for (const file of ['wrangler.jsonc', ...readdirSync('drizzle').filter(f => f.endsWith('.sql')).sort().map(f => 'drizzle/'+f)]) {
  digest.update(file).update('\0').update(readFileSync(file)).update('\0');
}
const knownLive = digest.digest('hex') === 'd53d2868aa929a0b56cee0cb16cd823d454e2698c6211340f7438552dac27ebd';
const result = spawnSync('npm', ['run', 'db:remote'], {encoding:'utf8'});
if (result.error) throw result.error;
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
if (result.status !== 0) {
  const quota = /exceeded D1's free tier daily row read limit/i.test(result.stdout+result.stderr);
  if (!knownLive || !quota) process.exit(result.status || 1);
  console.warn('D1 read limit reached. Publishing with the unchanged live schema from d8133c3.');
}
