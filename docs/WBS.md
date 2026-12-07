# CARE 01 工作分解結構（WBS）

> 最後更新：Phase 02 完成（本機）。狀態說明：✅ 完成並驗證 ｜ 🟡 完成但待實機驗證 ｜ ⬜ 未開始

## Phase 01｜環境與素材檢查 ✅

| 項目 | 狀態 |
|---|---|
| 讀取素材與 JSON，確認結構 | ✅ |
| 本機工具檢查（git、node、npm、clasp） | ✅ |
| 技術方案與差異說明 | ✅ |

## Phase 02｜架構建立（本機） ✅

| 項目 | 狀態 | 驗證方式 |
|---|---|---|
| assets.json 音訊改為陣列（WAV＋MP3 格式） | ✅ | 建置腳本驗證 |
| 建置腳本 `scripts/build-data.js`（驗證＋產生 .gs） | ✅ | 執行成功；缺漏時不寫出檔案 |
| GAS 路由 `Code.gs` | ✅ | 語法檢查；待實機驗證 |
| 遊戲狀態與權限 `GameService.gs` | ✅ | 自動化測試 15 項 |
| 主持人認證 `AuthService.gs` | ✅ | 自動化測試（錯誤 PIN、未設定 PIN） |
| 前端模板與共用樣式（Theme、Styles、Host、Player） | ✅ | 語法檢查；待實機驗證 |
| 前端同步腳本（HostScript、PlayerScript） | ✅ | 語法檢查；待實機驗證 |
| `.claspignore` 只推送 `src/` | ✅ | 檔案檢視 |
| 文件（PRD、ARCHITECTURE、WBS、DEPLOYMENT、TEST-CASES、CONTENT-REPLACEMENT） | ✅ | 文件檢視 |
| 本機 Git commit（未推送） | ✅ | — |

## Phase 03｜完整前端 🟡（本機完成，待實機與 RWD 驗證）

| 項目 | 狀態 | 驗證方式 |
|---|---|---|
| 主持人 14 頁簡報內容（`data/slides.json`，文字由 story.json 替換） | 🟡 | 建置檢查＋前端互動測試 |
| 角色手機頁 P01～P09 | 🟡 | 前端互動測試（階段 0、2、5） |
| 音訊播放器（preload=none、重播、載入失敗提示） | 🟡 | 結構測試；實機播放待驗證 |
| 玩家選擇與反思欄位（本機暫存） | 🟡 | 前端互動測試（key 格式、重新整理恢復） |
| RWD 直式與橫式檢查 | ⬜ | 需手機實測 |
| QR Code 顯示（H06，瀏覽器端產生） | 🟡 | 前端測試產生 4 個 QR；需部署後掃描驗證 |
| 已推送到 GAS 專案（未部署） | ✅ | `clasp push` 成功，13 個檔案 |

**注意**：簡報中的 H02「活動精神」與結語為標示【佔位】的文字，正式版需替換。

## Phase 04｜完整後端 🟡

| 項目 | 狀態 |
|---|---|
| 階段規則、只增不減、重置 | 🟡（自動化測試通過，待實機） |
| 內容權限（未解鎖不外流） | 🟡（自動化測試通過，待實機） |
| PIN 驗證與憑證 | 🟡（自動化測試通過，待實機） |
| LockService 併發保護 | 🟡（程式完成，需實機併發測試） |
| 錯誤處理與斷線恢復 | 🟡（程式完成，需實機驗證） |

## Phase 05｜部署與整合 ⬜

| 項目 | 狀態 | 需要誰操作 |
|---|---|---|
| 開啟 Apps Script API | ✅ | 你 |
| clasp 登入與 `.clasp.json` | ✅ | 你（登入）、我（設定） |
| 建立 GAS 專案（CARE 01） | ✅ | 你確認 |
| 素材託管（GitHub Pages，gh-pages 分支） | ✅ | 你確認；HTTPS 素材網址已驗證 |
| Web App 部署與權限設定（版本 @1，存取：任何人） | 🟡 | 已部署；HTTP 驗證四個角色頁與主持人頁通過，主持人登入與同步待實機測試 |
| 四個 QR Code | ⬜ | 部署後 |
| 跨裝置同步測試 | ⬜ | 你（手機） |

## Phase 06｜假素材版驗收 ⬜

見 [TEST-CASES.md](TEST-CASES.md)。

## Phase 07｜正式素材替換 ⬜

暫不執行，等待正式素材。見 [CONTENT-REPLACEMENT.md](CONTENT-REPLACEMENT.md)。
