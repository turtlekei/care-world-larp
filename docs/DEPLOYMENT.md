# CARE 01｜部署說明

> Written for：要自行部署或維護此活動的人（包含未來的協作者）。
> 目前狀態：**尚未部署**。以下步驟在你確認之後才會執行。

## 0. 部署前必須決定

1. GAS 專案是否建立在你的 Google 帳號下（建議：是）。
2. 素材託管方式：GitHub Pages（公開 Repo 中的獨立資料夾或獨立 Repo），或 Cloudflare R2。
3. Web App 的存取範圍：建議「任何人」，玩家才不需要登入 Google。

## 1. 本機準備

```bash
node --version      # 需要 Node.js
npm install -g @google/clasp
clasp login         # 由你本人登入 Google 帳號
```

在 Google Apps Script 設定頁開啟「Google Apps Script API」。

## 2. 建立 GAS 專案（已完成）

已執行 `clasp create --type webapp --title "CARE 01" --rootDir src`，產生本機的 `.clasp.json`。

- `.clasp.json` 含有你的 Apps Script 專案 ID，已加入 `.gitignore`，**不會進入 Git**。
- 注意：`clasp create` 會覆寫 `src/appsscript.json`，我們已還原為 Web App 版本。之後若再執行 `clasp create` 要先備份。
- 專案目前只有程式碼，**尚未建立任何部署**。

## 3. 建置資料

```bash
node scripts/build-data.js --strict
```

`--strict` 會把任何警告（例如素材網址為空）視為失敗。部署前必須通過。

## 4. 設定 Script Properties

在 GAS 編輯器：**專案設定 → 指令碼屬性** 新增：

| 鍵 | 值 | 說明 |
|---|---|---|
| `HOST_PIN` | 你設定的 PIN | 主持人登入用。**不要寫入程式碼或 Git。** |

## 5. 推送與部署

```bash
clasp push                  # 推送 src/ 到 GAS
clasp deploy --description "CARE 01 v0.x"
```

部署後，在 GAS 網頁版取得 Web App 網址（格式為 `https://script.google.com/macros/s/.../exec`）。

## 6. 網址格式

| 用途 | 網址 |
|---|---|
| 主持人 | `<WebApp URL>?page=host` |
| 角色 A～D | `<WebApp URL>?role=A`（B、C、D 同理） |

四個角色的 QR Code 應依上述網址產生，**不可使用假網址**。

## 7. 素材託管（待決定）

素材上傳後，把 `scripts/build.config.json` 的 `mediaBaseUrl` 設為根網址（結尾需有 `/`），再執行 `node scripts/build-data.js --strict`，然後重新推送。

## 8. 更新流程

1. 修改 `data/` 或素材。
2. `node scripts/build-data.js --strict`
3. `node --test tests/`
4. `clasp push`
5. 在 GAS 建立新版本並更新部署。

## 9. 已知待實機驗證項目

- GAS HtmlService 內的 localStorage 在 iOS Safari 與 Android Chrome 的行為。
- 8 台手機同時輪詢時的 GAS 配額與延遲。
- 第一次呼叫的冷啟動時間（影響 T05 的 10 秒目標）。
- Google Fonts 在 GAS iframe 中是否載入（失敗時會使用系統字型）。
