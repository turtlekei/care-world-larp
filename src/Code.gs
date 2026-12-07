/**
 * Code.gs：Web App 入口與路由
 *
 * 網址結構：
 *   /exec?page=host     主持人頁面（需 PIN 登入）
 *   /exec?role=A~D      角色玩家頁面（同一套 Player.html）
 *
 * 注意：doGet 只決定要顯示哪個頁面，內容的權限一律在 GameService.gs 判斷。
 */

/** 依網址參數提供頁面。 */
function doGet(e) {
  var params = (e && e.parameter) || {};

  if (params.page === 'host') {
    return renderTemplate_('Host', {
      storyTitle: STORY_DATA.title,
      hostPages: STORY_DATA.hostPages,
      slides: HOST_SLIDES,
      // QR Code 必須指向實際部署的網址，由 GAS 提供，不寫死假網址
      webAppUrl: ScriptApp.getService().getUrl(),
      roles: STORY_DATA.roles.map(function (r) {
        return {
          roleId: r.roleId,
          name: r.name,
          identity: r.identity,
          portrait: ASSET_MAP.roles[r.roleId].portrait.url
        };
      })
    });
  }

  if (params.role) {
    var roleId = normalizeRoleId_(params.role);
    if (!roleId) {
      return renderMessage_('找不到此角色', '請確認 QR Code 或網址是否正確（角色代號為 A、B、C、D）。');
    }
    return renderTemplate_('Player', { roleId: roleId });
  }

  return renderMessage_('網址錯誤', '請使用主持人頁面或角色專屬 QR Code 進入。');
}

/** 供 HTML 模板 include 其他片段，例如 <?!= include('Styles') ?> */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/** 產生帶有 viewport 的模板頁面。模板資料以 JSON 形式注入。 */
function renderTemplate_(name, data) {
  var t = HtmlService.createTemplateFromFile(name);
  t.pageData = data;
  return t
    .evaluate()
    .setTitle(STORY_DATA.title)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** 顯示簡單錯誤頁（不含任何劇情內容）。 */
function renderMessage_(title, message) {
  return HtmlService.createHtmlOutput(
    '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<style>body{font-family:sans-serif;padding:24px;color:#444842;background:#F0ECE2}</style>' +
    '</head><body><h2>' + escapeHtml_(title) + '</h2><p>' + escapeHtml_(message) + '</p></body></html>'
  ).addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function escapeHtml_(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
