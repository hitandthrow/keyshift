import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { zipSync } from 'fflate';
import { decode, uri, InputError, makeAccount } from './converter.js';
const el = (id) => document.getElementById(id);
const click = (id, fn) => el(id).addEventListener('click', fn);
const clone = (id) => el(id).content.cloneNode(true);
const icon = (button, name) =>
  button.replaceChildren(
    el('icons')
      .content.querySelector('.lucide-' + name)
      .cloneNode(true),
  );
const plural = (n) => (n === 1 ? '1 account' : n + ' accounts');
const label = (a) => a.issuer || a.name || 'Unnamed account';
const sub = (a) =>
  (a.issuer
    ? (a.name.startsWith(a.issuer + ':') ? a.name.slice(a.issuer.length + 1) : a.name).trim()
    : '') || a.type;
const sleep = (t) => new Promise((resolve) => setTimeout(resolve, t));
const err = (e) =>
  e instanceof InputError
    ? e.message
    : 'Could not read this export. Check the original QR code or URL.';
const tabs = Array.from(document.querySelectorAll('[data-panel]'));
let accounts = [],
  batches = new Map(),
  demo = false,
  busy = false,
  mode = 'upload',
  generation = 0;
let cameraToken = 0,
  stream = null,
  hideTimer,
  exportToken = 0;
