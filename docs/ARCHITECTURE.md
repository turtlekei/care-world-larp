# CARE Engine｜系統架構

> Written for：要理解資料流與檔案用途的開發者或協作者。

## 1. 技術選擇

| 層級 | 技術 | 理由 |
|---|---|---|
| 網頁 | HTML、CSS、Vanilla JavaScript | 不需要建置工具，GAS HtmlService 直接提供 |
| 後端 | Google Apps Script（Web App） | 免費、無需自架伺服器、與 Google 帳號整合 |
| 同步 | 輪詢（約 5 秒）＋ google.script.run | 簡單可靠，不需要 WebSocket |
| 本機暫存 | localStorage（有偵測與降級提示） | 玩家不需登入即可保留回答 |
| 部署工具 | clasp | 從本機推送 `src/` 到 GAS |
| 素材 | 獨立 HTTPS 託管（待決定） | GAS 不適合提供大型圖片與音訊 |

## 2. 資料流

```
data/*.json（唯一來源）
   │  node scripts/build-data.js（驗證＋產生）
   ▼
src/StoryData.gs ─┐
src/AssetConfig.gs┴─► GAS 後端（伺服器端，玩家看不到整包）
                       │
          Script Properties：GAME_STATE（gameId, sessionId, stage, updatedAt）
          Script Properties：HOST_PIN（手動設定，不進 Git）
          CacheService：主持人憑證（4 小時）
                       │
   ┌───────────────────┴───────────────────┐
   ▼                                       ▼
Host.html（電腦、投影）              Player.html（手機，依 ?role= 載入）
   │ advanceStage / resetGame              │ getGameState（每 5 秒）
   │ 需要憑證                               │ getRoleContent（僅階段變化時）
```

## 3. 檔案用途

| 路徑 | 用途 | 是否會推送到 GAS |
|---|---|---|
| `data/` | 劇情、角色、素材路徑的唯一來源 | 否（經建置後以 .gs 形式推送） |
| `assets/` | 圖片與音訊 | 否（由 HTTPS 託管） |
| `scripts/build-data.js` | 驗證 JSON 並產生 .gs 檔 | 否 |
| `scripts/build.config.json` | 建置設定（素材網址等） | 否 |
| `src/Code.gs` | 路由（`?page=host`、`?role=`） | 是 |
| `src/GameService.gs` | 階段、內容權限、重置 | 是 |
| `src/AuthService.gs` | 主持人 PIN 與憑證 | 是 |
| `src/StoryData.gs`、`src/AssetConfig.gs` | 自動產生，請勿手改 | 是 |
| `src/Theme.html` | 色彩與字型變數 | 是 |
| `src/Styles.html` | 共用版面與元件 | 是 |
| `src/Host.html`、`src/HostScript.html` | 主持人頁面與邏輯 | 是 |
| `src/Player.html`、`src/PlayerScript.html` | 玩家頁面與同步邏輯 | 是 |
| `src/appsscript.json` | GAS 專案設定與 Web App 權限 | 是 |
| `tests/` | 自動化測試 | 否 |
| `docs/` | 文件 | 否 |

## 4. 遊戲階段與內容權限

後端 `buildUnlockedContent_()` 依階段決定回傳內容，這是防止劇情提前外洩的唯一關卡。前端不做權限判斷，只負責顯示。

| 階段 | 回傳給角色的內容 |
|---|---|
| 0 | 姓名、年齡、身分、立繪、音訊來源 |
| 1 | ＋ 生命閱歷（5 段） |
| 2 | ＋ 事件一 |
| 3 | ＋ 事件二 |
| 4 | ＋ 結局 |
| 5 | ＋ 反思問題、禱告內容、禱告主題 |

## 5. 狀態規則

- 階段只能前進；主持人回上一頁不會把玩家鎖回（伺服器會忽略較小的階段，回傳 `changed: false`）。
- 只有 `resetGame` 能回到階段 0，並建立新的 `sessionId`。
- 所有寫入都使用 `LockService.getScriptLock()`，避免多台裝置同時更新。
- 狀態以單一 JSON 屬性 `GAME_STATE` 保存，寫入時一次整體替換，避免半寫入。
- 若狀態損毀，會自動重新初始化為新場次（階段 0）。

## 6. 玩家同步

- 每約 5 秒呼叫一次 `getGameState`；上一輪完成才排下一輪，不會堆疊請求。
- 只有階段或場次改變時，才呼叫 `getRoleContent` 取得內容。
- 失敗時以指數退避重試（最長 30 秒），並保留已載入的內容。
- 手機切回前景時（`visibilitychange`）立即同步。

## 7. 本機暫存 key

回答的 localStorage key 格式為：

```
care:{gameId}:{sessionId}:{roleId}:{欄位}
```

重置後 `sessionId` 改變，舊場次的回答不會被新場次覆蓋。

## 8. 安全性

- PIN 只存在 Script Properties，不寫入程式碼或 Git。
- 憑證是隨機 UUID，存於 CacheService，4 小時到期。
- PIN 比對使用不因位置洩漏時間的比較方式；錯誤時延遲 1 秒。
- 角色代號只接受設定檔中存在的值；其他輸入一律拒絕。
- 主持人頁面的資料（`PAGE_DATA`）只含簡報流程，不含玩家內容。

## 9. 已知技術限制

見 [DEPLOYMENT.md](DEPLOYMENT.md) 與 [TEST-CASES.md](TEST-CASES.md) 的「待實機驗證」項目。
