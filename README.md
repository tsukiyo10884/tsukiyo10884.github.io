## 隨便寫寫  
一切都是看心情，不保證正確性也不一定會維護

---

本頁連結: https://tsukiyo10884.github.io  
![https://tsukiyo10884.github.io](QR.webp)  

---

| 工具 | 用途 | 開啟 |
|---|---|---|
| maimai 小工具 | 查 R 值、名牌板與等級進度 | [看用法 ↓](#maimai小工具) |
| FF14 私人幻化衣櫃 | 只給自己看的幻化紀錄 | [開啟 →](https://tsukiyo10884.github.io/ffxiv/glam/index.html) |
| FF14 副本模擬器 | 副本機制練習 | [選擇關卡 →](https://tsukiyo10884.github.io/ffxiv/simulator/index.html) |
| x to twitter | 給還想用藍色小鳥的人 | [開啟 →](https://tsukiyo10884.github.io/it-is-twitter/index.html) |

---

### maimai小工具

把以下內容加入書籤  
```javascript
javascript:(function(){
    var css='default';
    var code="var s=document.createElement('script');s.src='https://tsukiyo10884.github.io/mai-tools/fetch_data.js?css=" 
    + css + "';document.body.appendChild(s);";   
    eval(code);
})();
```

並在 [maimai-net](https://maimaidx-eng.com/maimai-mobile/home/) 開啟書籤以擷取資料  

<details>
<summary>目前可用功能</summary>

- 在首頁使用：擷取個人資料並可使用 R值表、R值候選曲、名牌板進度、等級進度 功能
- 在好友的主頁使用：擷取好友資料(但無法擷取自己未解鎖的歌曲)，並有如上功能
- 在萬花筒的各個門畫面使用：顯示該門及鑰匙獲得條件及進度
- 在Player Data使用：顯示目前Class、各階級加減分以及到達指定Class需進行的場數  
- 在收藏品使用：顯示目前裝備的收藏品在機台上組合起來的樣子
- 神秘功能：阿瑄專屬功能與阿幽蒼蠅小遊戲  

</details>

<details>
<summary>※補充</summary>

- `css` 可替換成下列樣式之一：`default`, `translucent`, `modern`, `cute_pink`, `cute_blue`, `fabric_board`  
- 譜面定數來源：[arcade-songs](https://arcade-songs.zetaraku.dev/maimai/about/)  
- 刪除曲來源：[maimai中文維基](https://maimai.fandom.com/zh/wiki/%E5%88%AA%E9%99%A4%E6%9B%B2%E4%B8%80%E8%A6%BD)  
- rating 計算方法來源：[sgimera](https://sgimera.github.io/mai_RatingAnalyzer/maidx_calc.html)
- 部分功能靈感來源：[Ming-yuen Jien](https://github.com/myjian/)

</details>

---

### FF14 副本模擬器
副本機制練習

[選擇關卡 →](https://tsukiyo10884.github.io/ffxiv/simulator/index.html)

---

### FF14 私人幻化衣櫃
不想投稿、只想自己紀錄時用的小本本。資料存在瀏覽器，不會上傳到別的地方

[開啟 →](https://tsukiyo10884.github.io/ffxiv/glam/index.html)

<details>
<summary>目前可用功能</summary>

- 記錄每套幻化各部位的裝備與染劑，可附截圖
- 用中、日、英文搜尋裝備與染劑，也能貼上文字或 Eorzea Collection 列表快速填入
- 適用職業可多選，自動註記最低等級與待7.4幻化解禁
- 另有「預計想穿」分類、最愛與標籤

</details>

<details>
<summary>※補充</summary>

- 資料存在自己的瀏覽器，換裝置請用匯出備份與匯入備份
- 裝備資料來源：[thewakingsands/ffxiv-datamining-tc](https://github.com/thewakingsands/ffxiv-datamining-tc)、[InfSein/ffxiv-datamining-mixed](https://github.com/InfSein/ffxiv-datamining-mixed)
- 繁中服染劑取得方式來源：[繁中版染料取得方式整理表](https://docs.google.com/spreadsheets/d/1LRdWgEo362j52PCA2T8JdjSsF_tDpdWvtSe7C1YXJtk/edit?gid=0#gid=0)

</details>

---

### x to twitter

只是寫給還堅持使用藍色小鳥的小夥伴  
但其實用手機捷徑比較快  

[開啟 →](https://tsukiyo10884.github.io/it-is-twitter/index.html)

---

Made by [tsukiyo](https://github.com/tsukiyo10884/), in collaboration with [Ayo](https://www.instagram.com/mua_2110/) and [Axuan](https://www.instagram.com/aaaaaaaaaxiuan/).
