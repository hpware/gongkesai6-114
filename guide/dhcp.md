# DHCP 伺服器（第 7 項，10 分）

::: info 本章對應
第 7 項：DHCP 伺服器設定。範圍 `192.168.1.160–200`，保留 `192.168.1.190–200`，其中 `192.168.1.190` 保留給 WK-01。
:::

## 先釐清「範圍」與「保留」

題目要求「發送 160–200 範圍」並「保留 190–200」，設定方式如下：

| 設定 | 內容 | 意義 |
| --- | --- | --- |
| 位址範圍 | `192.168.1.160` – `192.168.1.200` | 由 DHCP 管理的位址池 |
| 排除範圍 | `192.168.1.190` – `192.168.1.200` | 這 11 個位址不自動發放 |
| 保留區 | `192.168.1.190` → WK-01 的 MAC | 指定給 WK-01 |

一般用戶端會取得 `160–189`（30 個位址），`190` 則固定發給 WK-01。

依 Microsoft 文件 [Add-DhcpServerv4ExclusionRange](https://learn.microsoft.com/en-us/powershell/module/dhcpserver/add-dhcpserverv4exclusionrange) 說明（"A reservation that falls into an exclusion range will still work."），排除只會擋自動發放，不影響指定 MAC 的保留區。

::: warning 實作機原先排除 `.191`–`.200`，本版已補驗 190–200
本章指令依題目排除 190–200。此組合已在全新重裝的 Server-01 上實測：
`Add-DhcpServerv4ExclusionRange -StartRange 192.168.1.190 -EndRange
192.168.1.200` 會被接受，之後在 `.190` 建立保留區也**成功**，
`Get-DhcpServerv4ScopeStatistics` 顯示 **Free = 30、Reserved = 1**，
`Get-DhcpServerv4FreeIPAddress` 回傳 `192.168.1.160`。也就是一般用戶端實際拿到
160–189，`.190` 留給保留區。
:::

若 WK-01 沒拿到 `.190`，依下表逐項排查：

| 檢查 | 處理方式 |
| --- | --- |
| 有其他 DHCP 伺服器搶發位址 | 停用 VirtualBox 內建 DHCP（`192.168.56.x`）：`dhcpserver modify --ifname "<LAN 網卡>" --disable` |
| 殘留舊租約 | 在 WK-01 上依序執行 `ipconfig /release`、`ipconfig /renew` |
| MAC 輸入錯誤或格式不符 | 在 WK-01 執行 `getmac /v`，與保留區 `AA-BB-CC-DD-EE-FF` 逐碼比對 |
| 保留區先建、範圍後改 | 改完範圍後重新啟動 DHCP 服務 |
| 保留區超出領域範圍 | 確認 `-IPAddress` 位於 160–200 範圍內 |

## 0. 確認 DHCP 角色已安裝

![DHCP 設定總覽：範圍 160–200 為 Active、保留 .190、已於 AD 授權（MAC 為示範值）](/img/dhcp-01-summary.png)

```powershell
Install-WindowsFeature -Name DHCP -IncludeManagementTools
```

（GUI：伺服器管理員 → 新增角色及功能 → 勾選 **DHCP 伺服器**。）未安裝時開啟 DHCP 主控台會顯示「找不到 DHCP 伺服器」。

## 1. 授權 DHCP 伺服器

在 AD 環境中，DHCP 伺服器須先完成授權才會開始發放位址。

### 圖形介面

**伺服器管理員** → **工具** → **DHCP** → 對伺服器按右鍵 → **授權**（Authorize），重新整理後紅色向下箭頭應消失。

### PowerShell

```powershell
Add-DhcpServerInDC -DnsName "Server-01.ksvs.edu" -IPAddress 192.168.1.254
```

```powershell
Get-DhcpServerInDC
```

## 2. 建立領域（Scope）

### 圖形介面

1. DHCP 主控台 → 展開伺服器 → 對 **IPv4** 按右鍵 → **新增領域**。
2. 名稱：`KSVS-LAN`（自由命名）。
3. 起始 IP：`192.168.1.160`、結束 IP：`192.168.1.200`。
4. 子網路遮罩：`255.255.255.0`（長度 24）。
5. 排除範圍：`192.168.1.190` – `192.168.1.200`。
6. 租用期間：維持預設 8 天。
7. 路由器（預設閘道）：`192.168.1.254`。
8. 網域名稱與 DNS：父系網域 `ksvs.edu`、DNS `192.168.1.254`。
9. 啟用領域。

### PowerShell

建立領域：

```powershell
Add-DhcpServerv4Scope -Name "KSVS-LAN" -StartRange 192.168.1.160 -EndRange 192.168.1.200 -SubnetMask 255.255.255.0 -State Active
```

排除 190-200：

```powershell
Add-DhcpServerv4ExclusionRange -ScopeId 192.168.1.0 -StartRange 192.168.1.190 -EndRange 192.168.1.200
```

選項：閘道與 DNS：

```powershell
Set-DhcpServerv4OptionValue -ScopeId 192.168.1.0 -Router 192.168.1.254 -DnsServer 192.168.1.254 -DnsDomain "ksvs.edu"
```

查詢排除範圍時一定要帶 `-ScopeId 192.168.1.0`。

![實測輸出：排除範圍為 192.168.1.190–192.168.1.200，與上方指令一致](/img/dhcp-06-exclusion-range.png)

## 3. 為 WK-01 建立保留區

![範圍狀態：KSVS-LAN 為 Active、Free=30、InUse=0（僅代表範圍啟用，尚未配發給 WK-01）](/img/net-24-dhcp.png)

![DHCP 主控台位址集區：紅框顯示範圍與排除兩列](/img/dhcp-04-address-pool.png)

先在 WK-01 查 MAC 位址（`ipconfig /all`、下方指令，或於 VirtualBox 設定 → 網路 → 進階 查看）：

```powershell
Get-NetAdapter | Format-Table Name, MacAddress
```

將 MAC 轉為 `AA-BB-CC-DD-EE-FF` 格式後建立保留區（任一碼輸入錯誤都將無法取得 `.190`）：

```powershell
Add-DhcpServerv4Reservation -ScopeId 192.168.1.0 -IPAddress 192.168.1.190 -ClientId "AA-BB-CC-DD-EE-FF" -Description "WK-01"
```

## 4. 驗證

![保留區清單：紅框為 192.168.1.190（圖中名稱 `printer-reserved` 與 MAC `00-11-22-33-44-55` 為示範值，實作請填 WK-01 真實 MAC）](/img/dhcp-05-reservation.png)

在 WK-01 上：

```cmd
ipconfig /release
```

```cmd
ipconfig /renew
```

```cmd
ipconfig /all
```

應看到：

```text
IPv4 位址 . . . . . . . . . . . . : 192.168.1.190
預設閘道 . . . . . . . . . . . . .: 192.168.1.254
DNS 伺服器 . . . . . . . . . . . .: 192.168.1.254
```

在伺服器查看已發出的租用：

```powershell
Get-DhcpServerv4Lease -ScopeId 192.168.1.0
```

![實際租用（改名 WK-01 前）：192.168.1.190、ClientId 08-00-27-ef-ca-5f、HostName DESKTOP-AQ36S0A、ActiveReservation](/img/dhcp-07-lease-190.png)

WK-01 加入網域並改名後，保留區的 Name 會隨 DNS 註冊自動更新為 `WK-01.ksvs.edu`，IP 與 MAC 不變：

![加入網域後複查：範圍 160–200 Active、排除 191–200、保留 192.168.1.190 綁定 `08-00-27-ef-ca-5f`（Name 已更新為 `WK-01.ksvs.edu`）](/img/dhcp-08-reservation-after-join.png)

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| WK-01 拿不到 IP | DHCP 伺服器未授權 | 執行 `Add-DhcpServerInDC` 後重新整理 |
| 拿到 169.254.x.x | 沒有 DHCP 回應 | 檢查服務、防火牆與網路線 |
| 拿到 160–189 但不是 190 | 保留區未建立或 MAC 錯誤 | 核對 MAC 與保留區設定 |
| 用戶端無法加入網域 | 選項 006 DNS 未設定 | 設定 DNS 選項為 `192.168.1.254` |
| 保留區建立失敗 | MAC 格式錯誤 | 改用 `AA-BB-CC-DD-EE-FF` 格式 |

## 對應評分

> **第 7 項｜DHCP 伺服器設定｜10 分**
> 配發範圍及細項資訊正確，保留 IP 範圍正確，WK-01 的 IP 192.168.1.190 保留正確。
