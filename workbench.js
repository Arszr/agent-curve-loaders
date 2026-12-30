(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const { curves, states, createLoader } = AgentCurveLoaders;
  const query = new URLSearchParams(location.search);
  if (query.get('auto') === '1' && location.protocol !== 'file:') {
    location.replace('demo.html' + location.search);
    return;
  }
  const repo = 'https://github.com/Arszr/agent-curve-loaders';
  const site = 'https://arszr.github.io/agent-curve-loaders/';
  const install = 'npm install --allow-remote=root ' + repo + '/releases/download/v1.1.0/agent-curve-loaders-1.1.0.tgz';
  const names = {
    pulse: ['脉冲','Pulse','A(t) ∝ 1 + cos(ωt)'],
    orbit: ['电子轨道','Orbit','Δθ = 2π / 3'],
    bloom: ['光圈','Bloom','Δθ = π / 5'],
    wave: ['波点','Wave','y = A sin(kx − ωt)'],
    dna: ['双螺旋','Helix','x = ±r cos(θ)'],
    eclipse: ['环蚀','Eclipse','r = R − iΔr'],
    heart: ['心形','Heart','x = 16 sin³(t)'],
    butterfly: ['蝶翼','Butterfly',['镜像贝塞尔曲线','Mirrored Béziers']],
    spiral: ['涡旋','Spiral','r = bθ'],
    star: ['星芒','Star',['星角 5 → 7 → 4','Points 5 → 7 → 4']],
    lissajous: ['李萨如','Lissajous','x = sin(mt), y = sin(nt)'],
    hexagon: ['六边形','Hexagon',['边数 6 → 8 → 5','Sides 6 → 8 → 5']],
    rose: ['玫瑰线', 'Rose', 'r = cos(kθ)'],
    lemniscate: ['双纽线', 'Lemniscate', 'r² = a² cos(2θ)'],
    spirograph: ['繁花曲线', 'Spirograph', 'R · r · d'],
    knot: ['环面结', 'Knot', 'sin(t) + 2 sin(pt)'],
    superellipse: ['超椭圆', 'Superellipse', '|x|ⁿ + |y|ⁿ = 1'],
    ripple: ['波纹', 'Ripple', 'r = R + a sin(nθ)'],
    circle: ['圆', 'Circle', 'r = 23'],
    moon: ['月相', 'Moon', 'cos(2πφ)'],
    three: ['三体', 'Three bodies', 'Δφ = 2π / 3'],
    precession: ['进动', 'Precession', 'M = E − e sin E'],
    lorenz: ['洛伦兹', 'Lorenz', 'σ = 10, β = 8/3'],
    harmonograph: ['谐振图', 'Harmonograph', 'k = exp(−0.022t)']
  };
  const strings = {
    story: ['Agent 演示','Agent demo'], example: ['图片取色示例','Palette example'],
    save: ['导出 SVG','Export SVG'], gallery: ['动效样式','Styles'], settings: ['动画参数','Animation'],
    reset: ['恢复默认','Reset'], color: ['颜色','Color'], size: ['尺寸','Size'], speed: ['速度','Speed'],
    share: ['复制配置链接','Share link'], use: ['接入项目','Integration'], install: ['复制安装命令','Copy install'],
    copy: ['复制代码','Copy code'], docs: ['开发文档','Documentation'], feedback: ['反馈问题','Report an issue'],
    thinking: ['思考','Thinking'], working: ['工作','Working'], waiting: ['等待','Waiting'], done: ['完成','Done'], error: ['出错','Error'],
    close: ['关闭','Close'], fallback: ['请手动复制以下内容','Copy this text manually'],
    restart: ['重新播放','Replay'], pause: ['暂停','Pause'], play: ['播放','Play'], night: ['深色背景','Dark background'],
    day: ['浅色背景','Light background'], zoom: ['切换预览倍率，导出尺寸不变','Toggle preview zoom. Export size stays the same.'],
    snapshot: ['下载当前帧的透明 SVG','Save current frame as a transparent SVG'],
    copied: ['代码已复制','Code copied'], linked: ['配置链接已复制','Link copied'], installed: ['安装命令已复制','Install command copied'],
    invalid: ['请输入 3 或 6 位十六进制颜色','Enter a 3 or 6 digit hex color'],
    picker: ['自定义颜色','Choose custom color'], state: ['动画状态','Loader state'],
    modes: ['配色方式','Color mode'], solid: ['纯色','Solid'], gradient: ['渐变','Gradient'],
    angle: ['角度','Angle'], swap: ['交换两端颜色','Swap colors'], from: ['起始颜色','Start color'], to: ['结束颜色','End color'],
    motion: ['律动','Motion'], geometry: ['几何','Shapes'], classic: ['经典','Classic'], all: ['全部 24','All 24'],
    filter: ['筛选样式','Filter styles'], colors: ['配色预设','Color presets'],
    title: ['动效编辑器','Playground']
  };
  const palette = ['#3857e8','#8253db','#dc3d83','#ed642b','#00866c','#1b2132'];
  const pairs = [
    ['#2359ff','#f329b2'], ['#00cadc','#3044ef'], ['#feae12','#f12454'],
    ['#01cb91','#1766e8'], ['#8a35fc','#ff6240'], ['#182d53','#84a5d1']
  ];
  const defaults = { curve: 'bloom', state: 'thinking', size: 64, speed: 1, color: palette[0], angle: 110 };
  const thumbnails = new Map();
  let lastPaint = '';
  const groups = { motion: curves.slice(18), geometry: curves.slice(12, 18), classic: curves.slice(0, 12) };
  const option = (key, list, fallback = defaults[key]) => list.includes(query.get(key)) ? query.get(key) : fallback;
  const hex6 = s => {
    const v = s.trim().replace(/^#/, '').toLowerCase();
    return /^[0-9a-f]{3}$/.test(v) ? '#' + [...v].map(x => x + x).join('') : /^[0-9a-f]{6}$/.test(v) ? '#' + v : '';
  };
  let en = query.get('lang') === 'en';
  let tab = option('format', ['js','react','vue'], 'react');
  let dark = query.get('theme') === 'dark', enlarged = true, paused = false;
  let timer;
  const t = key => strings[key][en ? 1 : 0];
  const value = key => {
    const n = Number(query.get(key));
    const input = $(key);
    input.value = n >= +input.min && n <= +input.max ? n : defaults[key];
    return +input.value;
  };
  let current = {
    curve: option('curve', curves), state: option('state', states),
    color: hex6(query.get('color') || '') || defaults.color,
    size: value('size'), speed: value('speed')
  };
  // A legacy URL with a single color still opens with a solid fill.
  let gradientMode = Boolean(hex6(query.get('to') || '')) || !query.has('color');
  let from = hex6(query.get('color') || '') || pairs[0][0];
  let to = hex6(query.get('to') || '') || pairs[0][1];
  let angle = query.has('angle') ? value('angle') : defaults.angle;
  const gradient = () => gradientMode ? { from, to, angle } : null;
  const main = createLoader($('main-canvas'), { ...current, gradient: gradient() });

  const button = (parent, data, onclick) => {
    const b = document.createElement('button');
    b.dataset.value = data;
    b.onclick = onclick;
    $(parent).append(b);
    return b;
  };
  function activate(id, val) {
    for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.value === val);
  }
  function title(id, text) {
    $(id).title = text;
    $(id).setAttribute('aria-label', text);
  }
  function notify(text) {
    clearTimeout(timer);
    $('message').textContent = text;
    timer = setTimeout(() => { $('message').textContent = ''; }, 2200);
  }
  async function copy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      notify(t(key));
    } catch {
      const area = $('fallback').querySelector('textarea');
      area.value = text;
      $('fallback').showModal();
      area.select();
    }
  }
  function snippet() {
    const { curve, state, size, speed, color } = current;
    const props = 'curve="' + curve + '" state="' + state + '"';
    const label = t(state);
    const stops = "from: '" + from + "', to: '" + to + "',";
    const propsPaint = tab === 'react'
      ? gradientMode ? ['    gradient={{', '      ' + stops, '      angle: ' + angle, '    }}'] : ['    color="' + color + '"']
      : gradientMode ? ['    :gradient="{', '      ' + stops, '      angle: ' + angle, '    }"'] : ['    color="' + color + '"'];
    if (tab === 'react') return [
      "import AgentLoader from 'agent-curve-loaders/react';", '',
      'export const Status = () => (', '  <AgentLoader ' + props,
      '    size={' + size + '} speed={' + speed + '}', ...propsPaint,
      '    label="' + label + '"', '  />', ');'
    ].join('\n');
    if (tab === 'vue') return [
      '<script setup>', "import AgentLoader from 'agent-curve-loaders/vue';", '</script>',
      '<template>', '  <AgentLoader ' + props, '    :size="' + size + '" :speed="' + speed + '"', ...propsPaint,
      '    label="' + label + '" />', '</template>'
    ].join('\n');
    return [
      "import { createLoader } from 'agent-curve-loaders';",
      "const canvas = document.createElement('canvas');",
      'document.body.append(canvas);', 'const loader = createLoader(canvas, {',
      "  curve: '" + curve + "', state: '" + state + "',",
      '  size: ' + size + ',',
      ...(gradientMode ? ['  gradient: {', '    ' + stops, '    angle: ' + angle, '  },'] : ["  color: '" + color + "',"]),
      "  speed: " + speed + ", label: '" + label + "'", '});'
    ].join('\n');
  }
  function showCode() {
    for (const b of $('formats').children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
    const tokens = snippet().split(/("[^"]*"|'[^']*'|\b(?:import|export|from|const|function|return|AgentLoader|createLoader|template|script)\b|\b\d+(?:\.\d+)?\b)/g);
    const code = $('snippet');
    code.replaceChildren();
    tokens.forEach((token, index) => {
      if (index % 2 === 0) return code.append(token);
      const span = document.createElement('span');
      span.className = /^['"]/.test(token) ? 's' : /^\d/.test(token) ? 'n' : 'k';
      span.textContent = token;
      code.append(span);
    });
  }
  function params() {
    const colors = gradientMode ? { color: from.slice(1), to: to.slice(1), angle } : { color: current.color.slice(1) };
    return new URLSearchParams({ ...current, ...colors, format: tab, lang: en ? 'en' : 'zh', theme: dark ? 'dark' : 'light' });
  }
  function displaySize() {
    const cap = Math.min(256, $('preview').clientHeight - 82);
    return enlarged ? Math.min(cap, current.size * 3) : current.size;
  }
  function updatePreview() {
    const size = displaySize();
    const label = names[current.curve][+en] + ' · ' + t(current.state);
    main.update({ ...current, gradient: gradient(), size, label, paused });
    const paintKey = [current.color, gradientMode, from, to, angle, paused].join();
    if (paintKey !== lastPaint) {
      for (const thumb of thumbnails.values()) thumb.update({ color: current.color, gradient: gradient(), paused });
      lastPaint = paintKey;
    }
    $('zoom').textContent = +(size / current.size).toFixed(1) + '×';
    $('zoom').setAttribute('aria-pressed', enlarged);
    $('preview').classList.toggle('night', dark);
    for (const [key, icon, text] of [['play',paused ? 'play' : 'pause',t(paused ? 'play':'pause')], ['theme',dark ? 'sun':'moon',t(dark ? 'day':'night')]]) {
      $(key).querySelector('use').setAttribute('href','#i-' + icon);
      title(key,text);
    }
  }
  function sync() {
    activate('states', current.state);
    activate('curves', current.curve);
    activate('modes', gradientMode ? 'gradient' : 'solid');
    document.querySelectorAll('.gradient-only').forEach(el => { el.hidden = !gradientMode; });
    const key = gradientMode ? from + to : current.color;
    for (const [i, b] of [...$('colors').children].entries()) {
      const [start, end] = pairs[i];
      b.style.setProperty('--swatch', gradientMode ? 'linear-gradient(' + angle + 'deg,' + start + ',' + end + ')' : palette[i]);
      b.style.setProperty('--ring', gradientMode ? start : palette[i]);
      b.dataset.value = gradientMode ? start + end : palette[i];
      b.title = gradientMode ? start + ' → ' + end : palette[i];
      b.setAttribute('aria-label', b.title);
    }
    activate('colors', key);
    $('curveName').textContent = names[current.curve][+en];
    const formula = names[current.curve][2];
    $('formula').textContent = typeof formula === 'string' ? formula : formula[+en];
    for (const key of ['size','speed']) {
      const range = $(key);
      range.value = current[key];
      range.style.setProperty('--progress', (current[key] - range.min) / (range.max - range.min) * 100 + '%');
    }
    $('px').textContent = current.size + ' px';
    $('rate').textContent = current.speed + '×';
    const start = gradientMode ? from : current.color;
    if (document.activeElement !== $('hex')) $('hex').value = start;
    if (document.activeElement !== $('hex-end')) $('hex-end').value = to;
    $('picker').value = start;
    $('picker-end').value = to;
    $('angle').value = angle;
    $('degrees').textContent = angle + '°';
    $('angle').style.setProperty('--from', from);
    $('angle').style.setProperty('--to', to);
    for (const id of ['hex', 'picker']) title(id, t(gradientMode ? 'from' : 'picker'));
    const story = params();
    story.delete('curve');
    story.delete('state');
    $('story').href = 'demo.html?curve=' + current.curve + '&' + story;
    $('example').href = 'examples/palette.html' + (en ? '?lang=en' : '');
    updatePreview();
    showCode();
  }
  function localize() {
    document.documentElement.lang = en ? 'en' : 'zh-CN';
    document.title = 'Agent Curve Loaders · ' + t('title');
    $('lang').textContent = en ? '中文' : 'EN';
    $('lang').lang = en ? 'zh-CN' : 'en';
    $('docs').href = repo + (en ? '#readme' : '/blob/main/README.zh-CN.md');
    for (const el of document.querySelectorAll('[data-text]')) el.textContent = t(el.dataset.text);
    for (const b of $('states').children) b.textContent = t(b.dataset.value);
    for (const b of $('curves').children) b.lastChild.textContent = names[b.dataset.value][+en];
    for (const k of ['picker','zoom','restart']) title(k,t(k));
    title('save',t('snapshot'));
    title('swap',t('swap'));
    for (const id of ['hex-end','picker-end']) title(id,t('to'));
    for (const id of ['colors','modes','filter']) $(id).setAttribute('aria-label',t(id));
    $('states').setAttribute('aria-label', t('state'));
    $('curves').setAttribute('aria-label', t('gallery'));
    sync();
  }
  for (const b of $('filter').children) b.onclick = () => {
    const group = b.dataset.value;
    activate('filter',group);
    for (const tile of $('curves').children) {
      tile.hidden = group !== 'all' && !groups[group].includes(tile.dataset.value);
    }
  };
  Object.values(groups).flat().forEach(curve => {
    const tile = button('curves', curve, () => {
      current.curve = curve;
      if (current.state === 'done' || current.state === 'error') current.state = 'thinking';
      sync();
    });
    const canvas = document.createElement('canvas');
    tile.append(canvas, document.createElement('span'));
    thumbnails.set(curve, createLoader(canvas, { curve, size: 52, color: current.color, gradient: gradient() }));
  });
  states.forEach(state => button('states', state, () => {
    const replay = current.state === state;
    current.state = state;
    paused = false;
    sync();
    if (replay) main.replay();
  }));
  palette.forEach((color, i) => button('colors', color, () => {
    if (gradientMode) [from, to] = pairs[i];
    else current.color = color;
    sync();
  }));
  for (const b of $('modes').children) b.onclick = () => {
    gradientMode = b.dataset.value === 'gradient';
    sync();
  };
  for (const key of ['size','speed']) $(key).oninput = () => {
    current[key] = +$(key).value;
    sync();
  };
  $('angle').oninput = () => { angle = +$('angle').value; sync(); };
  $('swap').onclick = () => { [from, to] = [to, from]; sync(); };
  for (const suffix of ['', '-end']) {
    const input = $('hex' + suffix);
    function setColor(next) {
      if (suffix) to = next;
      else if (gradientMode) from = next;
      else current.color = next;
      sync();
    }
    $('picker' + suffix).oninput = e => setColor(e.target.value);
    input.oninput = () => {
      const next = hex6(input.value);
      input.setAttribute('aria-invalid', !next);
      if (next) setColor(next);
    };
    input.onblur = () => {
      if (!hex6(input.value)) notify(t('invalid'));
      input.removeAttribute('aria-invalid');
      input.value = suffix ? to : gradientMode ? from : current.color;
    };
    input.onkeydown = e => { if (e.key === 'Enter') input.blur(); };
  }
  $('theme').onclick = () => { dark = !dark; sync(); };
  $('lang').onclick = () => { en = !en; localize(); };
  $('zoom').onclick = () => { enlarged = !enlarged; updatePreview(); };
  $('play').onclick = () => { paused = !paused; updatePreview(); };
  $('restart').onclick = () => { paused = false; updatePreview(); main.replay(); };
  $('reset').onclick = () => {
    current = { curve: defaults.curve, state: defaults.state, size: defaults.size, speed: defaults.speed, color: defaults.color };
    gradientMode = true;
    [from, to] = pairs[0];
    angle = defaults.angle;
    $('filter').firstElementChild.click();
    enlarged = true;
    paused = dark = false;
    sync();
    main.replay();
  };
  for (const b of $('formats').children) b.onclick = () => { tab = b.dataset.tab; sync(); };
  $('share').onclick = () => copy(site + '?' + params(), 'linked');
  $('copy').onclick = () => copy(snippet(), 'copied');
  $('install').title = install;
  $('install').querySelector('code').textContent = install;
  $('install').onclick = () => copy(install, 'installed');
  $('save').onclick = () => {
    // Preview zoom is independent of the dimensions requested for export.
    const svg = main.toSVG().replace(/width="[^"]+" height="[^"]+"/, 'width="' + current.size + '" height="' + current.size + '"');
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = current.curve + '-' + current.state + '.svg';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };
  window.addEventListener('resize', updatePreview);
  localize();
})();
