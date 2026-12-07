# CARE Engine｜CARE 01

沉浸式生命故事活動引擎。第一場活動 CARE 01（主題：看見未曾看見的人），用於教會小組、社會議題探索與生命教育。

> **目前狀態：假素材版 MVP 開發中（Phase 02 完成，本機）。**
> 所有故事、人物、圖片與音訊都是虛構測試素材。尚未部署到 Google Apps Script。

## 文件

| 文件 | 內容 |
|---|---|
| [docs/PRD.md](docs/PRD.md) | 產品需求與功能範圍 |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 系統架構、資料流、權限規則 |
| [docs/WBS.md](docs/WBS.md) | 工作分解與各階段進度 |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | 部署步驟（尚未執行） |
| [docs/TEST-CASES.md](docs/TEST-CASES.md) | 測試案例與驗收紀錄 |
| [docs/MATERIAL-SPEC.md](docs/MATERIAL-SPEC.md) | 正式素材規格（圖片、語音、文字上限） |
| [docs/CONTENT-REPLACEMENT.md](docs/CONTENT-REPLACEMENT.md) | 正式素材替換指南 |

## 專案結構

```
assets/          圖片與音訊（假素材，不推送到 GAS）
data/            劇情、角色、素材路徑（唯一內容來源）
scripts/         建置腳本（data → GAS 程式檔）
src/             Google Apps Script 程式（clasp 推送的唯一目錄）
tests/           自動化測試
docs/            文件
```

## 常用指令

```bash
# 驗證資料並產生 GAS 程式檔
node scripts/build-data.js            # 一般建置（素材網址為空時會警告）
node scripts/build-data.js --strict   # 部署前使用，警告也視為失敗

# 自動化測試（不需要 Google 帳號）
npm install            # 第一次執行：安裝測試用的 jsdom（不會推送到 GAS）
npm test               # 後端邏輯測試（18 項）
npm run test:ui        # 前端互動測試（35 項，載入實際頁面）

# 推送到 Apps Script（只更新程式，不建立部署）
clasp push -f
```

## 本機開發前提

- Node.js（已在本機確認）
- clasp（部署時需要，尚未登入與設定）

## 注意事項

- 主持人 PIN 只存在 GAS 的 Script Properties，不寫入程式碼或 Git。
- 未解鎖的劇情由後端依階段判斷，不會傳到玩家瀏覽器。
- `.clasprc.json`（clasp 登入憑證）已列入 `.gitignore`，不可提交。
- 素材目前未託管，因此手機上看不到實際圖片與音訊，這是預期狀態。
