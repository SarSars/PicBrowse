import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { DEFAULT_PORT, DEFAULT_RECENT_DAYS, parseRecentDays } from '../src/config.js';
import { makeTree, projectDir, removeTree } from './helpers.js';

describe('parseRecentDays', () => {
  it('defaults to 7 days when nothing is set', () => {
    assert.equal(DEFAULT_RECENT_DAYS, 7);
    for (const unset of [undefined, null, '']) assert.equal(parseRecentDays(unset), 7);
  });

  it('accepts numbers and numeric strings, including 0 (off)', () => {
    assert.equal(parseRecentDays(30), 30);
    assert.equal(parseRecentDays('14'), 14);
    assert.equal(parseRecentDays('0'), 0);
    assert.equal(parseRecentDays(1.5), 1.5);
  });

  it('rejects negative and non-numeric values', () => {
    for (const bad of [-1, '-3', 'week', 'NaN', 'Infinity']) {
      assert.throws(() => parseRecentDays(bad), /recentDays must be a number of days/);
    }
  });
});

// loadConfig() reads the environment and exits on bad settings, so run it in a child process.
describe('loadConfig', () => {
  let root;
  let configFile;
  before(async () => {
    root = await makeTree({ Photos: {}, '.cache': {} });
    configFile = path.join(root, 'config.json');
  });
  after(() => removeTree(root));

  async function load(fileConfig, env = {}) {
    await fs.writeFile(configFile, JSON.stringify({
      mediaRoot: path.join(root, 'Photos'),
      thumbCacheDir: path.join(root, '.cache'),
      ...fileConfig,
    }));
    const script = "import('./src/config.js').then(({ loadConfig }) => { const c = loadConfig(); console.log(JSON.stringify({ port: c.port, recentDays: c.recentDays })); })";
    const childEnv = { ...process.env, PICBROWSE_CONFIG: configFile, ...env };
    for (const k of ['PORT', 'PICBROWSE_RECENT_DAYS', 'PICBROWSE_MEDIA_ROOT']) if (!(k in env)) delete childEnv[k];
    const r = spawnSync(process.execPath, ['-e', script], { cwd: projectDir, env: childEnv, encoding: 'utf8' });
    return { status: r.status, out: r.status === 0 ? JSON.parse(r.stdout) : null, err: r.stderr };
  }

  it('defaults to port 5000 and 7 days', async () => {
    assert.equal(DEFAULT_PORT, 5000);
    assert.deepEqual((await load({})).out, { port: 5000, recentDays: 7 });
  });

  it('uses config.json values', async () => {
    assert.deepEqual((await load({ port: 9000, recentDays: 30 })).out, { port: 9000, recentDays: 30 });
  });

  it('lets environment variables override config.json', async () => {
    const r = await load({ port: 9000, recentDays: 30 }, { PORT: '6000', PICBROWSE_RECENT_DAYS: '0' });
    assert.deepEqual(r.out, { port: 6000, recentDays: 0 });
  });

  it('treats empty environment variables as unset', async () => {
    const r = await load({ recentDays: 30 }, { PORT: '', PICBROWSE_RECENT_DAYS: '' });
    assert.deepEqual(r.out, { port: 5000, recentDays: 30 });
  });

  it('stops with a clear message for an invalid number of days', async () => {
    const r = await load({}, { PICBROWSE_RECENT_DAYS: 'week' });
    assert.equal(r.status, 1);
    assert.match(r.err, /recentDays must be a number of days/);
    assert.match(r.err, /PICBROWSE_RECENT_DAYS/);
  });
});
