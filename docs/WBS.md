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

## Phase 03｜完整前端 ⬜

| 項目 | 狀態 |
|---|---|
| 主持人 14 頁簡報完整內容 | ⬜ |
| 角色手機頁 P01～P09 | ⬜ |
| 音訊播放器（WAV/MP3、播放、暫停、重播、失敗提示） | ⬜ |
| 玩家選擇與反思欄位（本機暫存） | ⬜ |
| RWD 直式與橫式檢查 | ⬜ |
| QR Code 顯示（H06） | ⬜ |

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
| 開啟 Apps Script API | ⬜ | 你 |
| clasp 登入與 `.clasp.json` | ⬜ | 你（登入）、我（設定） |
| 建立 GAS 專案 | ⬜ | 需你確認 |
| 素材託管（GitHub Pages 或 R2） | ⬜ | 需你確認 |
| Web App 部署與權限設定 | ⬜ | 需你確認 |
| 四個 QR Code | ⬜ | 部署後 |
| 跨裝置同步測試 | ⬜ | 你（手機） |

## Phase 06｜假素材版驗收 ⬜

見 [TEST-CASES.md](TEST-CASES.md)。

## Phase 07｜正式素材替換 ⬜

暫不執行，等待正式素材。見 [CONTENT-REPLACEMENT.md](CONTENT-REPLACEMENT.md)。
