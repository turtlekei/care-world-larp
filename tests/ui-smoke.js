// UI smoke test: runs the real Player.html / Host.html in jsdom,
// with google.script.run wired to the REAL GAS logic (loaded in a vm sandbox).
// Run: npm install && npm run test:ui  (jsdom is a dev-only dependency; not pushed to GAS)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const REPO = path.resolve(__dirname, '..');
const PIN = 'smoke-pin-9999';
const WEBAPP = 'https://script.google.com/macros/s/TESTDEPLOY/exec';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.log('  FAIL ' + name + (extra ? '  -> ' + extra : '')); }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- real backend in a vm sandbox ----
function makeBackend() {
  const props = { HOST_PIN: PIN };
  const cache = {};
  const sb = {
    console,
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => (k in props ? props[k] : null),
      setProperty: (k, v) => { props[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({
      put: (k, v) => { cache[k] = v; }, get: (k) => (k in cache ? cache[k] : null) }) },
    Utilities: { getUuid: () => require('crypto').randomUUID(), sleep() {} },
  };
  vm.createContext(sb);
  for (const f of ['StoryData.gs', 'AssetConfig.gs', 'GameService.gs', 'AuthService.gs']) {
    vm.runInContext(fs.readFileSync(path.join(REPO, 'src', f), 'utf8'), sb, { filename: f });
  }
  const j = (x) => JSON.parse(JSON.stringify(x));
  return {
    sb,
    api: {
      getGameState: () => j(sb.getGameState()),
      getRoleContent: (r) => j(sb.getRoleContent(r)),
      authenticateHost: (p) => j(sb.authenticateHost(p)),
      advanceStage: (s, t) => j(sb.advanceStage(s, t)),
      resetGame: (t) => j(sb.resetGame(t)),
    },
  };
}

// ---- assemble an HTML template the way GAS would (includes + scriptlets) ----
function assemble(file, scriptlets) {
  let html = fs.readFileSync(path.join(REPO, 'src', file), 'utf8');
  html = html.replace(/<\?!=\s*include\('(\w+)'\)\s*\?>/g, (_, name) =>
    fs.readFileSync(path.join(REPO, 'src', name + '.html'), 'utf8'));
  for (const [pattern, value] of scriptlets) html = html.replace(pattern, value);
  if (/<\?/.test(html)) throw new Error('unprocessed scriptlet in ' + file);
  return html;
}

// ---- build a jsdom window with the fake google.script.run ----
function openPage(html, backend, seedStorage) {
  const dom = new JSDOM(html, {
    url: 'https://script.googleusercontent.com/macros/echo',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.__calls = [];
      window.scrollTo = function () {};
      if (seedStorage) for (const [k, v] of Object.entries(seedStorage)) window.localStorage.setItem(k, v);
      window.google = {
        script: {
          run: makeRunner(window, backend),
        },
      };
    },
  });
  return dom;
}

function makeRunner(window, backend) {
  function build(handlers) {
    return new Proxy({}, {
      get(_, name) {
        if (name === 'withSuccessHandler') return (fn) => build({ ...handlers, ok: fn });
        if (name === 'withFailureHandler') return (fn) => build({ ...handlers, fail: fn });
        return (...args) => {
          window.__calls.push(name);
          setTimeout(() => {
            try {
              const res = backend.api[name](...args);
              if (handlers.ok) handlers.ok(res);
            } catch (err) {
              if (handlers.fail) handlers.fail({ message: String(err && err.message || err) });
            }
          }, 0);
        };
      },
    });
  }
  return build({});
}

function makeVisible(window) {
  Object.defineProperty(window.document, 'visibilityState', { get: () => 'visible', configurable: true });
}

