# DNS 伺服器（第 5、6 項）

AD DS 升級時已自動安裝 DNS 並建立 `ksvs.edu` AD 整合區域，這裡補建三筆主機（A）記錄。

## 需要存在的記錄

| 名稱 | 類型 | 值 | 用途 |
| --- | --- | --- | --- |
| `www.ksvs.edu` | A | 192.168.1.254 | IIS 網站（HTTPS） |
| `linux.ksvs.edu` | A | 120.118.1.100 | Fedora 上的 HTTPS 站台 |
| `time.ksvs.edu` | A | 120.118.1.100 | NTP 服務（由 Linux-01 提供，非 Server-01） |
| `Server-01.ksvs.edu` | A | 192.168.1.254 | 升級網域控制站時自動建立 |

試題將 NTP 列在「三、Linux-01 相關設定」下，因此 NTP 伺服器是 Linux-01，`time.ksvs.edu` 指向 `120.118.1.100`，Server-01 僅為校時用戶端。

## 圖形介面

1. **伺服器管理員** → **工具** → **DNS**。
2. 展開 `SERVER-01` → **正向對應區域** → `ksvs.edu`。
3. 右鍵 → **新增主機 (A 或 AAAA)**。
4. 名稱只填主機名稱（如 `www`，不要填 `www.ksvs.edu`，否則會變成 `www.ksvs.edu.ksvs.edu`），IP 位址填 `192.168.1.254` → **新增主機**。
5. 重複上述步驟建立 `linux` 與 `time`。

### 反向對應區域與 PTR（選配）

用於 `nslookup 192.168.1.254` 等 IP 反查主機名稱（屬反向 DNS 記錄，與網頁反向代理無關）。

1. DNS 管理員 → 對 **反向對應區域** 按右鍵 → **新增區域** → **主要區域**。
2. 選 **IPv4 反向對應區域**，網路識別碼填 `192.168.1`（LAN）。
3. 在該區域按右鍵 → **新增指標 (PTR)**，主機 IP 填 `254`，主機名稱填 `Server-01.ksvs.edu`。
4. 另建 `120.118.1` 反向區域，為 Linux-01（`.100`）與 Notebook-01（`.200`）建立 PTR 記錄。

驗證：

```powershell
nslookup 192.168.1.254
```

```powershell
Resolve-DnsName -Type PTR 192.168.1.254
```

## PowerShell

![PowerShell 建立三筆 A 記錄結果](/img/dns-01-records.png)

```powershell
Add-DnsServerResourceRecordA -ZoneName "ksvs.edu" -Name "www"   -IPv4Address "192.168.1.254"
```

```powershell
Add-DnsServerResourceRecordA -ZoneName "ksvs.edu" -Name "linux" -IPv4Address "120.118.1.100"
```

```powershell
Add-DnsServerResourceRecordA -ZoneName "ksvs.edu" -Name "time"  -IPv4Address "120.118.1.100"
```

## 驗證

![三筆 A 記錄：www → 192.168.1.254，linux、time → 120.118.1.100](/img/net-26-dns2.png)

![DNS 主控台 ksvs.edu 區域：可見 www、linux、time 三筆 A 記錄](/img/dns-03-zone-records.png)

在伺服器上：

```powershell
Resolve-DnsName www.ksvs.edu
```

```powershell
Resolve-DnsName linux.ksvs.edu
```

```powershell
Resolve-DnsName time.ksvs.edu
```

在用戶端（WK-01）：

```cmd
nslookup www.ksvs.edu
```

應回傳 `192.168.1.254`。若回傳 `Non-existent domain`，先確認用戶端 DNS 是否已指向 `192.168.1.254`。

## 轉寄站（Forwarders，選配）

題目未要求對外解析；若需從伺服器連外下載檔案，再設定上游 DNS：

1. DNS 管理員 → 對伺服器按右鍵 → **內容** → **轉寄站**。
2. **編輯** → 新增上游 DNS（例如 `8.8.8.8`、`168.95.1.1`）。

```powershell
Add-DnsServerForwarder -IPAddress 8.8.8.8, 168.95.1.1
```

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| `Resolve-DnsName` 逾時 | DNS 服務未啟動 | 執行 `Get-Service DNS` 確認，必要時以 `Start-Service DNS` 啟動 |
| 用戶端查不到 `www` | 用戶端 DNS 指向錯誤 | 將用戶端 DNS 改為 `192.168.1.254` |
| 記錄變成 `www.ksvs.edu.ksvs.edu` | 新增時輸入了完整名稱 | 刪除後重建，名稱只輸入 `www` |
| 對外網站查不到 | 未設定轉寄站 | 設定轉寄站 |
| 網域登入很慢 | 用戶端將外部 DNS 設為首選 | 只保留 Server-01 作為 DNS |

## 對應評分

> **第 5 項**：網路介面與 IP 設定正確，DNS 解析正常。
> **第 6 項**：`www.ksvs.edu`、`linux.ksvs.edu` 可正確解析並以 HTTPS 瀏覽。
