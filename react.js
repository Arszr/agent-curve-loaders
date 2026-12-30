'use client';

import { createElement, forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { createLoader } from './core.js';

export const AgentLoader = forwardRef(function AgentLoader(
  { curve, state, size = 32, color, gradient, speed, paused, label, ...attrs }, ref
) {
  const canvas = useRef(null);
  const instance = useRef(null);
  const name = label ?? attrs['aria-label'];
  useImperativeHandle(ref, () => canvas.current, []);

  // Reuse the same timeline when props change, including during a morph.
  useEffect(() => {
    const options = { curve, state, size, color, gradient, speed, paused, label: name };
    if (instance.current) instance.current.update(options);
    else instance.current = createLoader(canvas.current, options);
  }, [curve, state, size, color, gradient, speed, paused, name]);

  useEffect(() => () => {
    instance.current?.destroy();
    instance.current = null;
  }, []);

  return createElement('canvas', {
    ...attrs,
    ref: canvas,
    width: size,
    height: size,
    role: name ? 'img' : undefined,
    'aria-label': name || undefined,
    'aria-hidden': name ? undefined : true,
  });
});

export default AgentLoader;
