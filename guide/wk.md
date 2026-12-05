# WK-01（Windows 11）

::: info 這一章對應
- 第 4 項：VirtualBox 虛擬機 `WK-01`、磁碟 100 GB（C: 70 GB、D: 30 GB）、建置於 `D:\VMachine`
- 第 5 項：加入 `ksvs.edu`，以 AD 帳號登入
- 第 7 項：由 DHCP 取得 `192.168.1.190`
:::

## 1. 建立虛擬機

| 設定 | 值 |
| --- | --- |
| 名稱 | `WK-01` |
| 類型／版本 | Microsoft Windows / Windows 11 (64-bit) |
| 記憶體 | 4096 MB（宿主機只有 8 GB 時可降為 2048～3072） |
| 硬碟 | 100 GB |
| 存放位置 | `D:\VMachine\WK-01\` |
| 網路 | **僅限主機（Host-Only）**，選 `VirtualBox Host-Only Ethernet Adapter`（LAN 側，向 Server-01 取得 DHCP） |

![VM 設定核對：4096 MB、2 vCPU、EFI、SATA+IDE、NIC1 為 host-only](/img/wk-03-vm-config.png)

![實作機加裝 TPM（非題目要求）：WK-01.vbox 內的 `<TrustedPlatformModule type="v2_0">`](/img/wk-04-tpm-config.png)

![`showvminfo` 核對：紅框為 SATA Port 0（系統碟）、IDE Port 1（光碟）與 NIC 1（Host-Only，MAC 080027EFCA5F）](/img/wk-05-storage-attach.png)

::: tip EFI、TPM 與 Secure Boot 不是題目要求
不必為了競賽啟用 EFI、Secure Boot 或 TPM 2.0。實作機是開啟 EFI（未開 Secure Boot）安裝的，以下磁碟分割以此為準。

若安裝程式因硬體檢查擋下，可用下列登錄值繞過（實作機未測過這條路線）：

```text
HKEY_LOCAL_MACHINE\SYSTEM\Setup\LabConfig
  BypassTPMCheck   = 1
  BypassSecureBootCheck = 1
  BypassRAMCheck   = 1
```

VirtualBox 請用系統光碟機（`host:<代號>:`）掛載安裝光碟，不要指 ISO 檔。
:::

## 2. 磁碟分割與標籤

![Get-Volume 確認光碟機：紅框 F: 為 Windows 11 安裝光碟](/img/wk-01-iso-visible.png)

開機出現「Press any key to boot from CD or DVD」時立即按鍵，否則會跳過光碟。

![Windows 11 安裝程式首頁：按 Install now](/img/wk-07-install-now.png)

![版本清單：選取 Windows 11 Pro](/img/wk-09-edition-pro.png)

題目指定總容量 100 GB（C: 70 GB、D: 30 GB），磁碟管理標籤為 `System(C:)` 與 `Data(D:)`（注意與宿主機的 `VMachine` 不同）。

在「您要在何處安裝 Windows？」畫面：

1. **新增** → 輸入 `71680`（MB）→ **套用**（70 GB）。
2. 選取剩下的未配置空間 → **新增** → **套用**（約 30 GB）。
3. 選取 70 GB 分割 → **下一步**。

![分割完成：100 MB EFI、16 MB MSR、70 GB（System）、29.9 GB（Data）](/img/wk-12-partitions.png)

遠端主控台下 GUI 的尺寸欄若無法正常輸入，按 `Shift + F10` 改用 `diskpart`：

```cmd
diskpart
list disk
select disk 0
create partition efi size=100
format quick fs=fat32 label="System"
create partition msr size=16
create partition primary size=71680
format quick fs=ntfs label="System"
assign letter=C
create partition primary
format quick fs=ntfs label="Data"
assign letter=D
exit
```

![diskpart 執行結果：四個分割建立並命名完成](/img/wk-13-diskpart.png)

裝完後在 PowerShell 確認標籤（`Format-Volume` 已註解，僅在 `Get-Volume` 顯示 D: 為 RAW 時才取消註解執行一次）：

```powershell
# 先看清楚每個磁碟機的狀態，再決定要不要格式化
Get-Volume | Format-Table DriveLetter, FileSystemLabel, FileSystem, Size

# C: 安裝程式已建立好，只要改標籤
Set-Volume -DriveLetter C -NewFileSystemLabel "System"

