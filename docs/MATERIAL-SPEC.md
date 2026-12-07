# CARE 01 素材規格

> Written for：負責製作或提供正式素材的人（美術、錄音、文字撰寫）。
> 替換流程請見 [CONTENT-REPLACEMENT.md](CONTENT-REPLACEMENT.md)。
> 文字單位一律為**中文字**（標點也算）。以下為建議上限，超過時會影響投影或手機閱讀。

---

## 1. 圖片

### 1.1 活動封面

| 項目 | 規格 |
|---|---|
| 檔案位置 | `assets/images/cover.png`（可改用 `.jpg`，改名後需同步修改 `data/assets.json`） |
| 尺寸 | 1920 × 1080 像素（16:9） |
| 格式 | JPG 或 PNG |
| 大小 | 1 MB 以內 |
| 色彩 | sRGB |
| 內容 | **不放文字**，標題由系統排版。投影可能裁切邊緣，重要元素放在畫面中間。 |

### 1.2 角色立繪（共 4 張）

| 項目 | 規格 |
|---|---|
| 檔案位置 | `assets/images/role-a.png`、`role-b.png`、`role-c.png`、`role-d.png` |
| 尺寸 | 1200 × 1600 像素（3:4 直式） |
| 格式 | JPG 或 WebP（建議）；PNG 也可以，但檔案較大 |
| 大小 | 每張 400 KB 以內 |
| 色彩 | sRGB |
| 構圖 | 四張的構圖與比例一致，臉部位於畫面中間偏上 |
| 內容 | **不放文字**。主持人畫面會裁切上下約 40%，請確認臉部與上半身在中間區域。 |

---

## 2. 語音

| 項目 | 規格 |
|---|---|
| 檔案位置 | `assets/audio/role-a.mp3`、`role-b.mp3`、`role-c.mp3`、`role-d.mp3` |
| 主要格式 | **MP3**（約 1 MB／分鐘） |
| 備用格式 | WAV（同名放置，約 5 MB／分鐘，不建議單獨使用） |
| MP3 設定 | 44.1 kHz、單聲道、128 kbps（CBR） |
| 單段長度 | 1～3 分鐘，最長 5 分鐘 |
| 音量 | 四段音量統一；峰值不超過 −1 dBFS |
| 前後空白 | 去除開頭與結尾的空白 |
| 內容 | 人物語音自白，不需要背景音樂 |

### 語音格式的設定方式

同一位角色可以同時提供 MP3 與 WAV。在 `data/assets.json` 中把 MP3 放在前面，瀏覽器會播放它支援的第一個格式：

```json
"audio": [
  { "src": "assets/audio/role-a.mp3", "type": "audio/mpeg" },
  { "src": "assets/audio/role-a.wav", "type": "audio/wav" }
]
```

只提供 MP3 時，陣列中只保留 MP3 即可。

---

## 3. 文字欄位

### 3.1 全域內容（`data/story.json`）

| 欄位 | 用途位置 | 上限 | 說明 |
|---|---|---|---|
| `title` | H01 | 20 字 | 活動名稱 |
| `theme` | H01 | 15 字 | 活動主題 |
| `intro` | H05 | 80 字 | 活動前言與共同情境 |
| `warmup` | H03 | 2 題，每題 30 字 | 暖身省思問題 |
| `scripture.reference` | H04 | 12 字 | 經文出處，例如「箴言 29:7」 |
| `scripture.text` | H04 | 80 字 | 經文內容 |
| `scripture.prompt` | H04 | 40 字 | 社會關懷與信仰反思的引導問題 |
| `synopsis` | H05 | 120 字 | 劇情提要與故事背景 |
| `events[0].title` | H08 | 12 字 | 共同事件一標題 |
| `events[0].story` | H08、P03 所見 | 150 字 | 共同事件一內容 |
| `events[1].title` | H10 | 12 字 | 共同事件二標題 |
| `events[1].story` | H10、P05 所見 | 150 字 | 共同事件二內容 |
| `ending.title` | H12 | 12 字 | 結局標題 |
| `ending.text` | H12 | 150 字 | 結局內容 |
| `reflection` | H13、P08 | 5 題，每題 30 字 | 冰山反思問題，順序固定為：行為與選擇、內在感受、信念與期待、深層需求、新發現 |
| `prayer` | H14 | 2～3 條，每條 40 字 | 禱告方向 |

### 3.2 每個角色（`data/roles.json`，共 4 位）

| 欄位 | 用途位置 | 上限 | 說明 |
|---|---|---|---|
| `name` | P01、H06 | 6 字 | 姓名 |
| `age` | P01 | 18～99 的整數 | 年齡 |
| `identity` | P01、H06 | 12 字 | 身分，例如「社區居民」 |
| `biography` | P02 | 5 段，每段 150 字 | 生命閱歷，必須正好 5 段 |
| `events["01"].title` | P03、P04 | 12 字 | 事件一標題 |
| `events["01"].story` | P03 | 150 字 | 該角色在事件一中的處境 |
| `events["01"].questions` | P03、P04 | 2 題，每題 40 字 | 思考問題 |
| `events["02"].title` | P05、P06 | 12 字 | 事件二標題 |
| `events["02"].story` | P05 | 150 字 | 該角色在事件二中的處境 |
| `events["02"].questions` | P05、P06 | 3 題，每題 40 字 | 思考問題，最後一題須問代價 |
| `ending` | P07 | 150 字 | 該角色視角的結局 |
| `prayerTopics` | P09 | 1～3 條，每條 40 字 | 禱告主題 |

### 3.3 主持人簡報（`data/slides.json`）

| 欄位 | 上限 | 說明 |
|---|---|---|
| 段落標題 | 15 字 | 每段的小標 |
| 條列項目 | 每項 30 字，每段最多 4 項 | 投影閱讀 |
| H02「活動目的」「活動精神」 | 每項 60 字 | 目前為【佔位】文字，正式版需替換 |
| 每頁總字數 | 約 200 字 | 超過會影響投影閱讀 |

注意：`slides.json` 中以 `{{欄位}}` 引用的內容（例如 `{{synopsis}}`），字數上限依 3.1 節的欄位規定。

---

## 4. 檔案與命名總表

| 類型 | 路徑 | 數量 | 格式 |
|---|---|---|---|
| 封面 | `assets/images/cover.png` | 1 | PNG 或 JPG |
| 立繪 | `assets/images/role-{a,b,c,d}.png` | 4 | JPG、WebP 或 PNG |
| 語音 | `assets/audio/role-{a,b,c,d}.mp3`（可加 `.wav`） | 4～8 | MP3 為主 |
| 全域文字 | `data/story.json` | 1 | UTF-8 JSON |
| 角色文字 | `data/roles.json` | 1 | UTF-8 JSON |
| 簡報文字 | `data/slides.json` | 1 | UTF-8 JSON |
| 素材路徑 | `data/assets.json` | 1 | UTF-8 JSON |

- 檔名全部使用英文小寫與連字號，不要使用空白或中文檔名。
- JSON 檔案必須是 UTF-8 編碼。

---

## 5. 交付前檢查清單

- [ ] 圖片尺寸、格式、大小符合第 1 節
- [ ] 語音格式、長度、音量符合第 2 節
- [ ] 所有文字欄位不超過第 3 節的上限
- [ ] 每個角色的生命閱歷正好 5 段
- [ ] 反思問題正好 5 題，順序正確
- [ ] 已移除所有【佔位】字樣，或確認保留
- [ ] 檔名與 `data/assets.json` 的路徑一致
- [ ] 執行 `node scripts/build-data.js --strict` 通過
