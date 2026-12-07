# CARE 01 假素材包
全部內容為虛構測試資料，不是正式劇本。

- assets/images：封面及四張 PNG 佔位圖。
- assets/audio：四份 10 秒 PCM WAV（24 kHz、16-bit、單聲道），不同頻率測試音，非人聲。
- data/story.json：主持人流程、共同事件、結局及反思。
- data/roles.json：四角色、各五段閱歷、兩事件及問題。
- data/assets.json：素材路徑對照。

路徑相對於素材包根目錄。部署時需將媒體發布到可公開讀取的 HTTPS 空間，再更新網址。JSON 為 UTF-8；GAS 可將內容轉為後端資料。未解鎖內容不得提前傳送玩家。QR Code 待部署後依角色網址生成。此包不含網站程式。