(async () => {
  console.log('\n== Player page (role A) ==');
  const backend = makeBackend();
  const playerHtml = assemble('Player.html', [
    [/<\?!=\s*JSON\.stringify\(pageData\.roleId\)\s*\?>/, '"A"'],
  ]);

  const p1 = openPage(playerHtml, backend);
  makeVisible(p1.window);
  await wait(400);
  let w = p1.window, d = w.document;

  const navBtns = () => [...d.querySelectorAll('#pageNav button')];
  check('stage 0: P01 is the only enabled page', navBtns().filter((b) => !b.disabled).map((b) => b.dataset.goto).join() === 'P01',
    navBtns().map((b) => b.dataset.goto + (b.disabled ? '(locked)' : '')).join(','));
  check('stage 0: waiting note visible', !d.querySelector('.wait-note').classList.contains('hidden'));
  check('stage 0: no story text rendered', !d.body.textContent.includes('屋頂漏水'));
  check('stage 0: ending not rendered', !d.getElementById('page-P07'));

  // host advances to stage 2 on the real backend
  const token = backend.api.authenticateHost(PIN).token;
  backend.api.advanceStage(2, token);
  w.document.dispatchEvent(new w.Event('visibilitychange'));
  await wait(400);

  check('stage 2: unlock notice shown (no forced jump)', !d.getElementById('unlockNotice').classList.contains('hidden'));
  check('stage 2: P02 P03 P04 enabled', ['P02', 'P03', 'P04'].every((id) => {
    const b = d.querySelector(`#pageNav button[data-goto="${id}"]`); return b && !b.disabled; }));
  check('stage 2: P05 still locked', d.querySelector('#pageNav button[data-goto="P05"]').disabled);
  check('stage 2: ending NOT in DOM (no leak)', !d.getElementById('page-P07'));
  check('stage 2: event 02 text NOT in DOM', !d.body.textContent.includes('有限的修繕預算'));
  check('stage 2: event 01 title in DOM', d.body.textContent.includes('圖書館暫停開放'));
  check('stage 2: waiting note hidden', d.querySelector('.wait-note').classList.contains('hidden'));
  check('stage 2: P02 audio has sources and preload=none',
    (() => { const a = d.querySelector('audio.role-audio'); return a && a.getAttribute('preload') === 'none' && a.querySelectorAll('source').length === 1; })());
  check('stage 2: active page stays on P01 (no auto switch)', d.getElementById('page-P01').classList.contains('active'));

  // write an answer, verify localStorage key format
  const p4 = d.getElementById('f-e1-decision');
  p4.value = '我會先與夥伴討論';
  p4.dispatchEvent(new w.Event('input', { bubbles: true }));
  const sid = backend.api.getGameState().sessionId;
  const key = `care:CARE01:${sid}:A:e1-decision`;
  check('answer saved under care:{gameId}:{sessionId}:{roleId}:{field}', w.localStorage.getItem(key) === '我會先與夥伴討論', key);

  // reload: new window seeded with the saved localStorage
  const seed = {};
  for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); seed[k] = w.localStorage.getItem(k); }
  const p2 = openPage(playerHtml, backend, seed);
  makeVisible(p2.window);
  await wait(400);
  const restored = p2.window.document.getElementById('f-e1-decision');
  check('reload restores answer and unlock state', restored && restored.value === '我會先與夥伴討論' &&
    !p2.window.document.querySelector('#pageNav button[data-goto="P03"]').disabled);

  // reset -> new session: old answers not shown, stage back to 0
  backend.api.resetGame(token);
  p2.window.document.dispatchEvent(new p2.window.Event('visibilitychange'));
  await wait(400);
  const after = p2.window.document.getElementById('f-e1-decision');
  check('after reset: new session, old answer not shown (stage 0 again)',
    !after && p2.window.document.querySelectorAll('#pageNav button:not([disabled])').length === 1);

  // late stages: P07 ending + compare, P08 iceberg fields, P09 prayer
  const lateBackend = makeBackend();
  const late = openPage(playerHtml, lateBackend);
  makeVisible(late.window);
  await wait(200);
  lateBackend.api.advanceStage(5, lateBackend.api.authenticateHost(PIN).token);
  late.window.document.dispatchEvent(new late.window.Event('visibilitychange'));
  await wait(400);
  const ld = late.window.document;
  check('stage 5: P07 P08 P09 all unlocked', ['P07','P08','P09'].every((id) => ld.getElementById('page-' + id)));
  check('stage 5: ending text rendered', ld.getElementById('page-P07').textContent.includes('虛構結局') || ld.getElementById('page-P07').textContent.includes('社區採取分階段修繕'));
  check('stage 5: P08 has 5 iceberg fields', ld.querySelectorAll('#page-P08 textarea[data-field^="ice-"]').length === 5);
  check('stage 5: P09 prayer field present', !!ld.getElementById('f-prayer-personal'));
  check('stage 5: P07 compare box rendered', !!ld.getElementById('compareBox'));
  check('stage 5: no JS errors thrown (nav complete)', ld.querySelectorAll('#pageNav button').length === 9);

  console.log('\n== Host page ==');
  const hostHtml = assemble('Host.html', [
    [/<\?!=\s*pageData\.storyTitle\s*\?>/, 'test'],
    [/<\?!=\s*JSON\.stringify\(pageData\)\.replace\(\/<\/g, '\\\\u003c'\)\s*\?>/,
      (() => {
        const pd = {
          storyTitle: 'test', hostPages: backend.sb.STORY_DATA.hostPages && JSON.parse(JSON.stringify(backend.sb.STORY_DATA.hostPages)),
          slides: JSON.parse(JSON.stringify(backend.sb.HOST_SLIDES)),
          webAppUrl: WEBAPP,
          roles: JSON.parse(JSON.stringify(backend.sb.STORY_DATA.roles)).map((r) => ({
            roleId: r.roleId, name: r.name, identity: r.identity,
            portrait: 'https://example.invalid/' + r.roleId + '.png' })),
        };
        return JSON.stringify(pd).replace(/</g, '\\u003c');
      })()],
  ]);
  const h = openPage(hostHtml, backend);
  makeVisible(h.window);
  await wait(200);
  const hw = h.window, hd = hw.document;
  check('host login screen shown first', !hd.getElementById('login').classList.contains('hidden'));

  hd.getElementById('pin').value = 'wrong';
  hw.hostLogin();
  await wait(100);
  check('wrong PIN shows error, deck stays hidden',
    hd.getElementById('loginStatus').classList.contains('error') && hd.getElementById('deck').classList.contains('hidden'));

  hd.getElementById('pin').value = PIN;
  hw.hostLogin();
  await wait(1200); // WRONG_PIN has a delay; correct PIN does not, but allow timers
  check('correct PIN opens deck', !hd.getElementById('deck').classList.contains('hidden'));
  check('H01 shows cover title', hd.getElementById('slideTitle').textContent === '活動封面');
  await wait(200);
  check('H01 sync shows success (stage 0 needs no change)', hd.getElementById('syncStatus').textContent === '同步成功');

  // walk to H06 (index 5)
  for (let i = 0; i < 5; i++) { hw.goNext(); await wait(60); }
  await wait(200);
  check('H06 roles page: counter shows 6 / 14', hd.getElementById('pageCounter').textContent === '6 / 14');
  const qrs = hd.querySelectorAll('#rolesPanel .qr-box img');
  check('H06 shows 4 QR codes', qrs.length === 4, 'got ' + qrs.length);
  check('H06 roles list shows four names', ['林小禾', '周小川', '許小晴', '陳小山'].every((n) => hd.getElementById('rolesPanel').textContent.includes(n)));

  // H07 -> stage 1 should sync
  hw.goNext(); await wait(200);
  check('H07 sync succeeds and stage label shows 1',
    hd.getElementById('syncStatus').textContent === '同步成功' && hd.getElementById('stageLabel').textContent.includes('1'));
  check('backend stage is 1 after H07', backend.api.getGameState().stage === 1);

  // going back must NOT lower stage
  hw.goPrev(); await wait(200);
  check('going back keeps backend stage at 1', backend.api.getGameState().stage === 1);

  // token invalidated -> sync failure is shown, not success
  hw.goNext(); await wait(60);
  hw.__badToken = true;
  hd.getElementById('pin').value = ''; // no-op, just ensure no leakage
  // simulate expired/invalid token by overwriting the page's token via sessionStorage path
  backend.sb.CacheService.getScriptCache(); // no-op reference
  // use a fresh page with an invalid stored token
  const bad = openPage(hostHtml, backend);
  makeVisible(bad.window);
  bad.window.sessionStorage.setItem('care-host-token', 'not-a-real-token-xxxxxxxx');
  bad.window.sessionStorage.setItem('care-host-token-exp', String(Date.now() + 3600000));
  await wait(150);
  // jump to H08 (needs stage 2)
  for (let i = 0; i < 2; i++) { bad.window.goNext(); await wait(60); }
  await wait(200);
  const bd = bad.window.document;
  check('invalid token: status shows failure, not success', bd.getElementById('syncStatus').className.includes('error') &&
    !bd.getElementById('syncStatus').textContent.includes('同步成功'), bd.getElementById('syncStatus').textContent);
  check('invalid token: retry button visible', !bd.getElementById('retryBtn').classList.contains('hidden'));

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
