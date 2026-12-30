# Agent Curve Loaders

用 12 种数学曲线展示 AI Agent 的 5 种状态。原生 Canvas 绘制，无需安装依赖。

[在线演示](https://arszr.github.io/agent-curve-loaders/) · [自动播放](https://arszr.github.io/agent-curve-loaders/?auto=1) · [20 秒录像](preview.mp4) · [MIT 协议](LICENSE)

[![12 种曲线实时切换状态](curves.gif)](https://arszr.github.io/agent-curve-loaders/)

**[Try it in English](https://arszr.github.io/agent-curve-loaders/?lang=en)** — Twelve animated Canvas loaders that respond to five agent states. Open `index.html` locally or use the live demo. No build step or dependencies.

## 怎么玩

1. 打开页面，观察玫瑰线从思考时的三瓣变为工作时的五瓣。测试失败后会短暂出现叉号，随后 Agent 重新思考。
2. 等待确认时，点「同意」继续演示修改和复测，或点「拒绝」结束。切换到 Auto 可以自动确认。
3. 点击下方任意曲线，更换对话框里的加载动画。点击状态按钮可以单独预览该状态，再按「重播」观看完整流程。

页面支持切换中英文、暂停、倍速与系统的「减少动态效果」设置。输入框允许替换下一轮的演示问题。对话、文件操作和测试结果使用固定脚本模拟，页面不会发送输入内容、调用模型或修改文件。

单独预览 [思考](https://arszr.github.io/agent-curve-loaders/?state=thinking) · [工作](https://arszr.github.io/agent-curve-loaders/?state=working) · [等待](https://arszr.github.io/agent-curve-loaders/?state=waiting) · [完成](https://arszr.github.io/agent-curve-loaders/?state=done) · [出错](https://arszr.github.io/agent-curve-loaders/?state=error)

<details>
<summary>查看完整对话界面</summary>

![结账测试演示中的工作状态](preview.jpg)

</details>

## 动效

- 玫瑰线、双纽线、繁花曲线、环面结、超椭圆、波纹、圆、月相、三体、进动、洛伦兹吸引子和谐振图共 12 种。
- 每个图标使用 64 单位画布。闭合曲线按弧长采样 240 个点，在 520 毫秒内逐点缓出形变。切换中途再次操作，会从当前轮廓继续变形。
- 思考、工作、等待的普通曲线速度分别为每秒 60、96、26 单位。完成和出错时轨迹在 240 毫秒内淡出，对勾或叉号的书写耗时 420 毫秒。
- 月相由明暗分界线绘制，三体使用同轨道上的三个等间隔运动点。进动、洛伦兹吸引子、谐振图实时计算，部分基础周期根据原片估算。

可在页面地址末尾附加参数，例如 `?curve=moon&state=working&lang=en` 直接预览月相的工作状态，或 `?auto=1` 自动播放整个流程。

| 参数 | 可选值 |
| --- | --- |
| `curve` | `rose`, `lemniscate`, `spirograph`, `knot`, `superellipse`, `ripple`, `circle`, `moon`, `three`, `precession`, `lorenz`, `harmonograph` |
| `state` | `thinking`, `working`, `waiting`, `done`, `error` |
| `lang` | `zh`（默认）、`en` |
| `auto` | 设为 `1` 可开启自动确认。指定 `state` 时优先停在该状态 |

## 复用

按顺序引入 `geometry.js`、`dynamics.js`、`loader.js`。以下示例在浅色背景上绘制一个加载图标。多图标场景可以像 `demo.js` 一样共用一个动画循环。

```html
<canvas id="indicator" width="96" height="96" style="width:32px;height:32px" aria-hidden="true"></canvas>
<script src="geometry.js"></script>
<script src="dynamics.js"></script>
<script src="loader.js"></script>
<script>
  const canvas = document.getElementById('indicator');
  const icon = new CurveLoader('rose');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let last = performance.now();
  function paint(now) {
    icon.step(Math.min(.05, (now - last) / 1000), reduced.matches);
    icon.draw(canvas, 'paper');
    last = now;
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
  setTimeout(() => icon.setState('working'), 1500);
  setTimeout(() => icon.setState('waiting'), 4500);
</script>
```

可用 Node.js 20 或更新版本执行 `node --test tests/motion.test.cjs`。项目可直接作为静态站点托管，入口为根目录下的 `index.html`。

## 来源

根据枯白啃设计的[抖音演示](https://www.douyin.com/video/7721164613659725098)与[作者公开的实现说明](https://bonjour.bio/posts/6b2149f80b6bbe2c99f5f8d4)独立编写。界面默认中文，小屏使用四列或三列布局。预览视频录自本项目。

## 开源协议

本项目采用 [MIT License](LICENSE)，版权署名为 Arszr。外部链接中的原作归原作者所有。
