# 石獅子、狛犬和其他

純靜態網站，放在 GitHub Pages，不用資料庫。

## 第一次上線

1. 在 GitHub 建立一個新的 repository，選 **Public**，預設分支用 `main`。
2. 到 **Settings → Pages**，把 **Source** 改成 **GitHub Actions**。這一步要先做，再上傳檔案。
3. 回到 repository 首頁，選 **Add file → Upload files**，把這個資料夾**裡面**的所有檔案和資料夾拖進去，按 **Commit changes**。
4. 確認 `.github/workflows/site.yml` 有上傳成功。Mac 會隱藏 `.github` 資料夾，在 Finder 按 `Command + Shift + .` 就看得到。
5. 到 **Actions** 看執行結果，出現綠色勾勾後，網址會顯示在 **Settings → Pages**。

## 新增或修改掃描

只要改 `data/statues.md`。在 GitHub 上打開檔案，按鉛筆圖示編輯，存檔後網站會自動更新，通常要等幾分鐘。

```
## 鹿港某廟石獅子
- 日期：20261224
- 位置：彰化縣鹿港鎮中山路430號
- Sketchfab：https://sketchfab.com/3d-models/xxxxx
```

`日期` 用八位數，年月日連在一起。列表依日期排序，最新的在最上面；沒填或格式不對的排在最後。

`位置` 可以填地址、GPS 座標，或電腦版 Google 地圖的完整網址。

| 你填的 | 地圖上的圖釘 | 名稱下方的文字 |
|---|---|---|
| GPS | 就是那個座標 | 自動換成地名 |
| 地址 | 自動查出座標 | 你填的地址 |
| 另外加了 `- 地址：` | 不影響 | 一律顯示這行文字 |

- 查不到門牌時，會改用路名或鄉鎮市區的位置，並標示「概略位置，待確認」。
- 完全找不到時，列表會顯示「找不到位置」，原因寫在 **Actions** 的執行紀錄。改寫地址或改填 GPS 就好。
- 想要最準，請填 GPS：在 Google 地圖的地點上按右鍵，點一下座標就會複製。

## 檔案說明

| 檔案 | 用途 | 平常要改嗎 |
|---|---|---|
| `data/statues.md` | 所有掃描資料 | 要 |
| `images/` | 自訂縮圖 | 想用自己的圖才要 |
| `index.html` | 網頁畫面，顏色在最上面幾行 | 不用 |
| `data/places.json` | 地址與座標的轉換結果，自動產生 | 不用 |
| 其他 | 地圖資料、字型、自動化程式 | 不用 |

## 圖資與字型

- 街道圖：OpenFreeMap、OpenMapTiles、OpenStreetMap。地圖右下角的出處必須保留。
- 地址轉換：OpenStreetMap Nominatim
- 海岸線與行政區：Natural Earth
- 字型：芫荽 Iansui，SIL Open Font License 1.1（見 `fonts/OFL.txt`）
