# 常見錯誤與排解

整理實作時最常見的卡關狀況、原因與解法。

## 安裝階段

### 找不到任何磁碟機

```text
找不到任何磁碟機。若要取得存放裝置驅動程式，請按一下 [載入驅動程式]。
```

**原因**：安裝程式缺少儲存控制器驅動（本指南實作環境原用 VirtIO SCSI 看不到硬碟，改 SATA 後即顯示 512 GB 未配置空間）。

| 情境 | 解法 |
| --- | --- |
| 實體機 NVMe／RAID | 按 **載入驅動程式**，載入 Intel RST 或 RAID 驅動 |
| 虛擬機（VirtIO） | 掛載 `virtio-win.iso`，載入 `viostor` |
| 虛擬機（其他） | 將磁碟控制器改為 SATA／AHCI |

### 選錯版本變成 Server Core

**症狀**：裝完只有命令列，沒有桌面。

**原因**：清單第一項 `Windows Server 2022 Standard` 為 Server Core。

**解法**：重裝並改選含「（桌面體驗）」的版本。

## 網域階段

### 已安裝憑證伺服器，無法升級

```text
驗證網域控制站升級的先決條件失敗。已安裝憑證伺服器。
```

英文原文：`Verification of prerequisites for Domain Controller promotion failed. Certificate Server is installed.`

**原因**：尚未升級網域控制站就先安裝了 AD CS 角色。正確順序為 `角色安裝 → 升級 DC → 才安裝並設定 AD CS`（見 [AD DS](/guide/ad-ds)）。

**解法**：

```powershell
Uninstall-WindowsFeature -Name ADCS-Cert-Authority -Restart:$false
# 然後再執行 Install-ADDSForest
```

### 加入網域失敗：找不到網域

**原因**：用戶端的 DNS 不是指向 Server-01。

**解法**：

```powershell
# 在用戶端確認
ipconfig /all          # DNS 伺服器應為 192.168.1.254
nslookup ksvs.edu
```

若 DNS 不對，先修 DHCP 的選項 006 或手動指定。

### 登入時只看到本機帳號

**原因**：電腦還沒加入網域，或加入後沒重開機。

**解法**：`Add-Computer -DomainName ksvs.edu -Restart`，重開後用 `KSVS\Administrator` 登入。

## 帳號階段

### Teacher20 / Student20 建不起來

**症狀**：

```text
New-ADUser : 密碼不符合網域的長度、複雜性或歷程記錄要求。
```

**原因**：密碼不得包含帳號名稱，而 `Teacher2025@` 含 `Teacher20`、`Student2025@` 含 `Student20`。

