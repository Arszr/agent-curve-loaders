# Contributing to Agent Curve Loaders

Design feedback, integration examples, bug reports and code changes are all welcome.

## Share a problem

[Report a bug](https://github.com/Arszr/agent-curve-loaders/issues/new?template=bug_report.yml) or [suggest an improvement](https://github.com/Arszr/agent-curve-loaders/issues/new?template=feature_request.yml). A useful report gives someone else a way to see what you saw. For motion, the order and timing of state changes can matter as much as the curve itself.

For example, “At 20 px, I switched Rose from working to waiting and then immediately to error. The cross disappeared on the dark background.” A short recording or a small code sample can help. Remove private details before posting.

## Run the project locally

With Node.js 22.12+ or Node.js 24 and npm, run these commands from the project root.

```sh
npm ci
npm run check
```

The check rebuilds both bundles, runs the tests and checks the TypeScript examples. Open `index.html` in a browser for the workbench, `demo.html` for the simulated conversation or `examples/palette.html` for local image processing.

| Area | Files |
| --- | --- |
| Curve geometry, simulation and patterns | `geometry.js`, `dynamics.js`, `patterns.js` |
| Canvas drawing and SVG export | `loader.js` |
| Options, animation and cleanup | `src/runtime.js` |
| Framework adapters | `react.js`, `vue.js` and their `.d.ts` files |
| Workbench | `index.html`, `workbench.js` |

After editing the renderer or runtime, run `npm run build` to regenerate `core.js` and `agent-curve-loaders.global.js`. Keep source changes in the files above so the next build preserves them.

## Check a change

Choose the checks that fit the change.

- Switch states while a transition is still running. Try both completion and error, then return to thinking.
- Check a small icon beside text on light and dark surfaces. With reduced motion enabled, verify each state stays recognizable without continuous movement.
- For SVG changes, open the exported file separately and compare its color, gradient direction, size and geometry with the preview.
- For integrations, change props and remove the component while it is animating. Check that the animation stops after unmount.

In a pull request, describe who benefits and what you tested. A regression test in `tests/` or a before-and-after clip can help reviewers verify the change.
