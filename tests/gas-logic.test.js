/**
 * 自動化測試：GAS 後端核心規則（無需 Google 帳號，可在本機執行）
 *
 * 執行：node --test tests/
 *
 * 做法：把 src/ 的 .gs 檔載入 Node 的 vm 沙盒，並以記憶體模擬
 * PropertiesService、LockService、CacheService、Utilities。
 * 這只能驗證邏輯，不能取代 GAS 實機測試（見 docs/TEST-CASES.md）。
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

/** 每個測試都建立一個全新的沙盒，避免狀態互相影響。 */
function loadGas() {
  // 先確認素材與資料已建置為最新版本
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-data.js')], { stdio: 'pipe' });

  const props = {};
  const cache = {};

  const sandbox = {
    console,
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k in props ? props[k] : null),
        setProperty: (k, v) => { props[k] = String(v); },
      }),
    },
    LockService: {
      getScriptLock: () => ({ waitLock() {}, releaseLock() {} }),
    },
    CacheService: {
      getScriptCache: () => ({
        put: (k, v) => { cache[k] = v; },
        get: (k) => (k in cache ? cache[k] : null),
      }),
    },
    Utilities: {
      getUuid: () => require('crypto').randomUUID(),
      sleep: () => {},
    },
  };
  vm.createContext(sandbox);

  for (const f of ['StoryData.gs', 'AssetConfig.gs', 'GameService.gs', 'AuthService.gs']) {
    const code = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
    vm.runInContext(code, sandbox, { filename: f });
  }

  // 測試用的主持人 PIN，只存在測試的記憶體中
  props.HOST_PIN = 'test-pin-1234';
  return { sandbox, props };
}

/** 從 vm 沙盒取得可序列化的結果（避免跨 realm 的物件比較問題）。 */
function plain(x) {
  return JSON.parse(JSON.stringify(x));
}

function loginHost(g) {
  const r = plain(g.sandbox.authenticateHost('test-pin-1234'));
  assert.equal(r.ok, true, '主持人應能以正確 PIN 登入');
  return r.token;
}

const ALL_EVENT_TITLE = '圖書館暫停開放';

/* ------------------------------------------------------------------
 * 內容權限（T04：不可提前取得未解鎖劇情）
 * ------------------------------------------------------------------ */

test('stage 0：玩家只能看到角色封面，看不到任何劇情', () => {
  const g = loadGas();
  const r = plain(g.sandbox.getRoleContent('A'));
  assert.equal(r.ok, true);
  assert.equal(r.stage, 0);
  assert.ok(r.content.name, '封面應包含姓名');
  assert.equal(r.content.biography, undefined);
  assert.equal(r.content.event01, undefined);
  assert.equal(r.content.ending, undefined);
  assert.equal(r.content.reflection, undefined);
  assert.ok(!JSON.stringify(r).includes(ALL_EVENT_TITLE), '未解鎖事件標題不可出現在回應中');
});

test('每個階段的解鎖內容逐步增加，且不提前出現', () => {
  const g = loadGas();
  const token = loginHost(g);
  const expectByStage = {
    1: { biography: true, event01: false, event02: false, ending: false, reflection: false },
    2: { biography: true, event01: true, event02: false, ending: false, reflection: false },
    3: { biography: true, event01: true, event02: true, ending: false, reflection: false },
    4: { biography: true, event01: true, event02: true, ending: true, reflection: false },
    5: { biography: true, event01: true, event02: true, ending: true, reflection: true },
  };
  for (const stage of [1, 2, 3, 4, 5]) {
    const adv = plain(g.sandbox.advanceStage(stage, token));
    assert.equal(adv.ok, true, `推進到 stage ${stage} 應成功`);
    const c = plain(g.sandbox.getRoleContent('B')).content;
    const exp = expectByStage[stage];
    assert.equal(!!c.biography, exp.biography, `stage ${stage} biography`);
    assert.equal(!!c.event01, exp.event01, `stage ${stage} event01`);
    assert.equal(!!c.event02, exp.event02, `stage ${stage} event02`);
    assert.equal(!!c.ending, exp.ending, `stage ${stage} ending`);
    assert.equal(!!c.reflection, exp.reflection, `stage ${stage} reflection`);
  }
});

test('每個角色只能取得自己的內容（角色 A 的回應不含角色 B 的姓名）', () => {
  const g = loadGas();
  const a = plain(g.sandbox.getRoleContent('A'));
  const b = plain(g.sandbox.getRoleContent('B'));
  assert.notEqual(a.content.name, b.content.name);
  assert.ok(!JSON.stringify(a).includes(b.content.name));
});

test('角色代號不合法時回傳 BAD_ROLE', () => {
  const g = loadGas();
  for (const bad of ['Z', '', null, 'a b', '<script>']) {
    const r = plain(g.sandbox.getRoleContent(bad));
    assert.equal(r.ok, false, `代號 ${JSON.stringify(bad)} 應被拒絕`);
    assert.equal(r.error, 'BAD_ROLE');
  }
});

test('角色代號大小寫正規化：a 與 A 視為同一角色', () => {
  const g = loadGas();
  const r = plain(g.sandbox.getRoleContent('a'));
  assert.equal(r.ok, true);
  assert.equal(r.content.roleId, 'A');
});

/* ------------------------------------------------------------------
 * 主持人權限（T13：未經授權不能修改遊戲階段）
 * ------------------------------------------------------------------ */

test('錯誤 PIN 無法登入，也不會取得憑證', () => {
  const g = loadGas();
  const r = plain(g.sandbox.authenticateHost('wrong'));
  assert.equal(r.ok, false);
  assert.equal(r.error, 'WRONG_PIN');
  assert.equal(r.token, undefined);
});