# D: 看 FileSystem 欄位決定走哪一條
#   已是 NTFS  → 只改名（安全）
Set-Volume -DriveLetter D -NewFileSystemLabel "Data"
#   是 RAW／空白 → 才格式化（會清空，無法復原）
# Format-Volume -DriveLetter D -FileSystem NTFS -NewFileSystemLabel "Data" -Confirm:$false
```

## 3. 加入網域

![首次開機 OOBE：地區選 United States，接著建立本機帳號](/img/wk-15-oobe.png)

Windows 11 內建 Administrator 預設停用，先設密碼並啟用：

```powershell
net user Administrator Skills@2025
net user Administrator /active:yes
```

將網卡改名為附表 A 規定的 `LAN`（WK-01 內為模擬硬體網卡，不要照抄宿主機的 `*Host-Only*` 篩選條件）：

```powershell
Get-NetAdapter | Format-Table ifIndex, Name, InterfaceDescription, MacAddress, Status

# 認「有拿到 192.168.1.190」或 MAC 的那一張，不要用 Host-Only 字樣
Get-NetIPAddress -AddressFamily IPv4 | Format-Table InterfaceAlias, IPAddress

Get-NetAdapter -InterfaceIndex <上面認出來的 ifIndex> | Rename-NetAdapter -NewName "LAN"
```

用 `ipconfig /all` 確認拿到 DHCP 保留位址 `192.168.1.190` 與 DNS `192.168.1.254`（若出現 `169.254.x.x`，先檢查 [DHCP 伺服器](/guide/dhcp)）：

```powershell
ipconfig /all
```

務必**先改名 `WK-01` 並重開，再加入網域**（入網後改名容易留下重複電腦物件）。一般可用圖形介面（**設定 → 系統 → 關於 → 進階系統設定 → 電腦名稱 → 變更 → 網域**）或 `Add-Computer`；實作機實際成功的是以系統管理員權限執行的 WMI + UPN 方式：

```powershell
# 1) 改名後重開
Rename-Computer -NewName "WK-01"
Restart-Computer

# 2) 重開後入網：帳號用 UPN 格式
$cs = Get-WmiObject Win32_ComputerSystem
$cs.JoinDomainOrWorkgroup("ksvs.edu", "Skills@2025", "Administrator@ksvs.edu", $null, 3)
Restart-Computer
```

`ReturnValue=0` 代表成功。重開後登入畫面「Other user」下方會顯示「Sign in to: KSVS」：

![登入畫面：選取「Other user」後下方顯示「Sign in to: KSVS」](/img/wk-29-otheruser-domain.png)

::: warning 實作機 `Add-Computer` 失敗紀錄
實作機以 `Add-Computer` 搭配 `KSVS\Administrator` 入網時，先後出現「系統找不到指定的檔案」與「只允許主要網域控制站」（同組密碼於 Server-01 驗證正確），原因未查明；圖形介面入網亦未實測。改採上方 WMI + UPN 指令後成功。
:::

## 4. 登入驗證

![客體 ipconfig：IPv4 192.168.1.190、遮罩 255.255.255.0、閘道與 DNS 皆為 192.168.1.254](/img/wk-17-ip-190.png)

![入網修復前的 ipconfig /all（主機名仍為 DESKTOP-AQ36S0A）：介面卡 LAN 啟用 DHCP、IP 192.168.1.190](/img/wk-22-ipconfig-all.png)

![反例：早期保留區 MAC 誤填 08-00-27-bf-c4-5f（WK 實際為 08-00-27-ef-ca-5f），當時排除範圍為 .191–.200](/img/wk-18-dhcp-reservation.png)

重開機後，預設以網域管理員登入：

```text
KSVS\Administrator
密碼：Skills@2025
```

驗證一般網域帳號時改用 `KSVS\Teacher01`（`Teacher2025@`）或 `Student01`（`Student2025@`）；實作機已驗證 `Administrator` 與 `Teacher01`（未測 `Student`）。初次登入網域帳號顯示「This might take a few minutes」屬正常建立設定檔過程。

登入後執行四項確認（已以 `Teacher01` 實機驗證）：

```powershell
whoami                        # ksvs\teacher01
hostname                      # WK-01
nltest /sc_query:ksvs.edu     # NERR_Success
ipconfig                      # 192.168.1.190
```

![Teacher01 工作階段驗證：whoami、hostname、nltest 回 NERR_Success、ipconfig 顯示 192.168.1.190](/img/wk-26-domain-session.png)

![開始功能表左下角顯示網域使用者 Teacher01](/img/wk-30-teacher01-desktop.png)

![Teacher01 工作階段以 Invoke-WebRequest 測試 https://www.ksvs.edu 回傳 200 且無憑證錯誤](/img/wk-31-https-200.png)

在伺服器端確認 AD 電腦物件（僅檢查，勿手動修改）：

```powershell
Get-ADComputer -Filter * | Select Name,DistinguishedName
Get-ADComputer WK-01 -Properties sAMAccountName,DNSHostName,Enabled,OperatingSystem | Format-List
```

![Server-01 Get-ADComputer：清單為 SERVER-01 與 WK-01，WK-01 屬性與 DN 正確](/img/wk-28-adcomputer.png)

確認 `Teacher01` 帳號狀態（Enabled True、未鎖定）：

![Server-01 Get-ADUser Teacher01：Enabled True、LockedOut False、位於 OU=Teachers](/img/wk-25-ad-teacher01.png)

::: warning 遇到「工作站信任關係」錯誤
若網域登入出現以下訊息，代表 AD 上找不到對應的電腦帳戶（實作機修復前客體名為 `DESKTOP-AQ36S0A`，AD 中物件被 `Set-ADComputer` 手改為 `wk-xx`，`nltest /sc_verify:ksvs.edu` 回報 `1787 0x6fb ERROR_NO_TRUST_SAM_ACCOUNT`）：

```text
The security database on the server does not have a computer account for this
workstation trust relationship.
```

修復順序：退出網域 → 刪除 AD 舊電腦物件 → 改名 `WK-01` 並重開 → 重新入網 → 重開。不要使用 `Set-ADComputer` 手改電腦物件。

![實測畫面：紅框顯示 workstation trust relationship 錯誤訊息](/img/wk-23-trust-error.png)
:::

## 5. 瀏覽器與小算盤

依 [登入體驗](/guide/logon) 設定關閉首次登入動畫，以及登入自動啟動 Edge（首頁 `https://www.ksvs.edu`）與小算盤。

