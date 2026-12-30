(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const readColor = key => {
    const match = /^#?([0-9a-f]{6})$/i.exec(params.get(key));
    return match ? '#' + match[1] : null;
  };
  const from = readColor('color'), to = readColor('to');
  const degrees = Number(params.get('angle') ?? 135);
  const angle = Number.isFinite(degrees) ? degrees : 135;
  const appearance = from ? { color: from, gradient: to ? { from, to, angle } : null } : null;
  // A dark custom stroke can disappear on the charcoal tile. Give it the same
  // paper backing as the conversation when both ends are relatively dark.
  function brightness(color) {
    const [r, g, b] = color.slice(1).match(/../g).map(pair => parseInt(pair, 16));
    return .299 * r + .587 * g + .114 * b;
  }
  if (from && (brightness(from) + brightness(to || from)) / 2 < 145) $('tiles').classList.add('paper-selection');
  const editorParams = new URLSearchParams();
  for (const key of ['size', 'speed', 'theme', 'format']) {
    if (params.has(key)) editorParams.set(key, params.get(key));
  }
  if (from) editorParams.set('color', from.slice(1));
  if (from && to) {
    editorParams.set('to', to.slice(1));
    editorParams.set('angle', angle);
  }
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lang = params.get('lang') === 'en' ? 'en' : 'zh';
  const pick = pair => pair[lang === 'zh' ? 0 : 1];

  const families = [
    ['rose', ['玫瑰线', 'Rose'], 'r = cos kθ', ['花瓣 3 → 5 → 4', 'Petals 3 → 5 → 4']],
    ['lemniscate', ['双纽线', 'Lemniscate'], 'r² = a² cos 2θ', ['双环 → 旋转 → 圆', 'Eight → spin → circle']],
    ['spirograph', ['繁花曲线', 'Spirograph'], 'R, r, d', ['花瓣 5 → 7 → 3', 'Lobes 5 → 7 → 3']],
    ['knot', ['环面结', 'Knot'], 'sin t + 2 sin pt', ['三叶 → 四叶 → 圆', 'Trefoil → four lobes → circle']],
    ['superellipse', ['超椭圆', 'Superellipse'], '|x|ⁿ + |y|ⁿ = 1', ['指数 4 → ⅔ → 2', 'Power 4 → ⅔ → 2']],
    ['ripple', ['波纹', 'Ripple'], 'r = R + a sin nθ', ['波峰 6 → 9 → 3', 'Waves 6 → 9 → 3']],
    ['circle', ['圆', 'Circle'], 'r = 23', ['速度 60 → 96 → 26', 'Speed 60 → 96 → 26']],
    ['moon', ['月相', 'Moon'], ['受光球面', 'A lit sphere'], ['盈亏 → 旋转 → 呼吸', 'Phases → turning → breathing']],
    ['three', ['三体', 'Three bodies'], ['三等分轨迹', '⅓ lap apart'], ['双环 → 旋转 → 圆', 'Eight → spin → circle']],
    ['precession', ['进动', 'Precession'], 'M = E − e sin E', ['偏心率 0.45 → 0.58 → 0.25', 'e 0.45 → 0.58 → 0.25']],
    ['lorenz', ['洛伦兹吸引子', 'Lorenz'], 'σ = 10, β = 8/3', ['蝴蝶 → 环结 → 单环', 'Chaos → knot → loop']],
    ['harmonograph', ['谐振图', 'Harmonograph'], 'e⁻⁰·⁰²²ᵗ', ['阻尼双摆', 'Damped oscillations']],
    ['pulse', ['脉冲', 'Pulse'], 'A(t) ∝ 1 + cos(ωt)', ['五条音柱起伏', 'Five pulsing bars']],
    ['orbit', ['电子轨道', 'Orbit'], 'Δθ = 2π / 3', ['三条椭圆轨道', 'Three elliptical orbits']],
    ['bloom', ['光圈', 'Bloom'], 'Δθ = π / 5', ['光束依次亮起', 'Ten moving rays']],
    ['wave', ['波点', 'Wave'], 'y = A sin(kx − ωt)', ['九点正弦波', 'Nine dots in a wave']],
    ['dna', ['双螺旋', 'Helix'], 'x = ±r cos(θ)', ['双链交替旋转', 'Two twisting strands']],
    ['eclipse', ['环蚀', 'Eclipse'], 'r = R − iΔr', ['三段弧线交错旋转', 'Counter-rotating arcs']],
    ['heart', ['心形', 'Heart'], 'x = 16 sin³(t)', ['凹口随状态变化', 'Variable notch depth']],
    ['butterfly', ['蝶翼', 'Butterfly'], ['镜像贝塞尔曲线', 'Mirrored Béziers'], ['展翅 → 抬起 → 收拢', 'Spread → lift → fold']],
    ['spiral', ['涡旋', 'Spiral'], 'r = bθ', ['双臂交错盘绕', 'Interleaved spirals']],
    ['star', ['星芒', 'Star'], ['圆角星形', 'Rounded star'], ['星角 5 → 7 → 4', 'Points 5 → 7 → 4']],
    ['lissajous', ['李萨如', 'Lissajous'], 'x = sin(mt)', ['频率比 2∶3 → 3∶4 → 1∶2', '2∶3 → 3∶4 → 1∶2']],
    ['hexagon', ['六边形', 'Hexagon'], ['正多边形', 'Regular polygon'], ['边数 6 → 8 → 5', 'Sides 6 → 8 → 5']],
  ];
  // Keep the selected set near the conversation on short screens.
  if (families.findIndex(([id]) => id === params.get('curve')) >= 12) families.push(...families.splice(0, 12));
  const labels = {
    thinking: ['思考', 'Thinking'], working: ['工作', 'Working'], waiting: ['等待', 'Waiting'],
    done: ['完成', 'Done'], error: ['出错', 'Error'],
  };
  const copy = {
    title: ['修复偶发失败的结账测试', 'Fix the flaky checkout test'],
    question: ['结账测试每五次就有一次失败，帮我找出原因。', 'The checkout test fails one run in five. Find out why.'],
    'plan-title': ['修复计划', 'Plan: fix the checkout total'],
    reason: ['折扣还没返回，程序就已经算好了总价。', 'The total is calculated before the discount arrives.'],
    'edit-plan': ['修改 src/cart.ts，等折扣返回后再计算总价', 'Wait for the discount in src/cart.ts before totaling'],
    'test-plan': ['再运行 10 次结账测试', 'Run the checkout test 10 more times'],
    approve: ['同意', 'Approve'], reject: ['拒绝', 'Reject'],
    result: ['问题出在计算顺序上。折扣晚到时，结账总价会漏掉折扣。\n现在会先等折扣返回，再计算总价，连续 10 次测试都通过了。', 'The total was calculated too early, so a late discount left it wrong.\nIt now waits for the discount, and the test passes 10 runs in a row.'],
    demo: ['演示问题，修改后仅替换对话气泡中的文字', 'Demo prompt. Edits only change the message in this simulation.'],
    follow: ['输入问题，重新演示', 'Enter a prompt for the next demo'],
    queue: ['输入下一轮的演示问题', 'Enter the prompt for the next run'],
    reset: ['新建演示', 'New demo'], pause: ['暂停', 'Pause'], resume: ['继续', 'Resume'],
    stop: ['停止演示', 'Stop demo'], send: ['开始演示', 'Start demo'],
    mode: ['确认方式', 'Approval mode'], speed: ['播放速度', 'Playback speed'],
    agent: ['Agent · 手动确认', 'Agent · Manual approval'], auto: ['Auto · 自动确认', 'Auto · Auto-approve'],
    replay: ['重播', 'Replay'], states: ['预览状态', 'Preview state'], tiles: ['选择曲线', 'Choose a curve'],
  };

  const log = [
    [['已思考 1.5 秒', 'Thought for 1.5s']],
    [['搜索了 214 个文件，找到 6 处匹配', 'Searched 214 files, 6 matches'], 1.4],
    [['已读取 cart.ts 和 checkout.spec.ts', 'Read cart.ts and checkout.spec.ts'], 1.4],
    [['10 次测试中有 2 次失败', '2 of 10 runs failed'], 1.5, 'failed'],
    [['已修改 src/cart.ts', 'Edited src/cart.ts'], null, 'edit'],
    [['10 次测试全部通过', 'All 10 runs passed'], 1.5],
  ];
  // Each stage knows how many plain text log entries should precede it.
  // Durations are in seconds on the demo clock. The approval timer only runs in Auto.
  const stages = {
    idle:     { state: 'thinking', lines: 0, usage: 18, text: ['', ''] },
    think:    { state: 'thinking', lines: 0, usage: 18, text: ['正在思考', 'Thinking'], seconds: 1.5, next: 'tools' },
    tools:    { state: 'working', lines: 1, usage: 23, text: ['正在运行 2 个工具', 'Running 2 tools'], seconds: 1.4, next: 'test' },
    test:     { state: 'working', lines: 3, usage: 30, text: ['正在运行 10 次结账测试', 'Running the checkout test 10 times'], seconds: 1.5, next: 'failed' },
    failed:   { state: 'error', lines: 3, usage: 30, text: ['测试失败', 'Tests failed'], seconds: .95, next: 'diagnose' },
    diagnose: { state: 'thinking', lines: 4, usage: 30, text: ['正在思考', 'Thinking'], seconds: 1.1, next: 'approval' },
    approval: { state: 'waiting', lines: 4, usage: 30, text: ['等待确认', 'Waiting for approval'], seconds: 1.9, next: 'edit' },
    rejected: { state: 'error', lines: 4, usage: 30, text: ['已拒绝修复，未修改文件', 'Plan rejected. No files changed.'] },
    edit:     { state: 'working', lines: 4, usage: 35, text: ['正在修改 src/cart.ts', 'Editing src/cart.ts'], seconds: 1.6, next: 'retest' },
    retest:   { state: 'working', lines: 5, usage: 35, text: ['正在重新运行 10 次测试', 'Running 10 more times'], seconds: 1.5, next: 'write' },
    write:    { state: 'working', lines: 6, usage: 38, text: ['正在撰写回复', 'Writing'], seconds: 2.9, next: 'done' },
    done:     { state: 'done', lines: 6, usage: 42, text: ['用时 13 秒', 'Worked for 13s'] },
  };
  const preview = { thinking: 'think', working: 'tools', waiting: 'approval', done: 'done', error: 'failed' };
  let stage = 'idle', elapsed = 0, paused = false, manual = false;
  let customPrompt = '', drawRequested = true, lastTime = null, frameId;
  let active = 0;
  const stateButtons = new Map();
  const loaders = [];
  const stageInfo = () => stages[stage];
  const running = () => Boolean(stageInfo().next);
  const time = t => t.toFixed(1) + pick([' 秒', 's']);
  const diff = (add, remove) => '<span class="plus">+' + add + '</span> <span class="minus">−' + remove + '</span>';

  function describe(id, text) {
    $(id).title = text;
    $(id).setAttribute('aria-label', text);
  }

  function icon(id, symbol, label) {
    $(id).querySelector('use').setAttribute('href', '#i-' + symbol);
    describe(id, pick(copy[label]));
  }

  function buildGallery() {
    for (const name of Object.keys(labels)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.state = name;
      btn.onclick = () => {
        manual = true;
        paused = false;
        enter(preview[name], true);
      };
      stateButtons.set(name, btn);
      $('states').append(btn);
    }
    families.forEach(([id], i) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.curve = id;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 192;
      canvas.setAttribute('aria-hidden', 'true');
      tile.append(canvas, document.createElement('span'));
      tile.onclick = () => selectCurve(i);
      $('tiles').append(tile);
      loaders.push({ tile, canvas, loader: new CurveLoader(id, (.18 + i * .237) % 1) });
    });
    $('inline').width = $('inline').height = 80;
  }

  function selectCurve(index) {
    active = index;
    for (const [i, { tile }] of loaders.entries()) tile.setAttribute('aria-pressed', i === active);
    const [, name, formula, changes] = families[active];
    $('family').textContent = pick(name);
    $('formula').textContent = typeof formula === 'string' ? formula : pick(formula);
    $('changes').textContent = pick(changes);
    $('editor-link').textContent = pick(['编辑器', 'Editor']);
    $('editor-link').href = 'index.html?lang=' + lang + '&curve=' + families[active][0] + (editorParams.size ? '&' + editorParams : '');
    invalidate();
  }

  function setLanguage(next) {
    lang = next;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = pick(['曲线加载动画 · Agent Curve Loaders', 'Agent Curve Loaders']);
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    for (const key of ['title', 'plan-title', 'reason', 'edit-plan', 'test-plan', 'approve', 'reject']) {
      $(key).textContent = pick(copy[key]);
    }
    for (const key of ['mode', 'speed', 'reset', 'states', 'tiles']) describe(key, pick(copy[key]));
    describe('prompt', pick(copy.demo));
    for (const option of $('mode').options) option.textContent = pick(copy[option.value]);
    $('replay').querySelector('span').textContent = pick(copy.replay);
    for (const [state, btn] of stateButtons) btn.textContent = pick(labels[state]);
    loaders.forEach(({ tile }, i) => { tile.lastChild.textContent = pick(families[i][1]); });
    selectCurve(active);
    $('steps').replaceChildren();
    renderStage(false);
  }

  function renderLog(count, animate) {
    const box = $('steps');
    while (box.childElementCount > count) box.lastChild.remove();
    for (let i = box.childElementCount; i < count; i++) {
      const [caption, duration, kind] = log[i];
      const row = document.createElement('div');
      row.className = 'step' + (animate && !reduceMotion.matches ? ' in' : '');
      const what = document.createElement('span');
      what.textContent = pick(caption);
      if (kind === 'failed') what.className = 'failed';
      const info = document.createElement('span');
      info.className = 'time';
      if (kind === 'edit') info.innerHTML = diff(2, 1);
      else if (duration) info.textContent = time(duration);
      row.append(what, info);
      box.append(row);
    }
  }

  function controls() {
    const live = running();
    $('prompt').placeholder = pick(live ? copy.queue : copy.follow);
    $('mode-text').textContent = $('mode').value === 'auto' ? 'Auto' : 'Agent';
    $('speed-text').textContent = Number($('speed').value) + '×';
    const start = manual && running() && stage !== 'approval';
    const resume = paused || start;
    icon('pause', resume ? 'play' : 'pause', resume ? 'resume' : 'pause');
    $('pause').hidden = !running() && stage !== 'idle';
    icon('send', live ? 'stop' : 'send', live ? 'stop' : 'send');
    document.body.classList.toggle('paused', paused);
  }

  function scrollToEnd() {
    const panel = $('conversation');
    if (panel.scrollHeight > panel.clientHeight) panel.scrollTop = panel.scrollHeight;
  }

  function updateText() {
    let detail = '';
    if (stage === 'edit') {
      detail = diff(Math.min(2, Math.floor(elapsed * 2)), elapsed > 1.24 ? 1 : 0);
    } else if (!manual && ['think', 'tools', 'test', 'diagnose', 'retest', 'write'].includes(stage)) {
      detail = time(elapsed);
    }
    if ($('detail').innerHTML !== detail) $('detail').innerHTML = detail;
    if (stage === 'write' || stage === 'done') {
      const answer = pick(copy.result);
      const visible = stage === 'done' || reduceMotion.matches ? answer.length : Math.ceil(answer.length * elapsed / 2.65);
      const partial = answer.slice(0, visible);
      if ($('answer').textContent !== partial) {
        $('answer').textContent = partial;
        scrollToEnd();
      }
    }
  }

  function renderStage(animate) {
    const current = stageInfo();
    $('turn').hidden = stage === 'idle';
    $('question').textContent = customPrompt || pick(copy.question);
    if (stage === 'idle' && (!$('prompt').value || copy.question.includes($('prompt').value))) $('prompt').value = customPrompt || pick(copy.question);
    renderLog(current.lines, animate);
    $('answer').hidden = stage !== 'write' && stage !== 'done';
    $('activity-label').textContent = pick(current.text);
    $('activity-label').parentNode.dataset.state = current.state;
    $('usage').textContent = current.usage + '%';
    $('usage').parentNode.style.setProperty('--value', current.usage + '%');
    const approval = $('approval');
    if (stage === 'approval') {
      approval.classList.remove('leaving');
      approval.inert = false;
      approval.hidden = false;
    } else if (!approval.hidden && animate && !reduceMotion.matches) {
      approval.classList.add('leaving');
      approval.inert = true;
    } else approval.hidden = true;
    for (const [name, button] of stateButtons) button.setAttribute('aria-pressed', name === current.state);
    controls();
    updateText();
    scrollToEnd();
    invalidate();
  }

  function enter(next, restart = false) {
    if (stage === 'idle' && next !== 'idle') $('prompt').value = '';
    stage = next;
    elapsed = 0;
    for (const { loader } of loaders) loader.setState(stageInfo().state, restart);
    renderStage(!restart);
  }

  function begin() {
    const value = $('prompt').value.trim();
    if (value) customPrompt = copy.question.includes(value) ? '' : value;
    $('prompt').value = '';
    paused = manual = false;
    enter('think', true);
  }

  function reset() {
    customPrompt = '';
    $('prompt').value = '';
    paused = manual = false;
    enter('idle', true);
  }

  function answerPlan(approved) {
    if (stage !== 'approval') return;
    manual = paused = false;
    enter(approved ? 'edit' : 'rejected');
  }

  function togglePause() {
    if (manual && running() && stage !== 'approval') manual = paused = false;
    else paused = !paused;
    controls();
    lastTime = null;
    invalidate();
  }

  function advance(dt) {
    if (manual || !running() || (stage === 'approval' && $('mode').value === 'agent')) return;
    elapsed += dt;
    if (elapsed >= stageInfo().seconds) enter(stageInfo().next);
    else updateText();
  }

  function invalidate() {
    drawRequested = true;
    schedule();
  }

  function schedule() {
    if (!frameId && !document.hidden) frameId = requestAnimationFrame(frame);
  }

  function frame(now) {
    frameId = 0;
    const dt = lastTime === null || paused ? 0 : Math.min(.05, (now - lastTime) * .001) * Number($('speed').value);
    lastTime = now;
    if (!paused) advance(dt);
    const reduced = reduceMotion.matches;
    const finished = ['done', 'error'].includes(stageInfo().state) && loaders[0].loader.elapsed > 1.2;
    if (drawRequested || (!reduced && !finished && !paused)) {
      for (const [i, { loader, canvas }] of loaders.entries()) {
        const n = dt > .05 ? 2 : 1;
        for (let j = 0; j < n; j++) loader.step(dt / n, reduced);
        loader.draw(canvas, i === active ? appearance || 'active' : 'dark');
        if (i === active && stage !== 'idle') loader.draw($('inline'), appearance || 'paper');
      }
      drawRequested = false;
    }
    const advancing = !manual && running() && (stage !== 'approval' || $('mode').value === 'auto');
    if (!paused && (advancing || (!reduced && !finished))) schedule();
    else lastTime = null;
  }

  $('approve').onclick = () => answerPlan(true);
  $('reject').onclick = () => answerPlan(false);
  $('reset').onclick = reset;
  $('pause').onclick = togglePause;
  $('replay').onclick = begin;
  $('speed').onchange = controls;
  $('mode').onchange = () => {
    if (stage === 'approval') {
      elapsed = 0;
      manual = false;
    }
    controls();
    invalidate();
  };
  $('composer').onsubmit = e => {
    e.preventDefault();
    if (running()) reset();
    else begin();
  };
  $('prompt').onkeydown = e => {
    if (e.key === 'Enter' && running() && !e.isComposing) {
      e.preventDefault();
      $('prompt').blur();
    }
  };
  document.querySelectorAll('[data-lang]').forEach(b => { b.onclick = () => setLanguage(b.dataset.lang); });
  document.addEventListener('visibilitychange', () => {
    lastTime = null;
    if (!document.hidden) invalidate();
  });
  $('conversation').addEventListener('animationend', e => {
    if (e.animationName === 'exit' && stage !== 'approval') $('approval').hidden = true;
    if (e.animationName === 'add-step') e.target.classList.remove('in');
    if (e.animationName === 'add-step' || e.animationName === 'enter') scrollToEnd();
  });
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) {
      if (stage !== 'approval') $('approval').hidden = true;
      $('steps').querySelectorAll('.in').forEach(row => row.classList.remove('in'));
    }
    invalidate();
  });

  buildGallery();
  active = Math.max(0, families.findIndex(([id]) => id === params.get('curve')));
  if (params.get('auto') === '1') $('mode').value = 'auto';
  setLanguage(lang);
  if (Object.hasOwn(preview, params.get('state'))) {
    manual = true;
    enter(preview[params.get('state')], true);
  } else begin();
})();
