# Agent Curve Loaders

[简体中文](https://github.com/Arszr/agent-curve-loaders/blob/main/README.zh-CN.md) · [npm](https://www.npmjs.com/package/agent-curve-loaders) · [Playground](https://arszr.github.io/agent-curve-loaders/?lang=en) · [Offline HTML](https://github.com/Arszr/agent-curve-loaders/releases/download/v1.1.0/Curve-Loaders.html)

Choose one of 24 Canvas animations to show when an agent is thinking, working, waiting, done or in an error state. The core has no runtime dependencies. React and Vue 3 adapters and TypeScript declarations are included.

[![24 gradient loaders changing state](https://raw.githubusercontent.com/Arszr/agent-curve-loaders/main/curves.gif)](https://arszr.github.io/agent-curve-loaders/?lang=en)

- [Playground](https://arszr.github.io/agent-curve-loaders/?lang=en) — Choose a solid color or one of six gradient presets. Adjust both colors, angle, size and speed. Copy code, share your settings or export a transparent SVG.
- [Palette extractor](https://arszr.github.io/agent-curve-loaders/examples/palette.html?lang=en) — Try a real task. The loader follows image decoding and color extraction in your browser. Images stay on your device.
- [Agent demo](https://arszr.github.io/agent-curve-loaders/demo.html?lang=en) — Follow a scripted checkout test repair. The demo simulates the conversation, test results and edits without calling an AI model or modifying files.

## Install

```sh
npm install agent-curve-loaders
```

Use the root import for vanilla JavaScript. The optional adapters use your app's React 18+ or Vue 3.3+ installation.

<details>
<summary>Alternatively, install v1.1.0 from GitHub Releases</summary>

```sh
npm install --allow-remote=root https://github.com/Arszr/agent-curve-loaders/releases/download/v1.1.0/agent-curve-loaders-1.1.0.tgz
```

You can also [download the tarball](https://github.com/Arszr/agent-curve-loaders/releases/download/v1.1.0/agent-curve-loaders-1.1.0.tgz) and run `npm install ./agent-curve-loaders-1.1.0.tgz` in the download directory.

</details>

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

const loader = createLoader(canvas, {
  curve: 'bloom',
  state: 'waiting',
  gradient: { from: '#2359ff', to: '#f329b2', angle: 110 },
});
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
      <AgentLoader
        curve="spiral"
        state={state}
        gradient={{ from: '#00cadc', to: '#3044ef', angle: 90 }}
      />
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
    <AgentLoader
      curve="butterfly"
      :state="state"
      :gradient="{ from: '#8a35fc', to: '#ff6240', angle: 135 }"
    />
    {{ message }}
  </div>
</template>
```

## Styles

Version 1.1.0 adds the Motion and Shapes groups. Select a group name to preview an example.

| Group | `curve` values |
| --- | --- |
| [Motion](https://arszr.github.io/agent-curve-loaders/?lang=en&curve=bloom&color=2359ff&to=f329b2&angle=110) | `pulse`, `orbit`, `bloom`, `wave`, `dna`, `eclipse` |
| [Shapes](https://arszr.github.io/agent-curve-loaders/?lang=en&curve=spiral&color=00cadc&to=3044ef&angle=90) | `heart`, `butterfly`, `spiral`, `star`, `lissajous`, `hexagon` |
| [Classic](https://arszr.github.io/agent-curve-loaders/?lang=en&curve=rose&color=6366f1) | `rose`, `lemniscate`, `spirograph`, `knot`, `superellipse`, `ripple`, `circle`, `moon`, `three`, `precession`, `lorenz`, `harmonograph` |

## Options

`createLoader(canvas, options)` and both components accept these options. The root module also exports the `curves` and `states` arrays.

| Option | Default | Accepted values |
| --- | --- | --- |
| `curve` | `rose` | Any style listed above |
| `state` | `thinking` | `thinking`, `working`, `waiting`, `done`, `error` |
| `size` | `32` | 8–512 CSS pixels |
| `color` | `#6366f1` | `#rgb` or `#rrggbb` |
| `gradient` | `null` | `{ from, to, angle? }` or `null` |
| `speed` | `1` | 0.1–4× playback speed |
| `paused` | `false` | Boolean |
| `label` | `''` | Accessible name for a standalone canvas |

Existing solid `color` settings still work. A two-color linear `gradient` overrides `color`. Both `from` and `to` accept `#rgb` or `#rrggbb`. The CSS angle defaults to 135°. At 0° the gradient runs upward, at 90° to the right. Call `loader.update({ gradient: null })` to restore the solid color. SVG snapshots preserve the gradient.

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

The 12 Classic loaders were independently implemented from the [original video](https://www.douyin.com/video/7721164613659725098) and [technical notes](https://bonjour.bio/posts/6b2149f80b6bbe2c99f5f8d4) by 枯白啃设计. Some motion periods were estimated from the video. The 12 Motion and Shapes loaders were designed for this project. The preview uses the same Canvas renderer as the library.

[MIT License](https://github.com/Arszr/agent-curve-loaders/blob/main/LICENSE) © Arszr · [Contributing](https://github.com/Arszr/agent-curve-loaders/blob/main/CONTRIBUTING.md)