**解法**：見 [使用者、群組與 RemoveID.ps1](/guide/users#⚠️-必看-teacher20-與-student20-會建不起來)。

### 帳號變成 Teacher1 而不是 Teacher01

**原因**：格式化字串沒補零。

**解法**：用 `"{0:D2}" -f $i`，或事後改名：

```powershell
Rename-ADObject -Identity (Get-ADUser Teacher1) -NewName "Teacher01"
```

### RemoveID.ps1 執行被擋

```text
因為這個系統上已停用指令碼執行，所以無法載入檔案
```

**解法**：

```powershell
Set-ExecutionPolicy RemoteSigned -Scope LocalMachine -Force
```

或單次執行：

```powershell
powershell -ExecutionPolicy Bypass -File C:\Scripts\RemoveID.ps1
```

## 憑證與網站階段

### HTTPS 出現憑證警告

**原因**：用戶端不信任 `KSVS-Root-CA`。

**解法**：

1. 確認根憑證在「信任的根憑證授權單位」
2. 用戶端執行 `gpupdate /force` 後重開機
3. 或用 GPO 派送

```powershell
# 用戶端快速檢查
Get-ChildItem Cert:\LocalMachine\Root | Where-Object { $_.Subject -like "*KSVS*" }
```

### 網站顯示預設 IIS 畫面

**原因**：開到 Default Web Site，或 `www` 站台的繫結沒設主機名稱。

**解法**：確認網址是 `https://www.ksvs.edu`，且 `www` 站台的繫結含主機名稱。

```powershell
Get-WebBinding -Name "www"
```

### 中文變亂碼

**原因**：HTML 檔不是 UTF-8。

**解法**：確認檔案內有 `<meta charset="utf-8">`，再用記事本開啟 `C:\web\www\index.html`，**另存新檔**並將編碼選為 **UTF-8**。若儲存後仍是亂碼，依 [IIS 章的建立首頁內容](/guide/iis#_2-建立首頁內容) 重新建立檔案。

## DHCP 階段

### WK-01 拿不到 192.168.1.190

| 檢查 | 指令 |
| --- | --- |
| 保留區是否存在 | `Get-DhcpServerv4Reservation -ScopeId 192.168.1.0` |
| MAC 是否正確 | 在 WK-01 執行 `Get-NetAdapter` |
| 是否在排除範圍內 | `Get-DhcpServerv4ExclusionRange` |
| 伺服器是否授權 | `Get-DhcpServerInDC` |
| LAN 那張卡是不是 Host-Only | 在 WK-01 上 `ipconfig`，IPv4 應為 `192.168.1.x`，不是 `120.118.1.x` |

**常見原因**：MAC 位址格式錯（要 `AA-BB-CC-DD-EE-FF`）、抄錯一位，或 WK-01 的介面卡誤設成「橋接」而跑到 WAN 網段去了。

### WK-01 有 IP，卻連不到 Server-01

Host-Only 這張網卡在 Windows 裡常被歸類成「公開網路」，防火牆會把 DHCP、DNS、HTTPS 全部擋掉，症狀是「ping 得到但服務連不上」。在本機（Server-01）把 LAN 那張卡調成「私人網路」，或直接關掉防火牆：

```powershell
Get-NetConnectionProfile | Format-Table InterfaceAlias, NetworkCategory
Set-NetConnectionProfile -InterfaceAlias "LAN" -NetworkCategory Private
# 練習環境想省事時（考場請自行判斷要不要關）
Set-NetFirewallProfile -Profile Domain,Public,Private -Enabled False
```

### DHCP 伺服器無法授權

```text
沒有足夠權限
```

**解法**：用 `KSVS\Administrator`（企業系統管理員）登入，或：

```powershell
Add-DhcpServerInDC -DnsName "Server-01.ksvs.edu" -IPAddress 192.168.1.254
```

## 時間階段

### NTP 沒生效

```powershell
w32tm /query /status
w32tm /resync /force
```

| 症狀 | 原因 |
| --- | --- |
| 來源顯示 Local CMOS Clock | 沒設 `/manualpeerlist` |
| 來源正確但時間沒變 | 時間差太大，需 `/resync` 兩次 |
| Linux 沒同步 | chronyd 沒啟動或防火牆擋 123/UDP |

## 遠端桌面階段

### Linux 的 5555 連不上

| 檢查 | 指令 |
| --- | --- |
| xrdp 是否執行 | `sudo systemctl status xrdp` |
| 是否監聽 5555 | `sudo ss -lntp \| grep 5555` |
| 防火牆 | `sudo firewall-cmd --list-ports` |
| SELinux | `sudo semanage port -l \| grep 5555` |

## 環境與資源

### 主機記憶體不足

如果練習機只有 8 GB，**安裝階段**不要同時開 Linux-01 與 WK-01（會互搶記憶體）：

- 一次只開一台虛擬機
- 每台降到 2048 MB
- 關閉宿主機上不需要的程式

::: tip 練習時的取捨
**但最後驗證時兩台一定要同時在線**：WK-01 要連 Linux-01 的 HTTPS 與 NTP，關掉就測不出來。先把伺服器做完，再一台一台開來驗證。
:::

### 虛擬機存放位置錯誤

**症狀**：第 4 項被扣分，因為 VM 不在 `D:\VMachine`。

**解法**：VirtualBox → 檔案 → 偏好設定 → 一般 → **預設機器資料夾** 改為 `D:\VMachine`。已建立的 VM 可用「機器 → 移動」搬移。
