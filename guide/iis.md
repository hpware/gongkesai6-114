# IIS 與 HTTPS 網站（第 6 項，10 分）

::: info 本章對應
第 6 項：`https://www.ksvs.edu` 網站服務，Linux-01、WK-01、Notebook-01 都能正常瀏覽；並設為網域內瀏覽器的預設首頁。
:::

## 兩個站台的分工

| 站台 | 實體路徑 | 通訊協定 | 說明 |
| --- | --- | --- | --- |
| Default Web Site | `C:\inetpub\wwwroot` | HTTP/HTTPS | 保留不動 |
| www | `C:\web\www` | HTTPS | 主要評分對象 |

不要修改 Default Web Site 的路徑；附表 C 分開列出兩個站台，評分時兩者皆須存在。

## 1. 建立實體資料夾

```powershell
New-Item -ItemType Directory -Path C:\web\www -Force
```

## 2. 建立首頁內容

依試題圖 3 範例撰寫四行資訊，並填入自己的學校、科別、崗位號碼與姓名：

```text
學校名稱：XXXX
科別名稱：XXX
崗位號碼：01
選手姓名：XXX
```

建立 `C:\web\www\index.html`：

```powershell
@'
<!DOCTYPE html>
<html lang="zh-Hant">
<head><meta charset="utf-8"><title>KSVS</title></head>
<body style="font-family:'Microsoft JhengHei';text-align:center;margin-top:12%;color:red">
  <h1>學校名稱：岡山農工</h1>
  <h1>科別名稱：資訊科</h1>
  <h1>崗位號碼：01</h1>
  <h1>選手姓名：王小明</h1>
</body>
</html>
'@ | Set-Content -Path C:\web\www\index.html -Encoding UTF8
```

試題圖 3 的四行字是紅色粗體，所以 `body` 加了 `color:red`（`<h1>` 本來就是粗體）。題目文字只寫「如圖 3 範例所示」，沒有說會不會檢查顏色。加上顏色是之後才改的，本章截圖仍是加顏色之前的黑字版本。

## 3. 建立 HTTPS 站台

![IIS 管理員 www 站台首頁：紅框為「瀏覽 www.ksvs.edu on *:443 (https)」](/img/iis-07-www-site.png)

### 先確認 IIS 角色已安裝

全新安裝的 Windows Server 2022 預設未安裝 IIS。若先前未一併勾選：

```powershell
Install-WindowsFeature -Name Web-Server -IncludeManagementTools
```

（GUI：伺服器管理員 → 新增角色及功能 → 勾選 **Web Server (IIS)**。）未安裝時不會有 IIS 管理員，也無法 `Import-Module WebAdministration`。

### 圖形介面

![編輯網站繫結：https、443 埠、主機名稱 www.ksvs.edu 與 SSL 憑證](/img/iis-10-ssl-binding.png)

1. **伺服器管理員** → **工具** → **Internet Information Services (IIS) 管理員**。
2. 展開伺服器 → 對 **網站** 按右鍵 → **新增網站**。
3. 站台名稱：`www`、實體路徑：`C:\web\www`。
4. 繫結：類型 `https`、IP 位址 `192.168.1.254`（或「全部未指定」）、連接埠 `443`、主機名稱 `www.ksvs.edu`、SSL 憑證選 `www.ksvs.edu`。
5. 按 **確定**。

### PowerShell

```powershell
Import-Module WebAdministration
```

```powershell
New-WebAppPool -Name "www"
```

`New-Website` 沒有 `-CertificateThumbprint` 這個參數，要分三步：

```powershell
New-Website -Name "www" -PhysicalPath "C:\web\www" -ApplicationPool "www" -HostHeader "www.ksvs.edu" -Port 443
```

先看 `New-Website` 建了哪些繫結：

```powershell
Get-WebBinding -Name "www"
```

依版本而異：2026-12-12 實測（Server 2022 build 20348.5873）`New-Website ... -Port 443` 建立的是 `http *:443:www.ksvs.edu`；另一版本實測則直接建立 `https *:443:www.ksvs.edu`。先看上面的 `Get-WebBinding` 結果，**已有一列 `https`＋443 就跳過下一個指令**；沒有才執行（`https` 與 `http` 同埠、同主機名可以並存建立，重複建立同一條才會報已存在的錯誤）：