test('未設定 PIN 時回報 NOT_CONFIGURED', () => {
  const g = loadGas();
  delete g.props.HOST_PIN;
  const r = plain(g.sandbox.authenticateHost('anything'));
  assert.equal(r.error, 'NOT_CONFIGURED');
});

test('沒有憑證或憑證亂填，都無法推進階段或重置', () => {
  const g = loadGas();
  for (const tok of [undefined, null, '', 'fake-token-xxxxxxxxxxxx']) {
    assert.equal(plain(g.sandbox.advanceStage(3, tok)).error, 'UNAUTHORIZED');
    assert.equal(plain(g.sandbox.resetGame(tok)).error, 'UNAUTHORIZED');
  }
  assert.equal(plain(g.sandbox.getGameState()).stage, 0, '階段不應被改變');
});

/* ------------------------------------------------------------------
 * 階段規則（只增不減；只有重置可回到 0）
 * ------------------------------------------------------------------ */

test('推進階段只能增加；回到較小階段時不改變狀態（主持人回上一頁不會鎖回）', () => {
  const g = loadGas();
  const token = loginHost(g);
  assert.equal(plain(g.sandbox.advanceStage(3, token)).stage, 3);

  const back = plain(g.sandbox.advanceStage(1, token));
  assert.equal(back.ok, true);
  assert.equal(back.changed, false);
  assert.equal(back.stage, 3, '階段應維持在 3');
});

test('非法階段值一律拒絕', () => {
  const g = loadGas();
  const token = loginHost(g);
  for (const bad of [-1, 6, 1.5, 'x', null, undefined, NaN]) {
    const r = plain(g.sandbox.advanceStage(bad, token));
    assert.equal(r.ok, false, `階段 ${bad} 應被拒絕`);
    assert.equal(r.error, 'BAD_STAGE');
  }
});

test('重置會建立新 sessionId 並回到 stage 0', () => {
  const g = loadGas();
  const token = loginHost(g);
  const before = plain(g.sandbox.getGameState());
  g.sandbox.advanceStage(4, token);

  const reset = plain(g.sandbox.resetGame(token));
  assert.equal(reset.ok, true);
  assert.equal(reset.stage, 0);
  assert.notEqual(reset.sessionId, before.sessionId, '新場次應有不同 sessionId');

  const after = plain(g.sandbox.getGameState());
  assert.equal(after.stage, 0);
  assert.equal(after.sessionId, reset.sessionId);
});

test('重置後，玩家看到的內容回到 stage 0（不含劇情）', () => {
  const g = loadGas();
  const token = loginHost(g);
  g.sandbox.advanceStage(5, token);
  g.sandbox.resetGame(token);
  const c = plain(g.sandbox.getRoleContent('C'));
  assert.equal(c.stage, 0);
  assert.equal(c.content.reflection, undefined);
  assert.equal(c.content.prayer, undefined);
});

test('狀態遺失或損毀時自動重新初始化，不會拋出錯誤', () => {
  const g = loadGas();
  g.props.GAME_STATE = '{這不是合法的 JSON';
  const r = plain(g.sandbox.getGameState());
  assert.equal(r.ok, true);
  assert.equal(r.stage, 0);
  assert.equal(r.gameId, 'CARE01');
});

/* ------------------------------------------------------------------
 * 資料來源（與 build-data 的輸出一致）
 * ------------------------------------------------------------------ */

test('素材與角色資料：4 位角色、各 5 段閱歷、2 個事件、14 頁主持人', () => {
  const g = loadGas();
  const story = plain(g.sandbox.STORY_DATA);
  assert.equal(story.roles.length, 4);
  for (const r of story.roles) {
    assert.equal(r.biography.length, 5, `角色 ${r.roleId} 閱歷段數`);
    assert.ok(r.events['01'] && r.events['02'], `角色 ${r.roleId} 應有兩個事件`);
  }
  assert.equal(story.hostPages.length, 14);
  assert.equal(story.events.length, 2);
});

test('音訊為陣列格式，且每個來源都有 type', () => {
  const g = loadGas();
  const c = plain(g.sandbox.getRoleContent('D')).content;
  assert.ok(Array.isArray(c.audio) && c.audio.length >= 1);
  for (const a of c.audio) assert.ok(a.type, '音訊來源需有 type');
});

/* ------------------------------------------------------------------
 * 主持人簡報（data/slides.json → HOST_SLIDES）
 * ------------------------------------------------------------------ */

test('簡報：14 頁，頁碼與 hostPages 一致，且所有 {{欄位}} 都已替換', () => {
  const g = loadGas();
  const slides = plain(g.sandbox.HOST_SLIDES);
  const hostPages = plain(g.sandbox.STORY_DATA).hostPages;
  assert.equal(slides.length, 14);
  slides.forEach((s, i) => assert.equal(s.id, hostPages[i].id, `第 ${i + 1} 頁頁碼`));
  const text = JSON.stringify(slides);
  assert.ok(!text.includes('{{'), '不可殘留未替換的欄位');
  assert.ok(!text.includes('進入本頁'), '主持人備註不可投影給玩家');
});

test('簡報：H06 為角色分配頁，H01 含主題', () => {
  const g = loadGas();
  const slides = plain(g.sandbox.HOST_SLIDES);
  assert.equal(slides[5].type, 'roles');
  assert.ok(JSON.stringify(slides[0]).includes(plain(g.sandbox.STORY_DATA).theme));
});

test('簡報：事件一與事件二的標題與內容都出現在正確頁面', () => {
  const g = loadGas();
  const story = plain(g.sandbox.STORY_DATA);
  const slides = plain(g.sandbox.HOST_SLIDES);
  assert.ok(JSON.stringify(slides[7]).includes(story.events[0].title));
  assert.ok(JSON.stringify(slides[9]).includes(story.events[1].title));
});