## 6. 可存取的服務

![WK Edge 開啟 https://www.ksvs.edu（改名與重新入網前拍攝；入網後僅以上方 Invoke-WebRequest 確認回傳 200）：網址列鎖頭正常，顯示競賽四行資訊](/img/wk-24-edge-https.png)

| 服務 | 測試方式 |
| --- | --- |
| DNS | `nslookup www.ksvs.edu` |
| 網站 | 瀏覽 `https://www.ksvs.edu` |
| Linux 站台 | 瀏覽 `https://linux.ksvs.edu`（僅 WK-01 可） |
| DHCP | `ipconfig /all` 顯示 `.190` |
| NTP | `w32tm /query /status` |
| 遠端桌面 | 連 `linux.ksvs.edu:5555` |
| 網域 | `whoami` 顯示 `ksvs\...` |

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| 拿不到 `.190` | 保留區 MAC 不符 | 核對 VirtualBox 網路 → 進階 → MAC |
| 加入網域失敗 | DNS 沒指 Server-01 | 修正 DNS 或 DHCP 選項 006 |
| `Add-Computer` 回「找不到指定的檔案」或「只允許主要網域控制站」 | 實作機未查明 | 實作機改用 WMI 方法加 UPN 帳號成功（見「加入網域」） |
| 網域登入回「工作站信任關係」錯誤 | AD 上沒有對應這台電腦的電腦帳戶 | 退網 → 刪舊電腦物件 → 改名 → 重開 → 重新入網 |
| 開機超慢 | 記憶體不足（宿主機 8 GB） | 降到 2048 MB 並關閉其他 VM |
| 瀏覽 https 有警告 | 未信任根 CA | `gpupdate /force` 後重開機 |
| 憑證主體不符 | 憑證 SAN 沒含 `www.ksvs.edu` | 重新簽發憑證 |

::: tip 8 GB 宿主機的記憶體分配
安裝階段可先裝完一台關機再裝另一台（各配 2 GB）；但最後整體驗證時兩台須同時開機（WK 要連 Linux 的 HTTPS 與 NTP），屆時關閉宿主機上其他程式。
:::

## 對應評分

> **第 4 項**：虛擬機名稱、磁碟容量（C 70 GB／D 30 GB）、標籤與位置正確。
> **第 5、7 項**：加入網域、可 AD 登入、取得保留位址 `.190`。
