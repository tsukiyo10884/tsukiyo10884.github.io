# mai-tools 原始碼

`mai-tools/` 裡的 HTML、`assets/`、`fetch_data.js` 都是從這裡建置出來的，請不要直接修改。
GitHub Pages 直接發佈 repo 內容，所以建置結果要一起 commit。

```bash
npm install
npm test        # 計算邏輯與抓取器的測試
npm run check   # 型別檢查
npm run build   # 輸出到 ../mai-tools/
```

## 結構

| 位置 | 內容 |
|---|---|
| `src/core/` | 不碰畫面的計算：rating、版本、名牌板、等級、Class |
| `src/fetcher/` | 書籤在 maimai-net 上執行的抓取器；解析器集中在 `parse.ts` |
| `src/protocol.ts` | 抓取器與頁面之間的訊息格式與來源檢查 |
| `src/ui/` | 各頁面(Svelte)；`shared/` 是共用元件 |
| `pages/` | 各頁面的 HTML 入口 |

仍放在 `mai-tools/` 手動維護的：`css/`(主題與各頁樣式)、`json/`(定數版本、課題曲、門的資料與說明)、`img/`、`font/`。

本機預覽：在 repo 根目錄啟動任一靜態伺服器後開 `mai-tools/index.html`。
在 localhost 上不會連到 Firestore。

`test/golden*.json` 是重寫時用舊版程式跑出來的基準(含兩個刻意的修正)。
如果有意改變行為，請一併更新基準。
