import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const consumer = await mkdtemp(join(tmpdir(), 'agent-loader-consumer-'));

try {
  // CI has already built and verified the bundles. Pack those exact files.
  execFileSync('npm', ['pack', '--ignore-scripts', '--offline', '--pack-destination', consumer], {
    cwd: root, stdio: 'inherit',
  });
  const archives = (await readdir(consumer)).filter(name => name.endsWith('.tgz'));
  assert.equal(archives.length, 1);
  await writeFile(join(consumer, 'package.json'), '{"private": true, "type": "module"}');
  execFileSync('npm', [
    'install', './' + archives[0], '--offline', '--ignore-scripts', '--no-audit', '--no-fund',
    '--cache', join(consumer, 'empty-cache'),
  ], { cwd: consumer, stdio: 'inherit' });

  const modules = join(consumer, 'node_modules');
  const name = 'agent-curve-loaders';
  const pkg = join(modules, name);
  const manifest = JSON.parse(await readFile(join(pkg, 'package.json'), 'utf8'));
  assert.equal(manifest.name, name);
  assert.equal(manifest.license, 'MIT');
  assert.deepEqual(Object.keys(manifest.dependencies ?? {}), []);
  for (const peer of ['react', 'vue']) {
    assert.equal(manifest.peerDependenciesMeta[peer].optional, true);
  }
  assert.deepEqual((await readdir(modules)).filter(n => !n.startsWith('.')), [name]);

  const required = [
    'package.json', 'LICENSE', 'README.md', 'agent-curve-loaders.global.js',
    'core.js', 'core.d.ts', 'react.js', 'react.d.ts', 'vue.js', 'vue.d.ts',
  ];
  const allowed = new Set([...required, 'README.zh-CN.md', 'CHANGELOG.md']);
  const files = await readdir(pkg);
  for (const file of required) assert.ok(files.includes(file), 'Missing package file: ' + file);
  for (const file of files) assert.ok(allowed.has(file), 'Unexpected package file: ' + file);

  // Run from the consumer, so package self-resolution cannot mask missing exports.
  execFileSync(process.execPath, ['--input-type=module', '--eval', `
    import assert from 'node:assert/strict';
    assert.equal(typeof document, 'undefined');
    globalThis.fetch = () => { throw new Error('Unexpected network request'); };
    const before = new Set(Reflect.ownKeys(globalThis));
    const { curves, states, createLoader, renderSVG } = await import('agent-curve-loaders');
    assert.equal(typeof createLoader, 'function');
    assert.equal(curves.length, 24);
    assert.equal(states.length, 5);
    for (const curve of curves) {
      for (const state of states) {
        const svg = renderSVG({ curve, state, size: 48, color: '#123abc' });
        assert.match(svg, /^<svg [^>]*width="48"[^>]*>/);
        assert.ok(svg.includes('#123abc') && /<(path|circle) /.test(svg) && svg.endsWith('</svg>'));
        assert.doesNotMatch(svg, /NaN|Infinity|<script|<image/);
        const gradient = { from: '#03c', to: '#fb2', angle: 33 };
        const tinted = renderSVG({ curve, state, gradient });
        assert.match(tinted, /<linearGradient/);
        assert.doesNotMatch(tinted, /NaN|Infinity|<script|<image/);
      }
    }
    assert.deepEqual(Reflect.ownKeys(globalThis).filter(key => !before.has(key)), []);
  `], { cwd: consumer, stdio: 'inherit' });

  console.log('Offline package check passed. Rendered 240 SVGs without React, Vue, or a DOM.');
} finally {
  await rm(consumer, { recursive: true, force: true });
}
