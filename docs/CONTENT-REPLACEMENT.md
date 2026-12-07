# 正式素材替換指南

> Written for：之後要替換正式人物、劇本、圖片與音訊的內容負責人。
> 目標：**替換內容時，不需要修改核心程式**（驗收項目 T17）。
> 素材的尺寸、格式與字數上限，請見 [MATERIAL-SPEC.md](MATERIAL-SPEC.md)。

## 1. 可以替換的內容

| 內容 | 位置 | 格式 |
|---|---|---|
| 故事、經文、反思、禱告、結局 | `data/story.json` | JSON（UTF-8） |
| 角色資料、生命閱歷、事件、問題 | `data/roles.json` | JSON（UTF-8） |
| 素材檔案路徑 | `data/assets.json` | JSON |
| 圖片 | `assets/images/` | PNG、JPG、WebP |
| 音訊 | `assets/audio/` | WAV、MP3 |
| 素材網址根目錄 | `scripts/build.config.json` 的 `mediaBaseUrl` | 字串，https 開頭，結尾需有 `/` |

## 2. 替換步驟

1. 準備新檔案，保留原始檔案備份（不要直接覆蓋原始素材，先複製到 `data/` 之外的資料夾）。
2. 修改 JSON，或直接替換圖片與音訊。檔名或路徑改變時，同步更新 `assets.json`。
3. 執行驗證：
   ```bash
   node scripts/build-data.js --strict
   ```
   失敗時會列出錯誤與檔案位置，請依提示修正。
4. 執行自動化測試：
   ```bash
   node --test tests/
   ```
5. 上傳素材到託管空間，更新 `mediaBaseUrl`，再執行第 3 步。
6. 推送到 GAS（`clasp push`），並更新部署版本。
7. 在實機測試至少一位角色的完整流程。

## 3. 必須遵守的規則

- **角色人數固定為 4、事件固定為 2、主持人頁面固定為 14 頁**。建置腳本會檢查這些數字，若要改動需同步修改 `scripts/build.config.json` 與文件。
- **每角色閱歷為 5 段**。
- **階段對應不可改**：階段 0～5 與主持人頁面的對應見 [ARCHITECTURE.md](ARCHITECTURE.md)。
- **不要把正式素材放進公開 Repo**，除非你已確認公開風險（見 README）。
- **不要修改 `src/StoryData.gs` 與 `src/AssetConfig.gs`**，這些是自動產生的檔案，修改會在下次建置時被覆蓋。

## 4. 音訊格式

`assets.json` 的音訊為陣列，每個來源都要標明 `type`：

```json
"audio": [
  { "src": "assets/audio/role-a.wav", "type": "audio/wav" },
  { "src": "assets/audio/role-a.mp3", "type": "audio/mpeg" }
]
```

瀏覽器會播放它支援的第一個來源。若只提供 WAV，播放仍正常，但 MP3 測試會被標為未測。

## 5. 替換前的檢查清單

- [ ] 原始檔案已備份
- [ ] `node scripts/build-data.js --strict` 通過
- [ ] `node --test tests/` 通過
- [ ] 素材網址可在手機瀏覽器直接開啟
- [ ] 音訊可播放、暫停、重播
- [ ] 每個角色的內容在對應階段正確解鎖
- [ ] 已確認內容不含真實個人資訊（若為真實人物故事）
