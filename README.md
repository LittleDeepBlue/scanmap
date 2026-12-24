# 小深藍的掃描地圖

石獅子、狛犬和其他

純靜態網站，放在 GitHub Pages，不用資料庫。

## 第一次上線

1. 在 GitHub 建立一個新的 repository，選 **Public**，預設分支用 `main`。
2. 到 **Settings → Pages**，把 **Source** 改成 **GitHub Actions**。這一步要先做，再上傳檔案。
3. 回到 repository 首頁，選 **Add file → Upload files**，把這個資料夾**裡面**的所有檔案和資料夾拖進去，按 **Commit changes**。
4. 確認 `.github/workflows/site.yml` 有上傳成功。Mac 會隱藏 `.github` 資料夾，在 Finder 按 `Command + Shift + .` 就看得到。
5. 到 **Actions** 看執行結果，出現綠色勾勾後，網址會顯示在 **Settings → Pages**。

## 新增或修改掃描

所有資料都來自 [Sketchfab](https://sketchfab.com/littledeepblue/models)，不用改 GitHub 上的檔案。

**模型名稱**：`20261108_大溪神社_石獅子`

- 八位數日期放前面或後面都可以。沒寫就用上傳日期。列表依日期排序，最新的在上。
- 有「獅」或「狛」就歸到「石獅子&狛犬」，其他歸到「其他」。
- 底線會變成空格，` / ` 後面的文字和結尾的英文不會顯示。

**說明欄**：第一行放位置，空一行之後是補充說明。

```
位置：24.8840, 121.2860

這裡開始是補充說明。
```

- 位置可以填 GPS、地址，或電腦版 Google 地圖的完整網址。手機分享的短網址不行。
- 填地址時，名稱下方顯示你填的地址；填 GPS 時，會自動換成地名。
- **沒有「位置」的模型不會出現在網站上。**
- 地址前面有郵遞區號、中間有「里」都可以。查不到門牌時，會先用模型名稱裡的廟名或地點找，再改用路名或鄉鎮市區的位置，並標示「概略位置，待確認」。想要最準請填 GPS。

## 更新網站

- 每天台灣時間凌晨 3 點多會自動更新。
- 想馬上更新：**Actions → 更新網站 → Run workflow**。
- 點進任何一次執行紀錄，下方會列出顯示了幾件、哪些缺少位置、哪些地址找不到。
- Sketchfab 連不上時，網站會保留上次的資料。
- 連續 60 天沒有任何更動，GitHub 會停掉每天的自動更新，到 Actions 頁面重新啟用就好。

## 搜尋引擎（SEO）

每次更新網站時會自動產生，不用手動維護：

- `sitemap.xml`：https://littledeepblue.github.io/scanmap/sitemap.xml
- 每件掃描一個單頁 `scans/<Sketchfab 編號>/`，有自己的標題、說明和分享縮圖
- 首頁裡給搜尋引擎讀的掃描清單

這些檔案只會放到網站上，不會出現在 GitHub 的檔案列表。

網站名稱與介紹文字在 `index.html` 最上面，單頁的格式在 `scripts/seo.js`。

## 檔案說明

| 檔案 | 用途 |
|---|---|
| `index.html` | 網頁畫面，顏色在最上面幾行 |
| `scripts/update.js` | 從 Sketchfab 同步資料的程式 |
| `scripts/seo.js` | 產生 sitemap 和每件掃描單頁的程式 |
| `page.css` | 每件掃描單頁的樣式 |
| `favicon.svg`、`favicon.png`、`apple-touch-icon.png` | LOGO 與頁籤圖示 |
| `og.png` | 分享到社群時的預覽圖 |
| `.github/workflows/site.yml` | 自動更新與部署的設定 |
| `data/models.json`、`data/places.json` | 自動產生，不用改 |
| `data/land.json`、`data/admin.json`、`fonts/` | 地圖資料與字型 |

## 圖資與字型

- 街道圖：OpenFreeMap、OpenMapTiles、OpenStreetMap。地圖右下角的出處必須保留。
- 地址轉換：OpenStreetMap Nominatim
- 海岸線與行政區：Natural Earth
- 字型：芫荽 Iansui，SIL Open Font License 1.1（見 `fonts/OFL.txt`）
