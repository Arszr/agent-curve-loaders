# Agent Curve Loaders

[English](https://github.com/Arszr/agent-curve-loaders/blob/main/README.md) · [npm](https://www.npmjs.com/package/agent-curve-loaders) · [在线编辑器](https://arszr.github.io/agent-curve-loaders/) · [下载离线 HTML](https://github.com/Arszr/agent-curve-loaders/releases/download/v1.1.0/Curve-Loaders.html)

从 24 种 Canvas 动效中选择一种，用同一个图标展示 Agent 的思考、工作、等待、完成和出错五种状态。核心库没有运行时依赖，包内提供 React、Vue 3 组件和 TypeScript 类型声明。

[![24 款渐变动效随任务状态变化](https://raw.githubusercontent.com/Arszr/agent-curve-loaders/main/curves.gif)](https://arszr.github.io/agent-curve-loaders/)

- [在线编辑器](https://arszr.github.io/agent-curve-loaders/) — 选用纯色或 6 种渐变预设，自定义两个端点的颜色和角度，调节尺寸与速度。可复制接入代码、分享配置或导出透明 SVG。
- [图片取色](https://arszr.github.io/agent-curve-loaders/examples/palette.html) — 体验真实的异步任务。加载动画跟随图片解码和颜色提取的进度变化，图片只在本机处理。
- [Agent 演示](https://arszr.github.io/agent-curve-loaders/demo.html) — 观看修复结账测试的过程。对话、测试结果和文件修改都由固定脚本模拟，页面不会调用 AI 模型或修改文件。

## 安装

```sh
npm install agent-curve-loaders
```

原生 JavaScript 从包的根入口导入。React 和 Vue 组件按需使用，分别依赖项目中已安装的 React 18+ 或 Vue 3.3+。

<details>
<summary>也可从 GitHub Releases 安装 v1.1.0</summary>

```sh
npm install --allow-remote=root https://github.com/Arszr/agent-curve-loaders/releases/download/v1.1.0/agent-curve-loaders-1.1.0.tgz
```

也可以先[下载安装包](https://github.com/Arszr/agent-curve-loaders/releases/download/v1.1.0/agent-curve-loaders-1.1.0.tgz)，再到下载目录执行 `npm install ./agent-curve-loaders-1.1.0.tgz`。

</details>

## 原生 JavaScript

下面的示例会读取并校验本地 JSON 文件，根据实际结果显示完成或出错。将示例放入支持 npm 包导入的项目，并在页面的 `body` 就绪后运行。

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
show('waiting', '请选择 JSON 文件');

input.onchange = async () => {
  const file = input.files[0];
  if (!file) return;
  input.disabled = true;
  show('working', '正在校验 JSON');
  try {
    JSON.parse(await file.text());
    show('done', 'JSON 格式正确');
  } catch {
    show('error', '无法读取或解析文件');
  } finally {
    input.disabled = false;
  }
};
```

在纯 HTML 页面中，可以把包内的 `agent-curve-loaders.global.js` 复制到项目中，用普通的 `script` 标签加载，再把示例的导入语句换成 `const { createLoader } = AgentCurveLoaders;`。

## React

将任务当前的状态和对应提示文字传给组件。属性变化时，组件在原画布上更新动画，卸载时自动清理资源。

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

单文件组件可以使用相同的属性，卸载时也会自动清理资源。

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

## 动效样式

v1.1.0 新增「律动」与「几何」两组样式。点击组名可以预览其中一种。

| 分组 | `curve` 可选值 |
| --- | --- |
| [律动](https://arszr.github.io/agent-curve-loaders/?curve=bloom&color=2359ff&to=f329b2&angle=110) | `pulse`、`orbit`、`bloom`、`wave`、`dna`、`eclipse` |
| [几何](https://arszr.github.io/agent-curve-loaders/?curve=spiral&color=00cadc&to=3044ef&angle=90) | `heart`、`butterfly`、`spiral`、`star`、`lissajous`、`hexagon` |
| [经典](https://arszr.github.io/agent-curve-loaders/?curve=rose&color=6366f1) | `rose`、`lemniscate`、`spirograph`、`knot`、`superellipse`、`ripple`、`circle`、`moon`、`three`、`precession`、`lorenz`、`harmonograph` |

## 参数

`createLoader(canvas, options)` 和两个框架组件共用以下参数。包的根入口还导出 `curves` 与 `states` 数组。

| 参数 | 默认值 | 可选值 |
| --- | --- | --- |
| `curve` | `rose` | 上表中的任一样式 |
| `state` | `thinking` | `thinking` 思考、`working` 工作、`waiting` 等待、`done` 完成、`error` 出错 |
| `size` | `32` | 8–512 CSS 像素 |
| `color` | `#6366f1` | `#rgb` 或 `#rrggbb` |
| `gradient` | `null` | `{ from, to, angle? }` 或 `null` |
| `speed` | `1` | 0.1–4 倍速 |
| `paused` | `false` | 布尔值 |
| `label` | `''` | 独立图标供屏幕阅读器朗读的名称 |

原有的 `color` 纯色配置仍然生效。传入 `gradient` 后优先绘制双色线性渐变，`from` 和 `to` 都接受 `#rgb` 或 `#rrggbb`。角度遵循 CSS 规则，0° 向上、90° 向右，省略时为 135°。调用 `loader.update({ gradient: null })` 即可恢复纯色。SVG 快照也保留渐变。

图标旁已有状态文字时，保持 `label` 为空即可让屏幕阅读器忽略装饰性画布。若需要播报变化，把提示文字放入 `role="status"` 区域。加载动画遵循系统的「减少动态效果」设置，页面隐藏时自动暂停。

## 控制器与 SVG

`createLoader` 返回的控制器提供以下方法。

| 方法 | 作用 |
| --- | --- |
| `update({ state: 'done' })` | 仅修改传入的参数。将某个参数显式设为 `undefined` 可恢复其默认值。 |
| `replay()` | 重新播放当前动画。 |
| `toSVG()` | 将屏幕上的当前帧导出为静态 SVG 字符串，可以截取变形过程中的某一帧。 |
| `destroy()` | 停止绘制并移除监听器。使用原生 JavaScript 时，在移除画布时调用。 |

服务端可以使用 `renderSVG` 直接生成指定状态的静态 SVG。它会跳过过渡过程，无需 DOM。

```js
import { renderSVG } from 'agent-curve-loaders';

const svg = renderSVG({ curve: 'knot', state: 'working', size: 48, color: '#00866c' });
```

## 动效与来源

闭合曲线按弧长均匀采样 240 个点。正常速度下，状态切换时会在 520 毫秒内逐点过渡。例如玫瑰线在思考、工作和等待时分别呈现三瓣、五瓣和四瓣。所有曲线在完成时画出对勾，出错时画出叉号。进动、洛伦兹吸引子和谐振图使用实时模拟。

经典组 12 款动效根据枯白啃设计的[抖音演示](https://www.douyin.com/video/7721164613659725098)与[作者公开的实现说明](https://bonjour.bio/posts/6b2149f80b6bbe2c99f5f8d4)独立编写，部分运动周期按原片估算。律动组和几何组的 12 款动效为本项目新增设计。预览图由组件库的 Canvas 渲染器绘制。

[MIT 协议](https://github.com/Arszr/agent-curve-loaders/blob/main/LICENSE) © Arszr · [贡献指南](https://github.com/Arszr/agent-curve-loaders/blob/main/CONTRIBUTING.md)