```powershell
New-WebBinding -Name "www" -Protocol https -Port 443 -HostHeader "www.ksvs.edu" -SslFlags 1
```

```powershell
$c = Get-ChildItem Cert:\LocalMachine\My | Where-Object Subject -like "*www.ksvs.edu*" | Select-Object -First 1
```

實測：`$c | New-Item IIS:\SslBindings\...` 完全沒有作用（路徑不存在），
要用 WebBinding 的 AddSslCertificate 才會真的綁上去：

```powershell
$b = Get-WebBinding -Name "www" -Protocol https
```

```powershell
$b.AddSslCertificate($c.Thumbprint, "my")
```

若 `Get-WebBinding` 顯示有 `http *:443` 這一列（上述實測版本就是如此），綁好憑證後執行下面這行刪掉它；沒有這一列時這行也沒東西可刪（`-ErrorAction SilentlyContinue`，不會中斷流程）：

```powershell
Remove-WebBinding -Name "www" -Protocol http -Port 443 -HostHeader "www.ksvs.edu" -ErrorAction SilentlyContinue
```

```powershell
Start-Website -Name "www"
```

::: danger 站台停在 Stopped 的真正原因通常是「還沒綁 SSL 憑證」
`New-Website ... -Port 443` 在不同版本分別建立 `http` 或 `https` 繫結（見上），
兩種情況都要確認 **https 繫結有綁憑證**、且不要讓不需要的 `http *:443` 留著。
站台起不來、`Start-Website` 回報 `0x800700B7` 時，請先確認憑證真的綁上了：

```powershell
netsh http show sslcert hostnameport=www.ksvs.edu:443
```

若顯示「系統找不到指定的檔案」，表示 `$b.AddSslCertificate(...)` 那一步沒成功
（常見原因是 `$c` 沒抓到憑證）。補綁完成後再 `Start-Website -Name "www"` 即可，通常不需要刪任何繫結。
:::

## 4. 確認繫結

![繫結清單：僅保留 https / www.ksvs.edu / 443 一列](/img/iis-08-bindings.png)

```powershell
Get-WebBinding -Name "www"
```

```powershell
Get-WebSite | Format-Table Name, State, PhysicalPath
```

`www` 狀態應為 `Started`，繫結為 `https *:443:www.ksvs.edu`。

## 5. 防火牆

安裝 IIS 時通常已自動開通 80／443，確認規則是否啟用（2026-12-12 實測此查詢沒有任何輸出、沒有 World Wide Web Services 規則，這時直接執行下面的補開指令即可）：

```powershell
Get-NetFirewallRule -DisplayName "World Wide Web Services*" | Format-Table DisplayName, Enabled, Direction
```

必要時補開 443：

```powershell
New-NetFirewallRule -DisplayName "HTTPS-In" -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow
```

## 6. 設為網域瀏覽器預設首頁

不要使用「Internet Explorer 維護」（在現代 Windows 11／Edge 上不生效），改用 Edge 原則透過 GPO 派送到所有網域電腦。

### 透過 GPO 派送（主要做法）

::: warning 未實測
下面的原則名稱與數值依 Microsoft 的 Edge 原則文件設定，但本指南**沒有在實驗室建立這個 GPO**，也沒有在 WK-01 上確認首頁真的被派送下來。做完後請在用戶端開 `edge://policy` 確認 `HomepageLocation` 有出現。
:::

1. **伺服器管理員** → **工具** → **群組原則管理**。
2. 對 `ksvs.edu` 按右鍵 → **在這個網域中建立 GPO 並連結到這裡**，命名 `KSVS-Edge-Homepage` → 右鍵 **編輯**。
   （GPO 須連結至包含 WK-01 與 Notebook-01 的整個網域或對應 OU，只連到 Domain Controllers 不會套用到用戶端。）
3. **電腦設定** → **喜好設定** → **Windows 設定** → **登錄** → 右鍵 **新增** → **登錄項目**，依序建立：

