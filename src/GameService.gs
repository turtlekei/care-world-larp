/**
 * GameService.gs：遊戲狀態、階段解鎖、內容權限、重置
 *
 * 狀態以單一 Script Property（GAME_STATE，JSON 字串）保存，
 * 寫入一律在 LockService 內進行，避免兩台電腦同時更新造成衝突。
 *
 * 內容權限原則：後端只回傳「目前 stage 已解鎖」的內容，
 * 不把未解鎖的劇情傳到玩家瀏覽器。
 */

var GAME_STATE_KEY_ = 'GAME_STATE';
var MAX_STAGE_ = 5;
var LOCK_WAIT_MS_ = 8000;

/* ------------------------------------------------------------------
 * 公開給前端呼叫（google.script.run）的函式
 * 注意：名稱不以底線結尾的函式才能被前端呼叫。
 * ------------------------------------------------------------------ */

/** 取得目前遊戲狀態（玩家與主持人皆可呼叫，不含敏感資料）。 */
function getGameState() {
  var s = readGameState_();
  return {
    ok: true,
    gameId: s.gameId,
    sessionId: s.sessionId,
    stage: s.stage,
    updatedAt: s.updatedAt
  };
}

/**
 * 推進遊戲階段。需要主持人憑證。
 * 一般推進只能增加；若目標階段小於等於目前階段，回傳目前狀態且不變更。
 */
function advanceStage(stage, token) {
  if (!isValidHostToken(token)) {
    return { ok: false, error: 'UNAUTHORIZED', message: '主持人憑證無效或已過期，請重新登入。' };
  }
  // 只接受數字型別；Number(null) 會變成 0，因此不能直接轉換
  var target = typeof stage === 'number' ? stage : NaN;
  if (!isInteger_(target) || target < 0 || target > MAX_STAGE_) {
    return { ok: false, error: 'BAD_STAGE', message: '階段必須是 0～' + MAX_STAGE_ + ' 的整數。' };
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_WAIT_MS_);
  } catch (err) {
    return { ok: false, error: 'BUSY', message: '系統忙碌中，請稍後重試。' };
  }

  try {
    var s = readGameState_();
    if (target <= s.stage) {
      return { ok: true, changed: false, stage: s.stage, sessionId: s.sessionId, updatedAt: s.updatedAt };
    }
    s.stage = target;
    s.updatedAt = nowIso_();
    writeGameState_(s);
    return { ok: true, changed: true, stage: s.stage, sessionId: s.sessionId, updatedAt: s.updatedAt };
  } finally {
    lock.releaseLock();
  }
}

/**
 * 重置遊戲：建立新 sessionId、階段回到 0。需要主持人憑證。
 * 所有玩家下一次同步時會看到新場次，回答暫存也會換到新的 key。
 */
function resetGame(token) {
  if (!isValidHostToken(token)) {
    return { ok: false, error: 'UNAUTHORIZED', message: '主持人憑證無效或已過期，請重新登入。' };
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_WAIT_MS_);
  } catch (err) {
    return { ok: false, error: 'BUSY', message: '系統忙碌中，請稍後重試。' };
  }

  try {
    var s = {
      gameId: STORY_DATA.gameId,
      sessionId: Utilities.getUuid(),
      stage: 0,
      updatedAt: nowIso_()
    };
    writeGameState_(s);
    return { ok: true, stage: s.stage, sessionId: s.sessionId, updatedAt: s.updatedAt };
  } finally {
    lock.releaseLock();
  }
}

/**
 * 取得某角色「目前已解鎖」的內容。
 * 玩家端每次只拿自己角色、且符合目前 stage 的內容。
 */
function getRoleContent(roleId) {
  var rid = normalizeRoleId_(roleId);
  if (!rid) {
    return { ok: false, error: 'BAD_ROLE', message: '找不到此角色。' };
  }
  var s = readGameState_();
  return {
    ok: true,
    gameId: s.gameId,
    sessionId: s.sessionId,
    stage: s.stage,
    updatedAt: s.updatedAt,
    content: buildUnlockedContent_(rid, s.stage)
  };
}

/* ------------------------------------------------------------------
 * 內部函式
 * ------------------------------------------------------------------ */

/** 依階段組出角色可見內容。階段對應見 docs/ARCHITECTURE.md。 */
function buildUnlockedContent_(roleId, stage) {
  var role = findRole_(roleId);
  var media = ASSET_MAP.roles[roleId];

  // Stage 0 起即可看到角色封面（基本資料與立繪），不含劇情。
  var c = {
    roleId: role.roleId,
    name: role.name,
    age: role.age,
    identity: role.identity,
    portrait: media.portrait.url,
    audio: media.audio.map(function (a) { return { src: a.url, type: a.type }; })
  };

  if (stage >= 1) {
    c.biography = role.biography;
  }
  if (stage >= 2) {
    c.event01 = role.events['01'];
  }
  if (stage >= 3) {
    c.event02 = role.events['02'];
  }
  if (stage >= 4) {
    c.ending = role.ending;
  }
  if (stage >= 5) {
    c.reflection = STORY_DATA.reflection;
    c.prayer = STORY_DATA.prayer;
    c.prayerTopics = role.prayerTopics;
  }
  return c;
}

/** 把角色代號正規化，只接受設定檔中存在的角色（Code.gs 的 doGet 也會使用）。 */
function normalizeRoleId_(raw) {
  var id = String(raw || '').trim().toUpperCase();
  for (var i = 0; i < STORY_DATA.roles.length; i++) {
    if (STORY_DATA.roles[i].roleId === id) return id;
  }
  return null;
}

function findRole_(roleId) {
  for (var i = 0; i < STORY_DATA.roles.length; i++) {
    if (STORY_DATA.roles[i].roleId === roleId) return STORY_DATA.roles[i];
  }
  throw new Error('角色資料不存在：' + roleId);
}

/** 讀取狀態；若尚未初始化，建立第一個場次。 */
function readGameState_() {
  var props = PropertiesService.getScriptProperties();
  var raw = props.getProperty(GAME_STATE_KEY_);
  if (raw) {
    try {
      var parsed = JSON.parse(raw);
      if (isValidStateShape_(parsed)) return parsed;
    } catch (err) {
      // 下方會重新初始化
    }
  }
  var fresh = {
    gameId: STORY_DATA.gameId,
    sessionId: Utilities.getUuid(),
    stage: 0,
    updatedAt: nowIso_()
  };
  writeGameState_(fresh);
  return fresh;
}

function writeGameState_(s) {
  PropertiesService.getScriptProperties().setProperty(GAME_STATE_KEY_, JSON.stringify(s));
}

function isValidStateShape_(s) {
  return s && typeof s.gameId === 'string' && typeof s.sessionId === 'string' &&
    isInteger_(s.stage) && s.stage >= 0 && s.stage <= MAX_STAGE_ && typeof s.updatedAt === 'string';
}

function isInteger_(n) {
  return typeof n === 'number' && isFinite(n) && Math.floor(n) === n;
}

function nowIso_() {
  return new Date().toISOString();
}
