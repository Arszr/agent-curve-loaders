import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { after, test } from 'node:test';
import { JSDOM } from 'jsdom';

test('both package entry points render accessible canvases on the server', () => {
  // Import in a fresh process with no DOM, even when the main tests use jsdom.
  execFileSync(process.execPath, ['--input-type=module', '--eval', `
    import assert from 'node:assert/strict';
    import { createElement } from 'react';
    import { renderToString } from 'react-dom/server';
    import { h } from 'vue';
    import { renderToString as renderVue } from 'vue/server-renderer';
    import ReactLoader, { AgentLoader as ReactNamed } from 'agent-curve-loaders/react';
    import VueLoader, { AgentLoader as VueNamed } from 'agent-curve-loaders/vue';

    assert.equal(ReactLoader, ReactNamed);
    assert.equal(VueLoader, VueNamed);
    for (const render of [
      props => renderToString(createElement(ReactLoader, props)),
      props => renderVue(h(VueLoader, props)),
    ]) {
      assert.match(await render({}), /aria-hidden="true"/);
      const markup = await render({ label: 'Loading', size: 42, curve: 'moon', gradient: { from: '#123', to: '#fff' } });
      assert.match(markup, /<canvas/);
      assert.match(markup, /aria-label="Loading"/);
      assert.match(markup, /width="42"/);
      assert.doesNotMatch(markup, /aria-hidden|curve=|gradient=/);
    }
  `], { cwd: new URL('..', import.meta.url) });
});

const { window } = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true });
after(() => window.close());
const frames = new Map();
let id = 0;
window.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
window.cancelAnimationFrame = key => frames.delete(key);
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
Object.assign(globalThis, { window, IS_REACT_ACT_ENVIRONMENT: true });
for (const key of [
  'document', 'Element', 'HTMLElement', 'SVGElement', 'HTMLCanvasElement',
  'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia',
]) globalThis[key] = window[key];

const container = document.querySelector('#root');
const noop = () => {};
const context = {
  save: noop, restore: noop, clearRect: noop, beginPath: noop, stroke: noop,
  fill: noop, arc: noop, moveTo: noop, lineTo: noop, closePath: noop,
  rotate: noop, setTransform: noop,
  createLinearGradient() {
    return { stops: [], addColorStop(t, color) { this.stops.push([t, color]); } };
  },
};
window.HTMLCanvasElement.prototype.getContext = () => context;

function tick() {
  const current = Array.from(frames.values());
  frames.clear();
  current.forEach(fn => fn(performance.now()));
}

async function checkLifecycle(render, unmount) {
  await render({ curve: 'rose', state: 'thinking', size: 44, label: 'Thinking', id: 'icon' });
  tick();
  const canvas = container.querySelector('#icon');
  assert.ok(canvas instanceof HTMLCanvasElement);
  assert.equal(canvas.style.width, '44px');
  assert.equal(canvas.getAttribute('aria-label'), 'Thinking');
  assert.equal(canvas.getAttribute('role'), 'img');
  assert.equal(frames.size, 1);

  await render({ curve: 'moon', state: 'working', size: 24, color: '#123abc', paused: true });
  tick();
  assert.equal(container.querySelector('canvas'), canvas);
  assert.equal(canvas.style.width, '24px');
  assert.equal(canvas.hasAttribute('aria-label'), false);
  assert.equal(canvas.getAttribute('aria-hidden'), 'true');
  assert.equal(context.strokeStyle, '#123abc');
  assert.equal(frames.size, 0);

  await render({ curve: 'pulse', gradient: { from: '#123', to: '#abc', angle: 15 }, paused: true });
  assert.deepEqual(context.strokeStyle.stops, [[0, '#123'], [1, '#abc']]);
  assert.equal(canvas.hasAttribute('gradient'), false);
  assert.equal(frames.size, 0);

  await render({});
  tick();
  assert.equal(canvas.style.width, '32px');
  assert.equal(context.strokeStyle.toLowerCase(), '#6366f1');
  assert.equal(frames.size, 1);
  await unmount();
  assert.equal(container.querySelector('canvas'), null);
  assert.equal(frames.size, 0);
}

test('React StrictMode updates, resets and releases a single canvas', async () => {
  const { createElement, createRef, StrictMode, act } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { AgentLoader } = await import('agent-curve-loaders/react');
  const root = createRoot(container);
  const ref = createRef();
  await checkLifecycle(async props => {
    await act(() => root.render(createElement(StrictMode, null, createElement(AgentLoader, { ...props, ref }))));
    assert.equal(ref.current, container.querySelector('canvas'));
  }, () => act(() => root.unmount()));
  assert.equal(ref.current, null);
});

test('Vue 3 updates, resets and releases a single canvas', async () => {
  const { createApp, h, nextTick, shallowRef } = await import('vue');
  const { AgentLoader } = await import('agent-curve-loaders/vue');
  const current = shallowRef();
  const app = createApp({ render: () => h(AgentLoader, current.value) });
  await checkLifecycle(async props => {
    const first = !current.value;
    current.value = props;
    if (first) app.mount(container);
    await nextTick();
  }, () => app.unmount());
});
