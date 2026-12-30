import { createRef } from 'react';
import { h } from 'vue';
import {
  createLoader, renderSVG, curves, states,
  type Curve, type LoaderState, type LoaderHandle, type LoaderOptions,
} from 'agent-curve-loaders';
import ReactLoader, { AgentLoader as NamedReactLoader } from 'agent-curve-loaders/react';
import VueLoader, { AgentLoader as NamedVueLoader } from 'agent-curve-loaders/vue';

const curve: Curve = curves[0];
const state: LoaderState = states[0];
const options: LoaderOptions = { curve, state, speed: 1.2, color: '#123abc', size: 40, label: 'Loading' };
const gradient = { from: '#5f31ef', to: '#f36298', angle: 110 };
<ReactLoader curve="pulse" gradient={gradient} />;
h(VueLoader, { curve: 'spiral', gradient });
renderSVG({ curve: 'dna', gradient: null });
// @ts-expect-error A gradient must have two colors
renderSVG({ curve: 'heart', gradient: { from: '#abc' } });
const staticIcon: string = renderSVG(options);
const canvas = document.createElement('canvas');
const handle: LoaderHandle = createLoader(canvas, options);
handle.update({ state: 'working', paused: true });
const svg: string = handle.toSVG();
handle.replay();
handle.destroy();

<ReactLoader {...options} className="inline" ref={createRef<HTMLCanvasElement>()} />;
<NamedReactLoader curve="lorenz" state="thinking" />;
h(VueLoader, { ...options, class: 'inline' });
h(NamedVueLoader, { curve: 'rose', state: 'done' });

// @ts-expect-error Only supported curves may be passed.
createLoader(canvas, { curve: 'typo' });
// @ts-expect-error Size is a number in CSS pixels.
<ReactLoader size="32px" />;
// @ts-expect-error State must be one of the five supported values.
const invalid: InstanceType<typeof VueLoader>['$props'] = { state: 'typo' };