| 機碼 | 名稱 | 類型 | 值 |
| --- | --- | --- | --- |
| `HKLM\SOFTWARE\Policies\Microsoft\Edge` | `HomepageLocation` | REG_SZ | `https://www.ksvs.edu` |
| 同上 | `HomepageIsNewTabPage` | REG_DWORD | `0` |
| 同上 | `RestoreOnStartup` | REG_DWORD | `4` |
| `HKLM\SOFTWARE\Policies\Microsoft\Edge\RestoreOnStartupURLs` | `1` | REG_SZ | `https://www.ksvs.edu` |

在用戶端驗證，並開啟 Edge 的 `edge://policy` 確認 `HomepageLocation` 為 `https://www.ksvs.edu`：

```powershell
gpupdate /force
```

```powershell
reg query "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v HomepageLocation
```

### 單機快速設定（僅供本機確認，不會派送）

```powershell
$k = "HKLM:\SOFTWARE\Policies\Microsoft\Edge"
```

```powershell
New-Item -Path $k -Force | Out-Null
```

```powershell
Set-ItemProperty -Path $k -Name "HomepageLocation"        -Value "https://www.ksvs.edu" -Type String
```

```powershell
Set-ItemProperty -Path $k -Name "HomepageIsNewTabPage"    -Value 0 -Type DWord
```

開機／登入時直接開首頁：

```powershell
Set-ItemProperty -Path $k -Name "RestoreOnStartup" -Value 4 -Type DWord
```

RestoreOnStartupURLs 是「子鍵 + 編號值」，不是根鍵下的 MultiString：

```powershell
New-Item -Path "$k\RestoreOnStartupURLs" -Force | Out-Null
```

```powershell
Set-ItemProperty -Path "$k\RestoreOnStartupURLs" -Name "1" -Value "https://www.ksvs.edu" -Type String
```

若已另外下載 Edge ADMX 範本，也可改由 GPO 的 **電腦設定 → 系統管理範本 → Microsoft Edge** 設定「設定首頁位置」與「啟動時開啟的頁面」。

## 7. 驗證

![HTTPS 驗證：StatusCode 200、憑證 SAN 與簽發者正確、根 CA 已受信任](/img/iis-04-https-verify.png)

![首頁內容：四行中文以 UTF-8 正確顯示](/img/iis-05-index-utf8.png)

![本機 PowerShell 驗證：Status 200 與首頁內容（跨機驗證見下表）](/img/iis-12-page-content.png)

伺服器本機測試（應回傳 `StatusCode 200` 且 `Content` 含你的姓名）：

```powershell
Invoke-WebRequest -Uri "https://www.ksvs.edu" -UseBasicParsing
```

三台用戶端跨機測試：

| 用戶端 | 驗證方式與預期 |
| --- | --- |
| WK-01 | 瀏覽 `https://www.ksvs.edu` 正常顯示、無憑證警告 |
| Notebook-01 | 同上 |
| Linux-01 | 先以 `update-ca-trust` 匯入根 CA，再執行 `curl https://www.ksvs.edu/`（不加 `-k`） |

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| 瀏覽出現憑證警告 | 用戶端不信任根 CA | 確認 GPO 派送並執行 `gpupdate /force` |
| 404 找不到頁面 | 缺少 `index.html` 或路徑錯誤 | 確認 `C:\web\www\index.html` 存在 |
| 連不上（逾時） | 防火牆未開啟或站台未啟動 | 開啟 443 埠、執行 `Start-Website www` |
| 繫結衝突 | 兩個站台共用同一組 IP:443 | 以主機名稱區分，或改用不同 IP |
| 顯示預設 IIS 畫面 | 連線至 Default Web Site | 確認網址為 `https://www.ksvs.edu` |
| 中文變亂碼 | 檔案編碼不是 UTF-8 | 加入 `<meta charset="utf-8">` 並以 UTF-8 編碼存檔 |

## 對應評分

> **第 6 項｜10 分**
> 提供 https 網站（`www`、`linux`），檢查網頁憑證資訊正確，並設為網域內瀏覽器的預設首頁。
