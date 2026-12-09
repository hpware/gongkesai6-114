# WK-01（Windows 11）

::: info 本章對應
- 第 4 項：VirtualBox 虛擬機 `WK-01`、磁碟 100 GB（C: 70 GB、D: 30 GB）、建置於 `D:\VMachine`
- 第 5 項：加入 `ksvs.edu`，以 AD 帳號登入
- 第 7 項：由 DHCP 取得 `192.168.1.190`
:::

## 1. 建立虛擬機

| 設定 | 值 |
| --- | --- |
| 名稱 | `WK-01` |
| 類型／版本 | Microsoft Windows / Windows 11 (64-bit) |
| 記憶體 | 4096 MB（宿主機僅 8 GB 時可調降為 2048–3072 MB） |
| 硬碟 | 100 GB |
| 存放位置 | `D:\VMachine\WK-01\` |
| 網路 | **僅限主機（Host-Only）**，選 `VirtualBox Host-Only Ethernet Adapter`（LAN 側，向 Server-01 取得 DHCP） |

![VM 設定核對：4096 MB、2 vCPU、EFI、SATA+IDE、NIC1 為 host-only](/img/wk-03-vm-config.png)

![實作機加裝 TPM（非題目要求）：WK-01.vbox 內的 `<TrustedPlatformModule type="v2_0">`](/img/wk-04-tpm-config.png)

![`showvminfo` 核對：紅框為 SATA Port 0（系統碟）、IDE Port 1（光碟）與 NIC 1（Host-Only，MAC 080027EFCA5F）](/img/wk-05-storage-attach.png)

::: tip EFI、TPM 與 Secure Boot 不是題目要求
不必為了競賽啟用 EFI、Secure Boot 或 TPM 2.0。實作機是開啟 EFI（未開 Secure Boot）安裝的，以下磁碟分割以此為準。

若安裝程式因硬體檢查受阻，可用下列登錄值略過（實作機未實測此方式）：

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

實測：用 `VBoxManage startvm` 啟動後才開始按鍵，錯過了這個提示，客體停在 `No bootable option or device was found`；選 **機器 → 重設** 後連續按空白鍵即進入「Windows Setup」語言頁。

![Windows 11 安裝程式首頁：按 Install now](/img/wk-07-install-now.png)

![版本清單：選取 Windows 11 Pro](/img/wk-09-edition-pro.png)

題目指定總容量 100 GB（C: 70 GB、D: 30 GB），磁碟管理標籤為 `System(C:)` 與 `Data(D:)`（注意與宿主機的 `VMachine` 不同）。

在「您要在何處安裝 Windows？」畫面：

1. **新增** → 輸入 `71680`（MB）→ **套用**（70 GB）。
2. 選取剩下的未配置空間 → **新增** → **套用**（約 30 GB）。
3. 選取 70 GB 分割 → **下一步**。

![分割完成：100 MB EFI、16 MB MSR、70 GB（System）、29.9 GB（Data）](/img/wk-12-partitions.png)

::: tip 圖形介面實測（2026-12-08，Windows 11 Pro，Win11_English_x64v1.iso）
全新 100 GB 硬碟（顯示「Drive 0 Unallocated Space 100.0 GB」）依上述步驟操作，結果與上圖相同：Partition 1 100.0 MB（System）、Partition 2 16.0 MB（MSR）、Partition 3 69.9 GB（Primary）、Partition 4 30.0 GB（Primary）。要注意的細節：

- 「新增」後「大小」欄預設為 `102399`，先全選再輸入 `71680`；在這個欄位按 `Enter` **不會**套用，要按旁邊的 **套用（Apply）** 按鈕。
- 按「套用」會跳出「Windows 可能會為系統檔案建立額外的磁碟分割區」提示，按 **OK**。
- 剩下的 30.0 GB 未配置空間再「新增」一次，大小欄預設 `30718`，直接套用即可。
- 選到 30 GB 的 Partition 4 時，視窗下方會出現「系統磁碟機需要 52 GB 以上」的警告，**這是提醒不是錯誤**；改選 70 GB 的 Partition 3 後即可按「下一步」。
- 若先前安裝中斷過，磁碟上可能留有舊的分割區；逐一選取並按 **刪除** 回到單一「未配置空間」再開始。
:::

在遠端主控台下，若 GUI 的「大小」欄位無法正常輸入，按 `Shift + F10` 改用 `diskpart`（本次圖形介面可正常輸入，`diskpart` 這段**未實測**）。先輸入下面第一條進入 `diskpart`，之後每一條都在 `DISKPART>` 提示字元後輸入，一次一條：

```cmd
diskpart
```

```cmd
list disk
```

```cmd
select disk 0
```

```cmd
create partition efi size=100
```

```cmd
format quick fs=fat32 label="System"
```

```cmd
create partition msr size=16
```

```cmd
create partition primary size=71680
```

```cmd
format quick fs=ntfs label="System"
```

```cmd
assign letter=C
```

```cmd
create partition primary
```

```cmd
format quick fs=ntfs label="Data"
```

```cmd
assign letter=D
```

```cmd
exit
```

![diskpart 執行結果：四個分割建立並命名完成](/img/wk-13-diskpart.png)

裝完後在 PowerShell 確認標籤（`Format-Volume` 另外獨立成一段，僅在 `Get-Volume` 顯示 D: 為 RAW 時才執行一次）：

先看清楚每個磁碟機的狀態，再決定要不要格式化：

```powershell
Get-Volume | Format-Table DriveLetter, FileSystemLabel, FileSystem, Size
```

C: 安裝程式已建立好，只要改標籤：

```powershell
Set-Volume -DriveLetter C -NewFileSystemLabel "System"
```

D: 看 FileSystem 欄位決定走哪一條。已是 NTFS → 只改名（安全）：

```powershell
Set-Volume -DriveLetter D -NewFileSystemLabel "Data"
```

是 RAW／空白 → 才格式化（**會清空，無法復原**）；只有 `Get-Volume` 顯示 D: 為 RAW 時才執行這一行：

```powershell
Format-Volume -DriveLetter D -FileSystem NTFS -NewFileSystemLabel "Data" -Confirm:$false
```

::: warning 實測：裝完後的磁碟狀態和上面的假設不同（2026-12-08）
`Get-Partition` 看到的是五個分割：1 System（100 MB）、2 Reserved（16 MB）、3 `C:`（69.9 GB）、**4 Recovery（633 MB，安裝程式自動多建的）**、5 Basic（30 GB，**沒有磁碟機代號、也沒有檔案系統**）。同時 `D:` 被 Windows 安裝光碟（UDF，標籤 `CCCOMA_X64FRE_EN-US_DV9`）佔用。

- `Set-Volume -DriveLetter C -NewFileSystemLabel "System"` 成功。
- `Set-Volume -DriveLetter D -NewFileSystemLabel "Data"` 失敗，回 `Set-Volume : Invalid Parameter`（因為 `D:` 是光碟，不是那個 30 GB 分割）。

實測可行的做法：先把光碟機代號讓出來，再格式化第 5 個分割並指定為 `D:`（`Format-Volume` 會清空該分割，這個分割本來就是空的）：

```powershell
$v = Get-CimInstance Win32_Volume -Filter "DriveLetter='D:'"
```

```powershell
Set-CimInstance -InputObject $v -Property @{DriveLetter='Z:'}
```

```powershell
Get-Partition -DiskNumber 0 -PartitionNumber 5 | Format-Volume -FileSystem NTFS -NewFileSystemLabel Data -Confirm:$false
```

```powershell
Set-Partition -DiskNumber 0 -PartitionNumber 5 -NewDriveLetter D
```

```powershell
Get-Volume | Format-Table DriveLetter, FileSystemLabel, FileSystem, Size
```

結果：`D` = `Data`（NTFS，約 32.2 GB 顯示容量）、`C` = `System`（NTFS）、光碟移到 `Z:`。若你的磁碟分割編號不同，請先用 `Get-Partition` 確認「沒有代號的 30 GB 分割」是第幾號。
:::

## 3. 加入網域

![首次開機 OOBE：地區選 United States，接著建立本機帳號](/img/wk-15-oobe.png)

實測 OOBE 流程（本輪）：地區 United States → 鍵盤 US → 第二鍵盤略過 → 網路頁已顯示 `ksvs.edu`（「No Internet」，代表已向 DHCP 取得位址與網域尾碼，但 WK-01 沒有對外網路）→ 選 **I don't have internet** → **Continue with limited set up** → 輸入本機使用者名稱（本輪用 `WKUSER`）與密碼 → 三題安全性問題任意填 → 隱私設定頁（本輪用鍵盤 Tab 移到最下方的 **Accept** 再按 Enter）→ 桌面。第一次登入畫面會停在「This might take a few minutes / Don't turn off your PC」。

Windows 11 內建的 Administrator 預設為停用狀態，請先設定密碼並啟用：

```powershell
net user Administrator Skills@2025
```

```powershell
net user Administrator /active:yes
```

實測：兩個指令都回「The command completed successfully.」，`net user Administrator` 顯示 `Account active  Yes`；重新開機後登入畫面出現 `Administrator` 與 `WKUSER` 兩個本機帳號。

將網卡改名為附表 A 規定的 `LAN`（WK-01 內為模擬硬體網卡，不要照抄宿主機的 `*Host-Only*` 篩選條件）：

```powershell
Get-NetAdapter | Format-Table ifIndex, Name, InterfaceDescription, MacAddress, Status
```

認「有拿到 192.168.1.190」或 MAC 的那一張，不要用 Host-Only 字樣：

```powershell
Get-NetIPAddress -AddressFamily IPv4 | Format-Table InterfaceAlias, IPAddress
```

```powershell
Get-NetAdapter -InterfaceIndex <上面認出來的 ifIndex> | Rename-NetAdapter -NewName "LAN"
```

實測：本輪 WK-01 的網卡名稱為 `Ethernet`、`ifIndex` 6、`Intel(R) PRO/1000 MT Desktop Adapter`、MAC `08-00-27-1F-7D-AB`；`Rename-NetAdapter` 成功。

以 `ipconfig /all` 確認已取得 DHCP 保留位址 `192.168.1.190` 與 DNS `192.168.1.254`（若出現 `169.254.x.x`，請先檢查 [DHCP 伺服器](/guide/dhcp)）：

```powershell
ipconfig /all
```

::: warning 實測：第一次租用拿到 `192.168.1.160`，不是 `.190`
WK-01 剛建好時，Server-01 的保留區綁的不是這張網卡的 MAC，所以第一次取得的是動態範圍的 `192.168.1.160`（這正是常見問題表的「保留區 MAC 不符」）。重新建立的虛擬機 MAC 會變，請先用 `Get-NetAdapter | Format-Table Name, MacAddress` 取得 MAC，確認 Server-01 的保留區（[DHCP 伺服器](/guide/dhcp) 第 3 節）綁的是同一個後，在 WK-01 執行：

```cmd
ipconfig /release
```

```cmd
ipconfig /renew
```

實測 `/renew` 後立即取得 `IPv4 192.168.1.190`、遮罩 `255.255.255.0`、預設閘道與 DNS 伺服器 `192.168.1.254`、DHCP 伺服器 `192.168.1.254`（租用 8 天）。加入網域後 Server-01 的保留區名稱會自動變成 `WK-01.ksvs.edu`，租用狀態為 `ActiveReservation`。
:::

務必**先改名為 `WK-01` 並重開機，再加入網域**（加入網域後再改名容易留下重複的電腦物件）。

### 3.1 改名

```powershell
Rename-Computer -NewName "WK-01"
```

```powershell
Restart-Computer
```

實測：重開機後 `sysdm.cpl` 的「Full computer name」為 `WK-01`、「Workgroup」為 `WORKGROUP`。

### 3.2 方法 A：圖形介面（實測成功）

在 WK-01 以本機帳號登入，`Win + R` 輸入 `sysdm.cpl` → **Computer Name** 頁 → **Change…**：

1. 先選 **Domain** 選項，在下方輸入框輸入 `ksvs.edu` → **OK**。
2. 跳出帳密視窗時輸入 `KSVS\Administrator` 與 `Skills@2025` → **OK**。
3. 出現「Welcome to the ksvs.edu domain.」→ **OK** → 「You must restart your computer to apply these changes」→ **OK** → **Close** → **Restart Now**。

實測重開機後 `sysdm.cpl` 顯示 Full computer name `WK-01.ksvs.edu`、Domain `ksvs.edu`；Server-01 的 `Get-ADComputer WK-01` 顯示 `CN=WK-01,CN=Computers,DC=ksvs,DC=edu`、Enabled `True`、OS `Windows 11 Pro`。

### 3.3 方法 B：`Add-Computer`（實測成功）

需要先以本機系統管理員身分開 PowerShell。若該電腦已加入過網域，先退出再重開機（實測 `Remove-Computer` 回 `HasSucceeded True`，Server-01 上的 AD 電腦物件**保留**，重新加入時沿用同一個物件、沒有產生重複物件）：

```powershell
$p = ConvertTo-SecureString "Skills@2025" -AsPlainText -Force
```

```powershell
$c = New-Object System.Management.Automation.PSCredential("KSVS\Administrator", $p)
```

已加入過的才需要：退出網域，重開機：

```powershell
Remove-Computer -UnjoinDomainCredential $c -WorkgroupName WORKGROUP -Force -PassThru -Verbose
```

```powershell
Restart-Computer
```

加入網域：

```powershell
Add-Computer -DomainName ksvs.edu -Credential $c -Verbose
```

```powershell
Restart-Computer
```

實測 `Add-Computer` 印出 `VERBOSE: Performing the operation "Join in domain 'ksvs.edu'" on target "WK-01".` 與 `WARNING: The changes will take effect after you restart the computer WK-01.`，沒有錯誤；Server-01 的電腦物件 `whenCreated` 仍是第一次加入的時間（沿用），Enabled `True`。

### 3.4 方法 C：WMI 搭配 UPN（前次實作機成功；本輪未重測）

步驟 1：改名後重開：

```powershell
Rename-Computer -NewName "WK-01"
```

```powershell
Restart-Computer
```

步驟 2：重開後入網：帳號用 UPN 格式：

```powershell
$cs = Get-WmiObject Win32_ComputerSystem
```

```powershell
$cs.JoinDomainOrWorkgroup("ksvs.edu", "Skills@2025", "Administrator@ksvs.edu", $null, 3)
```

```powershell
Restart-Computer
```

`ReturnValue=0` 代表成功。重開後登入畫面「Other user」下方會顯示「Sign in to: KSVS」：

![登入畫面：選取「Other user」後下方顯示「Sign in to: KSVS」](/img/wk-29-otheruser-domain.png)

::: warning 前次實作機的 `Add-Computer` 失敗紀錄（本輪未重現）
前次實作機以 `Add-Computer` 搭配 `KSVS\Administrator` 加入網域時，先後出現「系統找不到指定的檔案」與「只允許主要網域控制站」（同組密碼於 Server-01 驗證正確），原因未查明。本輪在全新安裝的 WK-01 上，圖形介面與 `Add-Computer`（`PSCredential` 寫法）都一次成功，沒有出現這兩個錯誤；若你遇到，再改用方法 C。
:::

## 4. 登入驗證

![客體 ipconfig：IPv4 192.168.1.190、遮罩 255.255.255.0、閘道與 DNS 皆為 192.168.1.254](/img/wk-17-ip-190.png)

![修復網域連線前的 ipconfig /all（主機名稱仍為 DESKTOP-AQ36S0A）：介面卡 LAN 啟用 DHCP、IP 192.168.1.190](/img/wk-22-ipconfig-all.png)

![反例：早期保留區 MAC 誤填 08-00-27-bf-c4-5f（WK 實際為 08-00-27-ef-ca-5f），當時排除範圍為 .191–.200](/img/wk-18-dhcp-reservation.png)

重開機後，預設以網域管理員登入：

```text
KSVS\Administrator
密碼：Skills@2025
```

驗證一般網域帳號時改用 `KSVS\Teacher01`（`Teacher2025@`）或 `KSVS\Student02`（`Student2025@`）。注意：執行過 `RemoveID.ps1` 之後單數編號的學生帳號已被刪除（實測 `Student01` 不存在、剩 50 個 `Student*`），所以請用 `Student02`。本輪實測已驗證 `Administrator`、`Teacher01`、`Student02` 都能在 WK-01 登入。

登入畫面要選左下角 **Other user**，輸入 `KSVS\Administrator`，輸入框下方會顯示「Sign in to: KSVS」；之後重開機，登入畫面會記住上一個登入的使用者。初次登入網域帳號顯示「This might take a few minutes」屬正常建立設定檔過程（`Administrator` 約 1.5 分鐘進到桌面）；套用 [登入設定](/guide/logon) 的原則後，新帳號第一次登入只出現「Preparing Windows」轉圈，約 40 秒內進到桌面。

登入後系統時區預設是 `Pacific Standard Time`（時鐘顯示 6:42 PM / 12/7，實際為 10:42 AM / 12/8）；用下面指令改為台北時區（實測回 `Taipei Standard Time`，時鐘變為 11:06 AM / 12/8）：

```powershell
tzutil /s "Taipei Standard Time"
```

```powershell
tzutil /g
```

登入後執行四項確認（已以 `Teacher01` 實機驗證）：

```powershell
whoami
```

預期輸出：`ksvs\teacher01`

```powershell
hostname
```

預期輸出：`WK-01`

```powershell
nltest /sc_query:ksvs.edu
```

預期輸出：`NERR_Success`

```powershell
ipconfig
```

預期輸出：`192.168.1.190`

![Teacher01 工作階段驗證：whoami、hostname、nltest 回 NERR_Success、ipconfig 顯示 192.168.1.190](/img/wk-26-domain-session.png)

![開始功能表左下角顯示網域使用者 Teacher01](/img/wk-30-teacher01-desktop.png)

![Teacher01 工作階段以 Invoke-WebRequest 測試 https://www.ksvs.edu 回傳 200 且無憑證錯誤](/img/wk-31-https-200.png)

### 根 CA 信任與群組原則（本輪實測）

加入網域並第一次以 `KSVS\Administrator` 登入後，**還沒執行 `gpupdate`**，直接檢查：

```powershell
Get-ChildItem Cert:\LocalMachine\Root | Where-Object Subject -like "*KSVS*" | Format-List Subject, Thumbprint, NotAfter
```

```powershell
(Invoke-WebRequest https://www.ksvs.edu -UseBasicParsing).StatusCode
```

```powershell
nslookup www.ksvs.edu
```

結果：受信任的根憑證存放區已有 `CN=KSVS-Root-CA, DC=ksvs, DC=edu`（有效至 2031-12-06，沒有手動匯入）；`https://www.ksvs.edu` 回 `200`，沒有憑證錯誤；`nslookup` 會先印 `DNS request timed out` 與 `Server: UnKnown`（原因未查，推測是 `192.168.1.254` 沒有反向解析記錄），之後仍解出 `www.ksvs.edu` = `192.168.1.254`。

接著執行 `gpupdate /force`，回報 `Computer Policy update has completed successfully.` 與 `User Policy update has completed successfully.`。Server-01 上實測只有 `Default Domain Policy` 與 `Default Domain Controllers Policy` 兩個 GPO；根憑證是企業根 CA 隨網域自動派送，不需要另外建立 GPO（FAQ 的「`gpupdate /force` 後重開機」在本輪沒有遇到需要的情況，未重現）。

「關閉初次登入動畫」與「登入自動啟動 Edge／小算盤」的實測結果見 [登入設定](/guide/logon) 的「實測紀錄」；以 `KSVS\Student02` 第一次登入時，Edge 自動開啟 `https://www.ksvs.edu`（頁面顯示學校名稱、科別名稱、崗位號碼、選手姓名四行）、小算盤自動開啟；重開機後以 `KSVS\Administrator` 登入同樣自動開啟。

在伺服器端確認 AD 電腦物件（僅檢查，勿手動修改）：

```powershell
Get-ADComputer -Filter * | Select Name,DistinguishedName
```

```powershell
Get-ADComputer WK-01 -Properties sAMAccountName,DNSHostName,Enabled,OperatingSystem | Format-List
```

![Server-01 Get-ADComputer：清單為 SERVER-01 與 WK-01，WK-01 屬性與 DN 正確](/img/wk-28-adcomputer.png)

確認 `Teacher01` 帳號狀態（Enabled True、未鎖定）：

![Server-01 Get-ADUser Teacher01：Enabled True、LockedOut False、位於 OU=Teachers](/img/wk-25-ad-teacher01.png)

::: warning 遇到「工作站信任關係」錯誤
若網域登入出現以下訊息，代表 AD 上找不到對應的電腦帳戶（實作機修復前客體機名稱為 `DESKTOP-AQ36S0A`，AD 中物件遭 `Set-ADComputer` 手動改為 `wk-xx`，`nltest /sc_verify:ksvs.edu` 回報 `1787 0x6fb ERROR_NO_TRUST_SAM_ACCOUNT`）：

```text
The security database on the server does not have a computer account for this
workstation trust relationship.
```

修復順序：退出網域 → 刪除 AD 舊電腦物件 → 改名為 `WK-01` 並重開機 → 重新加入網域 → 重開機。請勿使用 `Set-ADComputer` 手動修改電腦物件。

![實測畫面：紅框顯示 workstation trust relationship 錯誤訊息](/img/wk-23-trust-error.png)
:::

## 5. 瀏覽器與小算盤

依 [登入設定、開機自動啟動與 NTP 校時](/guide/logon) 設定關閉初次登入動畫，以及登入後自動啟動 Edge（首頁 `https://www.ksvs.edu`）與小算盤。

## 6. 可存取的服務

![WK-01 Edge 開啟 https://www.ksvs.edu（改名與重新加入網域前拍攝；加入網域後僅以上方 Invoke-WebRequest 確認回傳 200）：網址列鎖頭正常，顯示競賽四行資訊](/img/wk-24-edge-https.png)

| 服務 | 測試方式 |
| --- | --- |
| DNS | `nslookup www.ksvs.edu`（已實測，`nslookup linux.ksvs.edu`、`time.ksvs.edu` 解得 `120.118.1.100`） |
| 網站 | 瀏覽 `https://www.ksvs.edu`（已實測，`Invoke-WebRequest` 回 200，Edge 開啟顯示四行資訊） |
| Linux 站台 | 瀏覽 `https://linux.ksvs.edu`（僅限 WK-01 存取）——**未實測**：需 WK-01 與 Linux-01 同時開機 |
| DHCP | `ipconfig /all` 顯示 `.190`（已實測，需保留區 MAC 正確） |
| NTP | `w32tm /query /status`（已實測：網域成員預設來源為 `Server-01.ksvs.edu`、階層 2；改指 `time.ksvs.edu` 見 [登入設定](/guide/logon)，**未在 WK-01 上實測**） |
| 遠端桌面 | 連 `linux.ksvs.edu:5555`（已從 Server-01 實測，WK-01 本身未連） |
| 網域 | `whoami` 顯示 `ksvs\...`（已實測） |

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| 拿不到 `.190`（實測拿到 `.160`） | 保留區 MAC 不符（重建的虛擬機 MAC 會變） | 核對 VirtualBox 網路 → 進階 → MAC 與 Server-01 保留區，修正後 `ipconfig /release` 再 `/renew` |
| `Set-Volume -DriveLetter D` 回 `Invalid Parameter` | `D:` 是 Windows 安裝光碟，30 GB 分割沒有代號 | 見「磁碟分割與標籤」的實測做法 |
| 加入網域失敗 | DNS 未指向 Server-01 | 修正 DNS 或 DHCP 選項 006 |
| `Add-Computer` 回傳「找不到指定的檔案」或「只允許主要網域控制站」 | 前次實作機原因未查明，本輪未重現 | 改用圖形介面（3.2）或 WMI 搭配 UPN（3.4） |
| 網域登入回傳「工作站信任關係」錯誤 | AD 上沒有對應此電腦的電腦帳戶 | 退出網域 → 刪除舊電腦物件 → 改名 → 重開機 → 重新加入網域 |
| 開機很慢 | 記憶體不足（宿主機 8 GB） | 調降至 2048 MB 並關閉其他虛擬機 |
| 瀏覽 HTTPS 出現警告 | 尚未信任根 CA | 執行 `gpupdate /force` 後重開機（本輪加入網域後根 CA 已在信任區，未需此步） |
| 時鐘差 8 小時 | 時區預設 `Pacific Standard Time` | `tzutil /s "Taipei Standard Time"` |
| 憑證主體不符 | 憑證 SAN 未包含 `www.ksvs.edu` | 重新簽發憑證 |

::: tip 8 GB 宿主機的記憶體分配
安裝階段可先裝完一台關機後再裝另一台（各配置 2 GB）；最後整體驗證時兩台須同時開機（WK-01 需連線至 Linux-01 的 HTTPS 與 NTP），屆時請關閉宿主機上的其他程式。
:::

## 實測範圍摘要（2026-12-08）

**已實測**（全新建立的 WK-01，Win11_English_x64v1.iso，實體流程皆在 VirtualBox 內操作；證據截圖存於工作機，不在本站）：

- 從安裝光碟安裝 Windows 11 Pro（EFI、無 TPM，未使用 `LabConfig` 機碼）；圖形介面分割 70 GB／30 GB，OOBE 本機帳號。
- 磁碟標籤：`C:` 改名 `System`；`D:` 被光碟佔用的情況與可行做法（見上）。
- 啟用 `Administrator`、網卡改名 `LAN`、取得 DHCP 租用（先 `.160`，保留區 MAC 對上後 `.190`）。
- 改名 `WK-01`；圖形介面加入網域；`Remove-Computer` 退出；`Add-Computer` 加入；AD 電腦物件沿用同一個。
- `KSVS\Administrator`、`KSVS\Teacher01`、`KSVS\Student02` 登入；`whoami`、`hostname`、`nltest /sc_query:ksvs.edu`（`NERR_Success`）、`ipconfig`。
- 根 CA 已在受信任存放區、`https://www.ksvs.edu` 回 200、`gpupdate /force` 成功。
- 重開機後：網域、`.190`、時區、根 CA、C／D 標籤皆保留；Edge 與小算盤自動啟動。

**未實測**：

- 虛擬機建立精靈（本輪沿用既有的空 WK-01）、`diskpart` 分割流程、`LabConfig` 略過硬體檢查。
- WK-01 → `https://linux.ksvs.edu` 回 200（需同時開兩台虛擬機）、WK-01 以 `mstsc` 連 `linux.ksvs.edu:5555`、WK-01 改指 `time.ksvs.edu` 校時。
- WMI 搭配 UPN 的加入網域指令（本輪改以圖形介面與 `Add-Computer` 驗證）；「工作站信任關係」錯誤的重現與修復順序。
- 實體機或其他網卡名稱、`Student01`（已被 `RemoveID.ps1` 刪除，改測 `Student02`）。

## 對應評分

> **第 4 項**：虛擬機名稱、磁碟容量（C 70 GB／D 30 GB）、標籤與位置正確。
> **第 5、7 項**：加入網域、可 AD 登入、取得保留位址 `.190`。