function message(msg = '', error = false) {
  const box = el('feedback');
  if (!el('results').hidden) el('items').before(box);
  else el('inputPanel').after(box);
  box.hidden = !msg;
  box.textContent = msg;
  box.classList.toggle('error', error);
}
function stopCamera() {
  cameraToken++;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  el('video').srcObject = null;
  el('cameraStart').hidden = false;
  el('live').hidden = true;
}
function playMode(id) {
  if (busy) return;
  stopCamera();
  mode = id;
  message();
  if (id !== 'paste') el('urls').value = '';
  for (const t of tabs) {
    const active = t.dataset.panel === id;
    t.setAttribute('aria-pressed', active);
    el(t.dataset.panel).hidden = !active;
  }
  if (id === 'paste') el('urls').focus();
}
for (const t of tabs) t.onclick = () => playMode(t.dataset.panel);
function toggleBusy(state) {
  busy = state;
  for (const b of [...tabs, el('browse'), el('back'), el('demo'), el('files')]) b.disabled = state;
  el('inputPanel').setAttribute('aria-busy', state);
}
function openDialog(title, id) {
  stopCamera();
  conceal();
  el('heading').textContent = title;
  el('modalBody').replaceChildren(clone(id));
  el('modal').showModal();
  el('modal').scrollTop = 0;
}
function closeDialog() {
  exportToken++;
  el('modal').close();
  el('modalBody').replaceChildren();
}
click('close', closeDialog);
el('modal').oncancel = (e) => {
  e.preventDefault();
  closeDialog();
};
el('modal').onclick = (e) => {
  if (e.target === el('modal')) {
    const r = el('modal').getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      closeDialog();
  }
};
click('guide', () => openDialog('How to use Keyshift', 'instructions'));
click('theme', () => {
  const dark = document.documentElement.classList.toggle('dark');
  icon(el('theme'), dark ? 'sun' : 'moon');
  el('theme').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
});
function clear() {
  generation++;
  closeDialog();
  stopCamera();
  conceal();
  toggleBusy(false);
  accounts = [];
  batches.clear();
  demo = false;
  el('items').replaceChildren();
  el('results').hidden = true;
  el('inputPanel').hidden = false;
  el('inputPanel').after(el('feedback'));
  el('urls').value = '';
  el('files').value = '';
  el('demo').hidden = false;
  el('back').hidden = true;
  playMode('upload');
}
function addPart(part) {
  const { size, index, id } = part;
  const key = id + '/' + size;
  const seen = new Set(accounts.map((a) => JSON.stringify(a)));
  const added = part.accounts.filter((a) => {
    const s = JSON.stringify(a);
    if (seen.has(s)) return false;
    seen.add(s);
    return true;
  });
  if (accounts.length + added.length > 1000)
    throw new InputError(
      'This page supports up to 1,000 accounts. Export these before adding more.',
    );
  if (size > 1) {
    if (!batches.has(key)) batches.set(key, { size, got: new Set() });
    batches.get(key).got.add(index);
  }
  accounts.push(...added);
  return part.accounts.length - added.length;
}
function pending() {
  const warnings = [];
  for (const { size, got } of batches.values()) {
    if (got.size === size) continue;
    const missing = Array.from({ length: size }, (_, i) => i)
      .filter((i) => !got.has(i))
      .map((i) => i + 1);
    warnings.push(
      'Received ' +
        got.size +
        ' of ' +
        size +
        ' QR codes. Missing ' +
        missing.slice(0, 12).join(', ') +
        (missing.length > 12 ? '…' : '.'),
    );
  }
  return warnings.join(' ');
}
function finish(skipped, errors, initialCount = 0) {
  toggleBusy(false);
  if (accounts.length && (!errors.length || accounts.length > initialCount)) render();
  let msg = errors.join(' ');
  if (skipped)
    msg +=
      (msg ? ' ' : '') + 'Skipped ' + skipped + ' duplicate' + (skipped === 1 ? '' : 's') + '.';
  message(msg, errors.length > 0);
}
click('erase', () => {
  el('urls').value = '';
  message();
  el('urls').focus();
});
click('convert', () => {
  const lines = el('urls')
    .value.split(/\r?\n/)
    .map((v) => v.trim())
    .filter(Boolean);
  if (!lines.length) return message('Paste a migration URL first.', true);
  if (lines.length > 100) return message('Paste up to 100 URLs at a time.', true);
  const initialCount = accounts.length;
  let skipped = 0,
    errors = [];
  for (let i = 0; i < lines.length; i++) {
    try {
      skipped += addPart(decode(lines[i]));
    } catch (e) {
      errors.push('Line ' + (i + 1) + '. ' + err(e));
    }
  }

  finish(skipped, errors, initialCount);
});
el('urls').onkeydown = (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    el('convert').click();
  }
};
click('back', render);
click('add', () => {
  conceal();
  el('inputPanel').after(el('feedback'));
  el('items').replaceChildren();
  el('inputPanel').hidden = false;
  el('results').hidden = true;
  el('demo').hidden = true;
  el('back').hidden = false;
  playMode(mode);
  if (mode !== 'paste') tabs.find((t) => t.dataset.panel === mode).focus();
});
click('reset', () => {
  if (demo) return clear();
  openDialog('Clear all accounts?', 'discard');
  click('cancel', closeDialog);
  click('confirm', clear);
});
click('demo', () => {
  stopCamera();
  demo = true;
  el('urls').value = '';
  accounts = ['Example Mail', 'Sample Studio', 'Demo Workspace'].map((issuer, i) =>
    makeAccount(
      new TextEncoder().encode('dummy-example-only-' + i),
      'alex@example.com',
      issuer,
      'SHA1',
      'SIX',
      i === 2 ? 'HOTP' : 'TOTP',
      0n,
    ),
  );
  render();
});
function conceal() {
  clearTimeout(hideTimer);
  for (const b of el('items').querySelectorAll('.show')) {
    b.parentElement.querySelector('code').textContent = '•••• •••• ••••';
    icon(b, 'eye');
    b.title = 'Reveal key';
    b.setAttribute('aria-label', b.title);
  }
}
function render() {
  stopCamera();
  message();
  conceal();
  el('urls').value = '';
  el('results').hidden = false;
  el('inputPanel').hidden = true;
  el('outputTitle').textContent = demo ? 'Demo accounts' : 'Imported accounts';
  el('summary').textContent = demo
    ? 'These sample accounts are for testing only.'
    : plural(accounts.length) + ' ready to export. Revealed keys hide after 30 seconds.';
  el('batch').textContent = pending();
  el('batch').hidden = !pending();
  el('add').hidden = demo;
  el('items').replaceChildren();
  for (const [i, a] of accounts.entries()) {
    const fragment = clone('item'),
      get = (s) => fragment.querySelector(s);
    const info = get('.info'),
      more = get('.more'),
      show = get('.show'),
      code = get('code'),
      copy = get('.copy');
    get('.initial').textContent = Array.from(label(a))[0].toUpperCase();
    get('b').textContent = label(a);
    get('small').textContent = sub(a);
    get('.qr').onclick = () => showQR(a, i);
    more.onclick = () => {
      const open = info.hidden;
      conceal();
      for (const item of el('items').querySelectorAll('.info')) item.hidden = true;
      for (const btn of el('items').querySelectorAll('.more'))
        btn.setAttribute('aria-expanded', false);
      info.hidden = !open;
      more.setAttribute('aria-expanded', open);
    };
    get('.meta').textContent = [
      a.type,
      a.algorithm,
      { SIX: 6, EIGHT: 8, SEVEN: 7 }[a.digits] + ' digits',
      a.type === 'TOTP' ? '30 seconds' : 'Counter ' + a.counter,
    ].join(' · ');
    code.textContent = '•••• •••• ••••';
    show.onclick = () => {
      const reveal = code.textContent !== a.totpSecret;
      conceal();
      if (reveal) {
        code.textContent = a.totpSecret;
        icon(show, 'eye-off');
        show.title = 'Hide key';
        show.setAttribute('aria-label', show.title);
        hideTimer = setTimeout(conceal, 30000);
      }
    };
    copy.onclick = async () => {
      const version = generation;
      try {
        await navigator.clipboard.writeText(a.totpSecret);
        if (version !== generation) return;
        icon(copy, 'check');
        message('Setup key copied. Clear your clipboard after use.');
        setTimeout(() => icon(copy, 'copy'), 2200);
      } catch {
        message('Clipboard access unavailable. Reveal the setup key and copy it manually.', true);
      }
    };
    get('.remove').onclick = () => {
      accounts.splice(i, 1);
      accounts.length ? render() : clear();
    };
    el('items').append(fragment);
  }
  el('outputTitle').focus({ preventScroll: true });
  if (el('results').getBoundingClientRect().top < 0)
    el('results').scrollIntoView({ block: 'start' });
}
const surface = document.createElement('canvas'),
  ctx = surface.getContext('2d', { willReadFrequently: true });
