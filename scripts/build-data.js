#!/usr/bin/env node
/**
 * build-data.js
 *
 * 把 data/ 下的 JSON（唯一的內容來源）轉換為 GAS 可用的程式檔：
 *   src/StoryData.gs   劇情、角色、主持人頁面（伺服器端使用，玩家瀏覽器不會直接收到整包）
 *   src/AssetConfig.gs 素材的完整 HTTPS 網址
 *
 * 用法：
 *   node scripts/build-data.js           一般建置（缺少 mediaBaseUrl 會警告）
 *   node scripts/build-data.js --strict  部署前使用；任何警告都視為失敗
 *
 * 原則：
 *   - 只讀取 JSON，不修改原始素材與 JSON。
 *   - 驗證失敗時不寫出任何檔案，避免產生半成品。
 *   - 產出檔案標示為自動產生，請勿手動修改。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'build.config.json');
const STRICT = process.argv.includes('--strict');

const errors = [];
const warnings = [];

function readJson(relPath) {
  const full = path.join(ROOT, relPath);
  try {
    return JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    errors.push(`無法讀取或解析 ${relPath}：${err.message}`);
    return null;
  }
}

function fileExists(relPath) {
  return fs.existsSync(path.join(ROOT, relPath));
}

function expect(cond, msg) {
  if (!cond) errors.push(msg);
}

/**
 * 把字串中的 {{路徑}} 替換為 story.json 的值。
 * - 整段就是一個 {{路徑}}：回傳原始值（字串或陣列）。
 * - 路徑找不到：記錄錯誤，避免簡報出現空白或 {{}} 字樣。
 */
function resolveTokens(text, story, where) {
  if (typeof text !== 'string') return text;
  const whole = text.match(/^\{\{([^}]+)\}\}$/);
  const lookup = (p) => p.trim().split('.').reduce((o, k) => (o == null ? undefined : o[k]), story);

  if (whole) {
    const v = lookup(whole[1]);
    if (v === undefined) {
      errors.push(`簡報 ${where}：找不到資料欄位 ${whole[1]}`);
      return '';
    }
    if (Array.isArray(v)) return v.map(String);
    if (typeof v === 'string') return v;
    errors.push(`簡報 ${where}：欄位 ${whole[1]} 不是文字或陣列`);
    return '';
  }

  return text.replace(/\{\{([^}]+)\}\}/g, (_, p) => {
    const v = lookup(p);
    if (typeof v !== 'string') {
      errors.push(`簡報 ${where}：欄位 ${p} 必須是文字（不可與其他文字混用陣列）`);
      return '';
    }
    return v;
  });
}

