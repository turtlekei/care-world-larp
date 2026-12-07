/**
 * AuthService.gs：主持人 PIN 驗證與管理憑證
 *
 * - 正式 PIN 只存在 Script Properties（鍵名 HOST_PIN），不寫入程式碼或 Git。
 * - 通過驗證後發出隨機憑證，存於 CacheService，有效期 4 小時。
 * - 所有會改變遊戲狀態的操作（advanceStage、resetGame）都必須驗證憑證。
 */

var HOST_PIN_KEY_ = 'HOST_PIN';
var HOST_TOKEN_TTL_SEC_ = 4 * 60 * 60; // 4 小時，CacheService 上限為 6 小時
var HOST_TOKEN_PREFIX_ = 'host-token:';

/** 主持人登入。成功回傳憑證，失敗回傳錯誤碼。 */
function authenticateHost(pin) {
  var expected = PropertiesService.getScriptProperties().getProperty(HOST_PIN_KEY_);
  if (!expected) {
    return {
      ok: false,
      error: 'NOT_CONFIGURED',
      message: '尚未設定主持人 PIN，請在 Script Properties 新增 HOST_PIN。'
    };
  }
  if (typeof pin !== 'string' || pin.length === 0 || pin.length > 64) {
    return { ok: false, error: 'BAD_INPUT', message: '請輸入主持人 PIN。' };
  }
  if (!timingSafeEquals_(pin, expected)) {
    // 失敗時稍作延遲，降低暴力嘗試速度
    Utilities.sleep(1000);
    return { ok: false, error: 'WRONG_PIN', message: 'PIN 不正確。' };
  }

  var token = Utilities.getUuid() + '-' + Utilities.getUuid();
  CacheService.getScriptCache().put(HOST_TOKEN_PREFIX_ + token, '1', HOST_TOKEN_TTL_SEC_);
  return { ok: true, token: token, expiresInSec: HOST_TOKEN_TTL_SEC_ };
}

/** 檢查憑證是否有效。 */
function isValidHostToken(token) {
  if (typeof token !== 'string' || token.length < 10 || token.length > 128) return false;
  return CacheService.getScriptCache().get(HOST_TOKEN_PREFIX_ + token) === '1';
}

/** 不因比對位置而洩漏長度以外資訊的字串比較。 */
function timingSafeEquals_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