function read(source, w, h, max) {
  const factor = Math.min(max / Math.max(w, h), 2);
  const width = Math.round(w * factor),
    height = Math.round(h * factor);
  if (Math.min(width, height) < 30) return;
  surface.width = width;
  surface.height = height;
  try {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0, width, height);
    const pixels = ctx.getImageData(0, 0, width, height);
    return jsQR(pixels.data, width, height, { inversionAttempts: 'attemptBoth' })?.data;
  } finally {
    surface.width = surface.height = 1;
  }
}
async function readFile(file) {
  if (file.size > 15 * 1024 * 1024) throw new InputError('Image exceeds 15 MB.');
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (
    !(
      (head[0] === 255 && head[1] === 216) ||
      (head[0] === 137 && head[1] === 80) ||
      (head[0] === 82 && head[8] === 87)
    )
  )
    throw new InputError('Choose a PNG, JPG or WebP image.');
  const img = new Image(),
    url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const w = img.naturalWidth,
      h = img.naturalHeight;
    if (w * h > 65000000)
      throw new InputError('Image resolution is too high. Crop to just the QR code.');
    for (const max of [1100, 1750, 700]) {
      const result = read(img, w, h, max);
      if (result) return decode(result);
      if (Math.max(w, h) * 2 <= max) break;
      await sleep(1);
    }
    throw new InputError('QR not found. Crop to one sharp, fully visible code and try again.');
  } finally {
    URL.revokeObjectURL(url);
    img.removeAttribute('src');
  }
}
async function ingest(files) {
  if (busy || !files.length || !el('inputPanel').offsetWidth || el('modal').open) return;
  if (files.length > 100) return message('Select up to 100 images at a time.', true);
  playMode('upload');
  toggleBusy(true);
  const version = generation;
  const initialCount = accounts.length;
  let skipped = 0,
    errors = [];
  for (let i = 0; i < files.length; i++) {
    message('Reading image ' + (i + 1) + ' of ' + files.length + '…');
    await sleep(20);
    if (version !== generation) return;
    try {
      const data = await readFile(files[i]);
      if (version !== generation) return;
      skipped += addPart(data);
    } catch (e) {
      errors.push('Image ' + (i + 1) + '. ' + err(e));
    }
  }
  if (version === generation) finish(skipped, errors, initialCount);
}
click('upload', (e) => {
  if (e.target !== el('files') && !busy) el('files').click();
});
el('files').onchange = (e) => {
  const files = Array.from(e.target.files);
  e.target.value = '';
  ingest(files);
};
for (const event of ['dragover', 'drop']) window.addEventListener(event, (e) => e.preventDefault());
el('upload').ondragover = () => el('upload').classList.add('over');
el('upload').ondragleave = () => el('upload').classList.remove('over');
el('upload').ondrop = (e) => {
  el('upload').classList.remove('over');
  ingest(Array.from(e.dataTransfer.files));
};
document.addEventListener('paste', (e) => {
  if (
    !el('upload').hidden &&
    !el('inputPanel').hidden &&
    !el('modal').open &&
    e.clipboardData?.files.length
  ) {
    e.preventDefault();
    ingest(Array.from(e.clipboardData.files));
  }
});
click('stop', stopCamera);
click('start', async () => {
  message();
  stopCamera();
  const token = cameraToken,
    video = el('video');
  if (!navigator.mediaDevices?.getUserMedia)
    return message(
      'Camera is unavailable in this browser. Choose QR image or Paste URL instead.',
      true,
    );
  el('cameraStart').hidden = true;
  el('live').hidden = false;
  el('camInfo').textContent = 'Allow camera access in your browser.';
  try {
    const input = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
    });
    if (token !== cameraToken) {
      input.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = input;
    video.srcObject = stream;
    await video.play();
    if (token !== cameraToken) return;
    el('camInfo').textContent = 'Keep one complete QR code in view.';
    const end = Date.now() + 90000;
    let frames = 0;
    while (token === cameraToken) {
      if (Date.now() > end || !stream.active) {
        stopCamera();
        message('Camera stopped. Start again or choose a QR image.');
        return;
      }
      if (video.readyState >= 2) {
        const data = read(
          video,
          video.videoWidth,
          video.videoHeight,
          ++frames % 4 === 0 ? 1500 : 950,
        );
        if (data) {
          stopCamera();
          try {
            finish(addPart(decode(data)), []);
          } catch (e) {
            message(err(e), true);
          }
          return;
        }
      }
      await sleep(160);
    }
  } catch {
    if (token !== cameraToken) return;
    stopCamera();
    message(
      'Couldn’t open the camera. Check browser permissions or choose a QR image instead.',
      true,
    );
  }
});
function download(blob, name) {
  const link = document.createElement('a'),
    url = URL.createObjectURL(blob);
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
function canvasFor(a) {
  const result = QRCode.create(uri(a), { errorCorrectionLevel: 'M' }),
    c = document.createElement('canvas');
  const n = result.modules.size,
    sz = Math.max(5, Math.ceil(600 / (n + 8)));
  c.width = c.height = (n + 8) * sz;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#000';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (result.modules.get(y, x)) g.fillRect((x + 4) * sz, (y + 4) * sz, sz, sz);
  return c;
}
function png(c) {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject()), 'image/png'),
  );
}
const fileName = (i) => 'account-' + String(i + 1).padStart(3, '0') + '.png';
function showQR(a, i) {
  let c;
  try {
    c = canvasFor(a);
  } catch {
    return message('This account is too large for a QR code. Use JSON export.', true);
  }
  openDialog('Account QR code', 'qrPanel');
  el('qrName').textContent = label(a) + ' · ' + sub(a);
  el('modalBody').querySelector('.canvasWrap').append(c);
  const token = exportToken;
  click('savePng', async () => {
    try {
      const blob = await png(c);
      if (token === exportToken) download(blob, fileName(i));
    } catch {
      if (token === exportToken) el('qrName').textContent = 'Could not save PNG. Try JSON export.';
    }
  });
}
click('export', () => {
  openDialog('Export accounts', 'exportOptions');
  el('countMsg').textContent =
    plural(accounts.length) +
    (demo ? ' · Demo data only' : '') +
    (pending() ? ' · Incomplete batch. Only the listed accounts will be exported.' : '');
  click('json', () => {
    download(
      new Blob([JSON.stringify(accounts, null, 2)], { type: 'application/json' }),
      demo ? 'demo-accounts.json' : 'accounts.json',
    );
    closeDialog();
  });
  click('zip', async () => {
    const token = exportToken,
      files = {};
    el('zip').disabled = el('json').disabled = true;
    try {
      for (let i = 0; i < accounts.length; i++) {
        el('exportInfo').textContent =
          'Generating QR code ' + (i + 1) + ' of ' + accounts.length + '…';
        const blob = await png(canvasFor(accounts[i]));
        files[fileName(i)] = new Uint8Array(await blob.arrayBuffer());
        if (token !== exportToken) return;
      }
      download(
        new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' }),
        demo ? 'demo-qr-codes.zip' : 'qr-codes.zip',
      );
      closeDialog();
    } catch {
      if (token === exportToken) {
        el('exportInfo').textContent = 'Could not create all QR codes. Try the JSON download.';
        el('zip').disabled = el('json').disabled = false;
      }
    }
  });
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopCamera();
    conceal();
    if (el('qrName')) closeDialog();
  }
});
window.addEventListener('pagehide', clear);
window.addEventListener('pageshow', () => {
  el('urls').value = '';
  el('files').value = '';
});
