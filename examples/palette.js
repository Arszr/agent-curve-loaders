(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  const t = (zh, english) => en ? english : zh;
  const image = $('image');
  const ctx = image.getContext('2d', { willReadFrequently: true });
  const indicator = AgentCurveLoaders.createLoader($('loader'), {
    curve: 'rose', state: 'waiting', size: 32, color: '#183450',
  });

  if (en) {
    document.documentElement.lang = 'en';
    document.title = 'Image palette · Agent Curve Loaders';
    $('back').href = '../index.html?lang=en';
    $('language').href = '?lang=zh';
    $('language').lang = 'zh-CN';
    $('language').textContent = '中文';
    $('title').textContent = 'Image palette';
    $('hint').textContent = 'Drop an image to find up to six colors. Files stay on your device.';
    $('sample').textContent = 'Use sample';
    $('choose').textContent = 'Choose image';
  }

  // The loader follows actual decode, user confirmation and color extraction events.
  function status(state, message) {
    indicator.update({ state, color: state === 'error' ? '#b52a18' : '#183450' });
    $('status').dataset.state = state;
    $('status').textContent = message;
    $('action').disabled = state === 'thinking' || state === 'working';
    $('action').textContent = state === 'done' ? t('复制 CSS', 'Copy CSS')
      : state === 'error' ? t('换张图片', 'Try another')
      : t('提取配色', 'Extract colors');
  }

  let revision = 0;
  let colors = [];
  function reset() {
    colors = [];
    $('swatches').replaceChildren();
    $('manual').hidden = true;
    return ++revision;
  }

  // Small, deterministic Canvas landscape. No remote image, CORS or file picker required.
  function sample() {
    reset();
    image.width = 1440;
    image.height = 720;
    image.setAttribute('aria-label', t('示例图，日落时分的山湖', 'Sample landscape at sunset'));
    const sky = ctx.createLinearGradient(0, 0, 0, 720);
    ['#6989b4', '#f9ae8f', '#ffe2a6', '#78a9b5', '#235475'].forEach((c, i) => sky.addColorStop(i / 4, c));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1440, 720);
    ctx.fillStyle = '#fff4c6';
    ctx.beginPath();
    ctx.arc(942, 256, 89, 0, 2 * Math.PI);
    ctx.fill();
    let seed = 417;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 3; i++) {
      const water = 477;
      ctx.fillStyle = ['#b77682', '#635e85', '#173f57'][i];
      ctx.beginPath();
      ctx.moveTo(0, water);
      for (let x = 0; x <= 1440; x += 3) {
        const ridge = Math.sin(x / 98 + i) * 35 + Math.cos(x / 29) * 7 + random() * 6;
        const y = 315 + 75 * i - Math.abs(x - 900) * .19 + ridge;
        ctx.lineTo(x, Math.min(water, y));
      }
      ctx.lineTo(1440, water);
      ctx.fill();
    }
    for (let i = 0; i < 460; i++) {
      const x = random() * 1440;
      const y = 482 + random() * 238;
      ctx.fillStyle = Math.abs(x - 942) < 80 ? '#ffdf9d' : '#91d1db70';
      ctx.fillRect(x, y, 3 + random() * 54, 1 + random() * 3);
    }
    status('waiting', t('示例图已就绪', 'Sample ready'));
  }

  async function openImage(file) {
    const id = reset();
    if (!file || !/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type) || file.size > 25 * 1024 * 1024) {
      status('error', t('请选择 25 MB 以内的 JPG、PNG、WebP、GIF 或 AVIF 图片。', 'Choose a JPG, PNG, WebP, GIF or AVIF up to 25 MB.'));
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      status('thinking', t('正在读取图片', 'Reading image'));
      const source = new Image();
      source.src = url;
      await source.decode();
      if (revision !== id) return;
      const scale = Math.min(1, 1440 / Math.max(source.naturalWidth, source.naturalHeight));
      image.width = Math.max(1, Math.round(source.naturalWidth * scale));
      image.height = Math.max(1, Math.round(source.naturalHeight * scale));
      ctx.drawImage(source, 0, 0, image.width, image.height);
      image.setAttribute('aria-label', file.name);
      status('waiting', t('图片已就绪', 'Image ready'));
    } catch {
      if (revision === id) status('error', t('读取失败，请重新选择图片。', 'Could not read this image. Choose another.'));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // Build a 12-bit histogram, weighting partially transparent pixels by opacity.
  function histogram() {
    const data = ctx.getImageData(0, 0, image.width, image.height).data;
    const bins = new Map();
    for (let i = 0; i < data.length; i += 4) {
      const w = data[i + 3] / 255;
      if (!w) continue;
      const key = (data[i] >> 4) * 256 + (data[i + 1] >> 4) * 16 + (data[i + 2] >> 4);
      if (!bins.has(key)) bins.set(key, [0, 0, 0, 0]);
      const bin = bins.get(key);
      for (let c = 0; c < 3; c++) bin[c] += data[i + c] * w;
      bin[3] += w;
    }
    return [...bins.values()].map(([r, g, b, w]) => [r / w, g / w, b / w, w]);
  }

  const distance = (a, b) => (a[0]-b[0]) ** 2 + (a[1]-b[1]) ** 2 + (a[2]-b[2]) ** 2;
  const frame = () => new Promise(requestAnimationFrame);
  async function extract() {
    const id = reset();
    status('working', t('正在提取主色', 'Extracting colors'));
    await frame();
    if (revision !== id) return;
    const bins = histogram();
    if (!bins.length) {
      status('error', t('图片全部透明，请选择其他图片。', 'This image is transparent. Choose another.'));
      return;
    }
    // Seed from the most frequent color, then add well-separated colors.
    let centers = [bins.reduce((a, b) => a[3] > b[3] ? a : b)];
    while (centers.length < 6) {
      let best, score = 0;
      for (const bin of bins) {
        const d = Math.min(...centers.map(c => distance(c, bin)));
        if (d > 30 ** 2 && d * bin[3] > score) {
          score = d * bin[3];
          best = bin;
        }
      }
      if (!best) break;
      centers.push(best);
    }
    // Yield between k-means passes to keep the UI responsive and allow a new image.
    for (let step = 0; step < 10; step++) {
      await frame();
      if (revision !== id) return;
      const sums = centers.map(() => [0, 0, 0, 0]);
      for (const bin of bins) {
        const nearest = centers.reduce((n, c, i) => distance(c, bin) < distance(centers[n], bin) ? i : n, 0);
        for (let c = 0; c < 3; c++) sums[nearest][c] += bin[c] * bin[3];
        sums[nearest][3] += bin[3];
      }
      const next = sums.map(([r, g, b, w], i) => w ? [r/w, g/w, b/w, w] : centers[i]);
      const settled = next.every((c, i) => distance(c, centers[i]) < .25);
      centers = next;
      if (settled) break;
    }
    for (const center of centers.sort((a, b) => b[3] - a[3])) {
      const rgb = center.slice(0, 3).map(Math.round);
      const hex = '#' + rgb.map(c => c.toString(16).padStart(2, '0')).join('').toUpperCase();
      const btn = document.createElement('button');
      const [r, g, b] = rgb.map(c => c < 11 ? c / 3294.6 : ((c / 255 + .055) / 1.055) ** 2.4);
      btn.style.backgroundColor = hex;
      btn.style.color = .2126 * r + .7152 * g + .0722 * b > .179 ? '#000' : '#fff';
      btn.textContent = hex;
      btn.setAttribute('aria-label', t('复制 ', 'Copy ') + hex);
      btn.onclick = () => copy(hex, hex);
      $('swatches').append(btn);
      colors.push(hex);
    }
    status('done', t('点击色块复制色值', 'Select a swatch to copy its hex code'));
  }

  async function copy(text, name) {
    const id = revision;
    try {
      await navigator.clipboard.writeText(text);
      if (revision !== id) return;
      $('manual').hidden = true;
      $('status').textContent = t('已复制 ', 'Copied ') + name;
    } catch {
      if (revision !== id) return;
      $('manual').hidden = false;
      $('manual').value = text;
      $('manual').setAttribute('aria-label', t('手动复制', 'Copy manually'));
      $('manual').select();
      $('status').textContent = t('请手动复制所选文字', 'Copy the selected text manually');
    }
  }

  $('action').onclick = () => {
    if ($('status').dataset.state === 'error') return $('picker').click();
    if (!colors.length) return extract();
    const vars = colors.map((hex, i) => '  --color-' + (i + 1) + ': ' + hex + ';');
    copy(':root {\n' + vars.join('\n') + '\n}', 'CSS');
  };
  $('sample').onclick = sample;
  $('choose').onclick = () => $('picker').click();
  $('picker').onchange = e => {
    if (e.target.files[0]) openImage(e.target.files[0]);
    e.target.value = '';
  };
  document.ondragover = e => {
    e.preventDefault();
    document.body.classList.add('over');
  };
  document.ondragleave = e => { if (!e.relatedTarget) document.body.classList.remove('over'); };
  document.ondrop = e => {
    e.preventDefault();
    document.body.classList.remove('over');
    openImage(e.dataTransfer.files[0]);
  };
  sample();
})();