function main() {
  const config = readJson(path.relative(ROOT, CONFIG_PATH));
  if (!config) return finish();

  const dataDir = config.dataDir;
  const story = readJson(`${dataDir}/story.json`);
  const roles = readJson(`${dataDir}/roles.json`);
  const assets = readJson(`${dataDir}/assets.json`);
  if (!story || !roles || !assets) return finish();

  // ---- 媒體網址基底 ----
  let base = (config.mediaBaseUrl || '').trim();
  if (!base) {
    warnings.push('scripts/build.config.json 的 mediaBaseUrl 為空，素材網址將無法在 GAS 中載入（開發預覽除外）。');
  } else {
    expect(/^https:\/\//.test(base), 'mediaBaseUrl 必須是 https:// 開頭。');
    if (!base.endsWith('/')) base += '/';
  }

  // ---- 劇情結構驗證 ----
  expect(Array.isArray(roles), 'roles.json 必須是陣列。');
  const roleIds = (roles || []).map((r) => r.roleId);
  for (const id of config.expectedRoleIds) {
    expect(roleIds.includes(id), `roles.json 缺少角色 ${id}。`);
  }
  expect(new Set(roleIds).size === roleIds.length, 'roles.json 有重複的 roleId。');

  for (const r of roles || []) {
    const tag = `角色 ${r.roleId}`;
    expect(Array.isArray(r.biography) && r.biography.length === config.biographyCount,
      `${tag} 的生命閱歷必須為 ${config.biographyCount} 段。`);
    for (const eid of config.expectedEventIds) {
      const ev = r.events && r.events[eid];
      expect(ev && ev.title && ev.story && Array.isArray(ev.questions) && ev.questions.length > 0,
        `${tag} 缺少事件 ${eid} 的標題、內容或思考問題。`);
    }
    expect(typeof r.ending === 'string' && r.ending.length > 0, `${tag} 缺少結局。`);
    expect(Array.isArray(r.prayerTopics) && r.prayerTopics.length > 0, `${tag} 缺少禱告主題。`);
    expect(r.name && r.age && r.identity, `${tag} 缺少姓名、年齡或身分。`);
  }

  expect(Array.isArray(story.events) && story.events.length === config.expectedEventIds.length,
    'story.json 的共同事件數量不正確。');
  expect(Array.isArray(story.hostPages) && story.hostPages.length === config.expectedHostPages,
    `story.json 的主持人頁面必須為 ${config.expectedHostPages} 頁。`);
  let lastStage = 0;
  for (const p of story.hostPages || []) {
    expect(Number.isInteger(p.stage) && p.stage >= 0 && p.stage <= 5, `${p.id} 的 stage 必須是 0～5。`);
    expect(p.stage >= lastStage, `${p.id} 的 stage 不可小於前一頁（主持人頁面需依序排列）。`);
    lastStage = p.stage;
  }
  expect((story.hostPages || [])[0] && story.hostPages[0].stage === 0, '第一頁 stage 必須為 0。');

  // ---- 主持人簡報（slides.json）----
  const slidesDoc = readJson(`${dataDir}/slides.json`);
  const hostSlides = [];
  if (!slidesDoc || !Array.isArray(slidesDoc.slides)) {
    errors.push('slides.json 必須包含 slides 陣列。');
  } else {
    expect(slidesDoc.slides.length === config.expectedHostPages,
      `slides.json 必須為 ${config.expectedHostPages} 頁，目前為 ${slidesDoc.slides.length} 頁。`);
    slidesDoc.slides.forEach((slide, i) => {
      const hp = (story.hostPages || [])[i];
      expect(hp && hp.id === slide.id, `slides.json 第 ${i + 1} 頁（${slide.id}）與 story.json 的頁面順序不一致。`);
      const sections = (slide.sections || []).map((sec) => {
        const paragraphs = [];
        for (const raw of sec.body || []) {
          const resolved = resolveTokens(raw, story, `${slide.id} ${raw}`);
          if (Array.isArray(resolved)) paragraphs.push(...resolved);
          else paragraphs.push(resolved);
        }
        return {
          heading: resolveTokens(sec.heading || '', story, `${slide.id} 標題`),
          paragraphs,
        };
      });
      hostSlides.push({ id: slide.id, title: slide.title, type: slide.type || 'text', sections });
    });
  }

  // ---- 素材驗證 ----
  const resolveAsset = (rel) => ({
    local: rel,
    url: base ? base + rel : '',
  });

  if (!assets.cover) errors.push('assets.json 缺少 cover。');
  else if (!fileExists(assets.cover)) errors.push(`找不到封面檔案：${assets.cover}`);

  const assetRoles = {};
  for (const id of config.expectedRoleIds) {
    const a = assets.roles && assets.roles[id];
    if (!a) {
      errors.push(`assets.json 缺少角色 ${id} 的素材設定。`);
      continue;
    }
    if (!a.portrait || !fileExists(a.portrait)) errors.push(`角色 ${id} 的立繪檔案不存在：${a.portrait}`);
    if (!Array.isArray(a.audio) || a.audio.length === 0) {
      errors.push(`角色 ${id} 的音訊必須為陣列，且至少一個來源。`);
    } else {
      for (const src of a.audio) {
        if (!src.src || !src.type) errors.push(`角色 ${id} 的音訊來源缺少 src 或 type。`);
        else if (!fileExists(src.src)) errors.push(`角色 ${id} 的音訊檔案不存在：${src.src}`);
      }
    }
    assetRoles[id] = {
      portrait: resolveAsset(a.portrait),
      audio: (a.audio || []).map((s) => ({ ...resolveAsset(s.src), type: s.type })),
    };

    // roles.json 內的 portraitUrl / audioUrl 若存在，需與 assets.json 一致
    const role = (roles || []).find((r) => r.roleId === id);
    if (role && role.portraitUrl && role.portraitUrl !== a.portrait) {
      warnings.push(`角色 ${id} 的 roles.json portraitUrl 與 assets.json 不一致，建置以 assets.json 為準。`);
    }
  }

  if (errors.length) return finish();

  // ---- 產出 ----
  const header = (desc) =>
    `// ============================================================\n` +
    `// 自動產生：${desc}\n` +
    `// 來源：data/*.json　產生工具：scripts/build-data.js\n` +
    `// 請勿手動修改，請修改 data/ 後重新執行建置。\n` +
    `// ============================================================\n`;

  const storyData = {
    gameId: story.gameId,
    title: story.title,
    theme: story.theme,
    intro: story.intro,
    warmup: story.warmup,
    scripture: story.scripture,
    synopsis: story.synopsis,
    events: story.events,
    ending: story.ending,
    reflection: story.reflection,
    prayer: story.prayer,
    hostPages: story.hostPages,
    roles: (roles || []).map((r) => ({
      roleId: r.roleId,
      name: r.name,
      age: r.age,
      identity: r.identity,
      biography: r.biography,
      events: r.events,
      ending: r.ending,
      prayerTopics: r.prayerTopics,
    })),
  };

  const storyGs =
    header('劇情與角色資料（伺服器端）') +
    `var STORY_DATA = ${JSON.stringify(storyData, null, 2)};\n` +
    `var HOST_SLIDES = ${JSON.stringify(hostSlides, null, 2)};\n`;

  const assetGs =
    header('素材網址設定') +
    `var MEDIA_BASE_URL = ${JSON.stringify(base)};\n` +
    `var ASSET_MAP = ${JSON.stringify({ cover: resolveAsset(assets.cover), roles: assetRoles }, null, 2)};\n`;

  if (STRICT && warnings.length) return finish();

  const outDir = path.join(ROOT, config.outputDir);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'StoryData.gs'), storyGs, 'utf8');
  fs.writeFileSync(path.join(outDir, 'AssetConfig.gs'), assetGs, 'utf8');

  console.log(`建置完成：${config.outputDir}/StoryData.gs、${config.outputDir}/AssetConfig.gs`);
  finish(true);
}

function finish(ok) {
  for (const w of warnings) console.warn(`[警告] ${w}`);
  if (errors.length) {
    console.error('建置失敗，未寫出任何檔案：');
    for (const e of errors) console.error(`  [錯誤] ${e}`);
    process.exitCode = 1;
    return;
  }
  if (STRICT && warnings.length) {
    console.error('--strict 模式下有警告，視為失敗。');
    process.exitCode = 1;
    return;
  }
  if (!ok) process.exitCode = 1;
}

main();
