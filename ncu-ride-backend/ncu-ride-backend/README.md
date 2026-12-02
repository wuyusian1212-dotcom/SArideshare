# NCU Ride 後端（Spring Boot + Spring Data JPA + MySQL）

這個資料夾是完整的網站：Java 後端 + 原本的前端網頁（放在 `src/main/resources/static`）。
啟動後，用瀏覽器打開 **http://localhost:8080** 就能使用，資料會存進 MySQL。

---

## 第一次使用：照順序做（約 30–40 分鐘，大部分在等下載）

### 步驟 1　安裝 MySQL

1. 到 https://dev.mysql.com/downloads/installer/ 下載 **MySQL Installer for Windows**（選比較大的那個 .msi）。
   - 下載頁會叫你登入，點下方小字 **No thanks, just start my download** 即可。
2. 執行安裝程式，類型選 **Server only**，一路按 Next / Execute。
3. 出現 **Accounts and Roles** 時，設定 **root 密碼**，**寫在紙上**，等一下要用。
4. 其他都用預設值（Port 3306、開機自動啟動），按到 Finish。

### 步驟 2　填入 MySQL 密碼

1. 在 `ncu-ride-backend` 資料夾裡建立（或打開）一個叫 `local.properties` 的檔案
2. 內容寫一行（把 你的密碼 換成步驟 1 設定的密碼）：
   ```
   spring.datasource.password=你的密碼
   ```
3. 存檔。這個檔案不會被上傳到 GitHub，密碼不會外流。

> 資料庫 `ncu_ride` 和所有資料表都會在第一次啟動時**自動建立**，不需要自己下 SQL。

### 步驟 3　安裝 IntelliJ IDEA（寫 Java 的程式）

1. 到 https://www.jetbrains.com/idea/download/ 下載 **IntelliJ IDEA Community Edition**（免費版，往下捲才看得到）。
2. 安裝時全部用預設值。

### 步驟 4　用 IntelliJ 打開這個專案

1. 開啟 IntelliJ → **Open** → 選 `rideshare\ncu-ride-backend` 這個資料夾 → OK。
2. 如果問 **Trust Project**，按 **Trust Project**。
3. 右下角會開始跑進度條（下載 Spring Boot 等套件），**等它跑完**，第一次約 3–10 分鐘。
4. 如果上方出現黃色提示 **Project JDK is not defined** 或 **Setup SDK**：
   - 點它 → **Download JDK** → 版本選 **17**（或 21），廠商選 **Eclipse Temurin** → Download。

### 步驟 5　啟動網站

1. 左邊檔案樹依序展開：`src` → `main` → `java` → `tw.edu.ncu.ride`
2. 打開 **NcuRideApplication**，按 `main` 旁邊的綠色 **▶** → **Run 'NcuRideApplication'**。
3. 下方視窗最後出現 `Started NcuRideApplication` 就代表成功。
4. 打開瀏覽器，進入 **http://localhost:8080**

### 步驟 6　確認「加入共乘」有存進資料庫

1. 在首頁點「中壢火車站」那張卡片 → **加入共乘 →** → **確認加入**。
2. 應該跳出「成功加入！獲得 +10 點」，並自動進入聊天室。
3. **關掉程式（IntelliJ 紅色方塊 ■）再重新啟動**，重新整理網頁：
   那一團仍顯示「已加入」、點數仍是 290 → 代表資料真的存在 MySQL 了。

---

## 常見錯誤

| 看到的訊息 | 原因與解法 |
| --- | --- |
| `Access denied for user 'root'@'localhost'` | 步驟 2 的密碼打錯，改好後重新按 ▶ |
| `Communications link failure` | MySQL 沒在跑：Windows 搜尋「服務」→ 找 MySQL80 → 啟動 |
| `Port 8080 was already in use` | 程式已經開著一份了，先按紅色 ■ 停掉再按 ▶ |
| 網頁顯示「無法連線到伺服器」 | 後端沒啟動，或你是直接雙擊 index.html 打開；請用 http://localhost:8080 |
| 地圖是灰色的 | Google Maps 金鑰限制了網址，到 Google Cloud Console 把 `http://localhost:8080/*` 加入允許清單 |

**暫時不想裝 MySQL？** IntelliJ 上方 NcuRideApplication 旁的下拉選單 → **Edit Configurations** →
在 **Program arguments** 欄位填入 `--spring.profiles.active=h2` → OK → 再按 ▶。這會改用記憶體資料庫，關掉程式資料就會消失，只適合先試跑。

---

## 測試多人加入

還沒做登入功能，網頁預設你是 1 號「王同學」。要假裝成別人：
在網頁按 F12 → Console，輸入下面這行後重新整理：
```
localStorage.setItem('ncuRideUserId', '2')
```
（1 = 王同學、2 = 王大明、3 = 林小姐……共 12 人；改回 `'1'` 就變回王同學）

---

## 程式結構（對照 UCD UC-01 Join Ride）

```
src/main/java/tw/edu/ncu/ride/
├─ NcuRideApplication.java   程式進入點
├─ model/        資料表（Entity）：AppUser、Ride、RideMember、ChatMessage、PointTransaction、Coupon
├─ repository/   存取資料庫的介面
├─ dto/          傳給前端的資料格式
├─ service/      業務邏輯
│   └─ RideService.join()  ← 加入共乘：S-2 資格檢核、S-3 更新成員、S-4 發放點數
├─ web/          REST API（Controller）
└─ config/       第一次啟動時放入示範資料（DataSeeder）
src/main/resources/static/   前端網頁（index.html、script.js、style.css）
```

### API 一覽

| 方法 | 網址 | 用途 |
| --- | --- | --- |
| GET | /api/me | 目前使用者與點數 |
| GET | /api/me/points | 點數明細 |
| GET | /api/me/coupons | 可用優惠券 |
| GET | /api/rides?scheduled=false | 即時揪團列表（true = 預約共乘） |
| POST | /api/rides/{id}/join | 加入共乘（404 找不到行程、409 已滿團／已加入、401 未登入） |
| POST | /api/rides/instant | 新開即時揪團 |
| POST | /api/rides/scheduled | 建立預約共乘 |
| GET / POST | /api/rides/{id}/messages | 聊天室訊息（發言限該團成員） |

### 還沒做的部分

- 登入（目前用 X-User-Id 標頭模擬，之後改 `CurrentUserService` 即可）
- 個人頁「乘車紀錄」、兌換優惠券、分享好友仍是前端靜態範例
- 聊天室每 3 秒更新一次，不是即時推播

---

## 部署到 Railway（讓別人用網址開）

1. 用 GitHub Desktop 把 `ncu-ride-backend` 資料夾發佈成 GitHub 儲存庫。
2. 到 https://railway.com 用 GitHub 登入 → New Project → Deploy from GitHub repo → 選這個儲存庫。
3. 在同一個專案按 Create → Database → Add MySQL（服務名稱保持 `MySQL`）。
4. 點網站服務 → Variables → Raw Editor，貼上：
   ```
   MYSQLHOST=${{MySQL.MYSQLHOST}}
   MYSQLPORT=${{MySQL.MYSQLPORT}}
   MYSQLUSER=${{MySQL.MYSQLUSER}}
   MYSQLPASSWORD=${{MySQL.MYSQLPASSWORD}}
   MYSQLDATABASE=${{MySQL.MYSQLDATABASE}}
   ```
   → Update Variables → Deploy。
5. 網站服務 → Settings → Networking → Generate Domain，打開那個網址就是你的網站。
