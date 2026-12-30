# Agent Curve Loaders

[简体中文](README.zh-CN.md) · [Playground](https://arszr.github.io/agent-curve-loaders/?lang=en) · [Offline HTML](https://github.com/Arszr/agent-curve-loaders/releases/download/v1.0.0/Curve-Loaders.html)

Show what an agent is doing with one Canvas indicator. Choose from 12 curves, then change its state as your task progresses. The core has no runtime dependencies. React and Vue 3 adapters and TypeScript declarations are included.

[![Curves changing shape as the task progresses](https://raw.githubusercontent.com/Arszr/agent-curve-loaders/main/curves.gif)](https://arszr.github.io/agent-curve-loaders/?lang=en)

- [Playground](https://arszr.github.io/agent-curve-loaders/?lang=en) — Adjust color, size and speed, copy a code snippet, share a configuration or export a transparent SVG.
- [Palette extractor](https://arszr.github.io/agent-curve-loaders/examples/palette.html?lang=en) — Try a real task. The loader follows image decoding and color extraction in your browser. Images stay on your device.
- [Agent demo](https://arszr.github.io/agent-curve-loaders/demo.html?lang=en) — Follow a scripted checkout test repair. The demo simulates the conversation, test results and edits without calling an AI model or modifying files.

## Install from GitHub Releases

Use npm to install the v1.0.0 package directly from GitHub.

```sh
npm install --allow-remote=root https://github.com/Arszr/agent-curve-loaders/releases/download/v1.0.0/agent-curve-loaders-1.0.0.tgz
```

The flag enables direct URL dependencies for this command. If npm 12 reports `EALLOWREMOTE` on a clean install, use `npm ci --allow-remote=root` after reviewing the URLs in your project. You can also [download the tarball](https://github.com/Arszr/agent-curve-loaders/releases/download/v1.0.0/agent-curve-loaders-1.0.0.tgz) and run `npm install ./agent-curve-loaders-1.0.0.tgz` from the same directory.

Use the root import for vanilla JavaScript. The optional adapters use your app's React 18+ or Vue 3.3+ installation.

## Vanilla JavaScript

This example checks a local JSON file. Completion and error follow the actual file read and parse. Place the module in a bundled app after the document body is available.

```js
import { createLoader } from 'agent-curve-loaders';

const input = document.createElement('input');
input.type = 'file';
input.accept = '.json';
const canvas = document.createElement('canvas');
const message = document.createElement('span');
message.setAttribute('role', 'status');
document.body.append(input, canvas, message);

const loader = createLoader(canvas, { curve: 'rose', state: 'waiting' });
function show(state, text) {
  loader.update({ state });
  message.textContent = text;
}
show('waiting', 'Choose a JSON file');

input.onchange = async () => {
  const file = input.files[0];
  if (!file) return;
  input.disabled = true;
  show('working', 'Checking JSON');
  try {
    JSON.parse(await file.text());
    show('done', 'Valid JSON');
  } catch {
    show('error', 'Could not read or parse the file');
  } finally {
    input.disabled = false;
  }
};
```

For a plain HTML page, copy `agent-curve-loaders.global.js` from the package, load it with a classic script tag and replace the import with `const { createLoader } = AgentCurveLoaders;`.

## React

Pass the current task state and a human-readable message to this component. The adapter updates the existing canvas when props change and cleans up on unmount.

```tsx
import { AgentLoader } from 'agent-curve-loaders/react';
import type { LoaderState } from 'agent-curve-loaders';

type Props = { state: LoaderState; message: string };

export function TaskStatus({ state, message }: Props) {
  return (
    <div role="status">
      <AgentLoader curve="rose" state={state} size={32} color="#6366f1" />
      {message}
    </div>
  );
}
```

## Vue 3

Use the same props in a single-file component. Vue handles cleanup on unmount.

```vue
<script setup lang="ts">
import { AgentLoader } from 'agent-curve-loaders/vue';
import type { LoaderState } from 'agent-curve-loaders';

defineProps<{ state: LoaderState; message: string }>();
</script>

<template>
  <div role="status">
    <AgentLoader curve="rose" :state="state" :size="32" color="#6366f1" />
    {{ message }}
  </div>
</template>
```

## Options

`createLoader(canvas, options)` and both components accept these options. The root module also exports the `curves` and `states` arrays.

| Option | Default | Accepted values |
| --- | --- | --- |
| `curve` | `rose` | `rose`, `lemniscate`, `spirograph`, `knot`, `superellipse`, `ripple`, `circle`, `moon`, `three`, `precession`, `lorenz`, `harmonograph` |
| `state` | `thinking` | `thinking`, `working`, `waiting`, `done`, `error` |
| `size` | `32` | 8–512 CSS pixels |
| `color` | `#6366f1` | `#rgb` or `#rrggbb` |
| `speed` | `1` | 0.1–4× playback speed |
| `paused` | `false` | Boolean |
| `label` | `''` | Accessible name for a standalone canvas |

When adjacent text already describes the status, leave `label` empty to hide the decorative canvas from screen readers. For live updates, put the text in a `role="status"` region. The loader respects `prefers-reduced-motion` and pauses when the document is hidden.

## Controller and SVG

`createLoader` returns a controller.

| Method | Effect |
| --- | --- |
| `update({ state: 'done' })` | Change only the supplied options. Pass `undefined` to reset an option to its default. |
| `replay()` | Restart the current animation. |
| `toSVG()` | Return the displayed frame as a static SVG string, including any transition in progress. |
| `destroy()` | Stop drawing and release listeners. Call this when removing a vanilla JS canvas. |

For server-side rendering, `renderSVG` returns a static snapshot of the requested state with its transition complete. It requires no DOM.

```js
import { renderSVG } from 'agent-curve-loaders';

const svg = renderSVG({ curve: 'knot', state: 'working', size: 48, color: '#00866c' });
```

## Motion and credits

Closed curves use 240 points spaced by arc length. A state change interpolates the points over 520 ms at 1× speed. For example, the rose has three petals while thinking, five while working and four while waiting. Every family draws a check for completion or a cross for an error. Precession, Lorenz and the harmonograph use live simulations.

Independently implemented from the [original video](https://www.douyin.com/video/7721164613659725098) and [technical notes](https://bonjour.bio/posts/6b2149f80b6bbe2c99f5f8d4) by 枯白啃设计. Some motion periods were estimated from the video. The preview was recorded from this project.

[MIT License](LICENSE) © Arszr · [Contributing](https://github.com/Arszr/agent-curve-loaders/blob/main/CONTRIBUTING.md)
