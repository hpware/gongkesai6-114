# VirtualBox 建置虛擬機

::: info 本章對應
第 4 項：VirtualBox 安裝、`Linux-01` 與 `WK-01` 兩部虛擬機、磁碟容量、**全部建置於 `VMachine(D:)`**。
:::

::: tip 圖中的 `XX` 是崗位號碼
本章多數截圖取自以 `Linux-XX`、`WK-XX` 命名的實作機，新增精靈截圖則填 `-01`。實作時請代入自己的崗位號碼（01 號為 `Linux-01`／`WK-01`）。
:::

## 0. 先改預設存放位置（最重要）

第 4 項要求所有虛擬機皆建置於 `VMachine(D:)`。請先變更預設路徑（原為 `C:\Users\<使用者>\VirtualBox VMs`），避免事後搬移出錯。

::: warning 先確認 `D:\VMachine` 資料夾存在
全新安裝的 Server-01 上 **`D:\VMachine` 不一定存在**（重裝後 D: 只有 `$RECYCLE.BIN` 與
`System Volume Information`）。實測把「預設機器資料夾」指向一個不存在的路徑時，
VirtualBox **不會報錯**（`setproperty machinefolder` 回傳成功），要到建立第一台虛擬機
才失敗。請先在檔案總管建立 `D:\VMachine`，或先執行：

```powershell
New-Item -ItemType Directory -Path "D:\VMachine" -Force
```
:::

**檔案 → 偏好設定 → 一般 → 預設機器資料夾** 改為：

```text
D:\VMachine
```

![偏好設定 → 一般：紅框「預設機器資料夾(M)」設為 `D:\VMachine`](/img/virtualbox-06-prefs-folder.png)

用指令確認：

```powershell
& "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" list systemproperties | Select-String "machine folder"
```

## 1. 安裝 VirtualBox

::: danger 先裝 Visual C++ 2019 x64
VirtualBox 7.x 需要 Microsoft Visual C++ 2019 可轉散發套件 (x64)，缺少時安裝程式會直接中止。先檢查是否已安裝：

先確認是否已安裝：

```powershell
Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64" -ErrorAction SilentlyContinue | Select-Object Version, Installed
```

未安裝時請下載 `VC_redist.x64.exe`（`aka.ms/vs/17/release/vc_redist.x64.exe`）並執行背景安裝：

```powershell
.\VC_redist.x64.exe /install /quiet /norestart
```
:::

1. 執行 `VirtualBox-7.x.x-Win.exe`，元件維持預設按 **Next**。歡迎頁之後有一頁授權條款，要選「我接受」才能按下一步；繁體中文介面按鈕文字為「下一步(N)」「安裝(I)」等，與英文截圖位置相同。
2. 出現「Warning: Network Interfaces」提示時按 **Yes**（安裝期間網路會短暫中斷）。
3. 完成後按 **完成**，不需重新開機。

::: tip 安裝過程會多出兩個精靈沒提到的視窗（7.2.22 實測）
- **「缺少相依項」**：預設元件含 `VirtualBox Python Support`，未安裝 Python 核心包與
  `win32api` 時會跳出這個視窗。按 **是** 繼續安裝 VirtualBox；安裝程式不會替你裝 Python，只是 Python 綁定無法使用（本指南的步驟都用不到）。按 **否** 不會略過，只會跳出「確定要取消安裝嗎？」（2026-12-12 實測：在確認框選否會回到本頁，再按否又回到確認框）。這個視窗出現在網路中斷警告之後。
- **「自訂安裝 → 您要安裝的功能／捷徑」**：可勾選加入功能表、建立捷徑、註冊 `.ova`。

安裝程式介面在繁體中文版 Windows 上會是**中文**（標題「Oracle VirtualBox 7.2.22
安裝程式」），與本章英文截圖為同一批頁面，按鈕位置相同。
:::

![安裝歡迎頁：紅框按「下一步」](/img/virtualbox-07-install-welcome.png)

![自訂安裝頁：維持預設功能清單，按「下一步」](/img/virtualbox-25-install-custom.png)

![網路中斷連線警告：紅框按「是」繼續](/img/virtualbox-08-install-netwarn.png)

![安裝完成頁：紅框按「完成」](/img/virtualbox-09-install-done.png)

試題未要求安裝 Extension Pack，現場未提供時不需另外安裝。確認版本：

```powershell
& "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" --version
```

## 2. 建立 Linux-01（Fedora，50 GB）

### 圖形介面

**機器 → 新增**，依下表填寫（硬碟大小設 `50.00 GB`、檔案類型選 VDI、動態配置）：

| 欄位 | 值 |
| --- | --- |
| 名稱 | `Linux-01` |
| 資料夾 | `D:\VMachine\Linux-01`（確認不是 C:） |
| 開機媒體 | 依手邊媒體選擇 ISO 或宿主機光碟機（見下方「掛載安裝媒體」） |
| 類型 | Linux |
| 版本 | Fedora (64-bit) |
| 記憶體 | 2048 MB |
| 處理器 | 1–2 |
| 硬碟 | 50 GB（立即建立虛擬硬碟） |

![新增 VM 名稱頁：Linux-01、資料夾 D:\VMachine、類型 Linux、版本 Fedora (64-bit)](/img/virtualbox-10-newvm-linux-name.png)

![記憶體與 CPU 頁：2048 MB、1 顆 CPU](/img/virtualbox-11-newvm-linux-mem.png)

![硬碟頁：50 GB VDI 動態配置，路徑 D:\VMachine\Linux-01\Linux-01.vdi](/img/virtualbox-12-newvm-linux-disk.png)

建立後進 **設定** 調整：

| 頁籤 | 設定 |
| --- | --- |
| 系統 → 主機板 | 晶片組 PIIX3、勾選 IO APIC |
| 系統 → 處理器 | 1–2 vCPU，除「啟用巢狀分頁」外，其他選項維持預設即可 |
| 顯示 → 螢幕 | 視訊記憶體 128 MB、圖形控制器 VMSVGA（實作機例外見下圖說明） |
| 網路 → 介面卡 1 | 附加到 **橋接介面卡**，選擇接 WAN（`120.118.1.0/24`）的實體網卡 |

![設定 → 系統 → 主機板：PIIX3、TPM 無、勾選硬體時鐘以 UTC；圖中記憶體 4096 MB（實作機從 2048 MB 調高後安裝程式才不卡住）](/img/virtualbox-18-system-board.png)

![設定 → 顯示 → 螢幕：視訊記憶體 128 MB、圖形控制器 VBoxVGA；下方「偵測到無效設定」原因未查明](/img/virtualbox-16-display.png)

實作機上 Fedora 43 Live 未裝 Guest Additions 時，選 `VMSVGA` 會造成 `gnome-shell` 反覆重啟，改為 `VBoxVGA` 後穩定；上圖下方的「偵測到無效設定」提示未查明原因。

![設定 → 網路 → 介面卡 1：橋接介面卡，選取 Intel 82574L](/img/virtualbox-17-net-bridged.png)

![設定 → 儲存裝置：SATA 下的 Linux-XX.vdi，IDE 掛載主機磁碟機 [E:]](/img/virtualbox-19-storage.png)

宿主機只有 8 GB 記憶體時，Linux-01 建議給 2048 MB；安裝階段一次開一台，跨機驗證（WK 連 Linux HTTPS 與 NTP）時兩台須同時開機，屆時先關閉其他程式。

### 使用指令建立

```powershell
$vbm = "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
```

```powershell
& $vbm createvm --name "Linux-01" --ostype Fedora_64 --basefolder "D:\VMachine" --register
```

```powershell
& $vbm modifyvm "Linux-01" --memory 2048 --cpus 2 --vram 128 --graphicscontroller vmsvga --nic1 bridged --bridgeadapter1 "請填入接 WAN 的網卡名稱"
```

```powershell
& $vbm createmedium disk --filename "D:\VMachine\Linux-01\Linux-01.vdi" --size 51200 --format VDI --variant Standard
```

```powershell
& $vbm storagectl "Linux-01" --name "SATA" --add sata --controller IntelAhci --portcount 2
```

```powershell
& $vbm storageattach "Linux-01" --storagectl "SATA" --port 0 --device 0 --type hdd --medium "D:\VMachine\Linux-01\Linux-01.vdi"
```

`--size` 單位為 MB（50 GB = `51200`）；`--bridgeadapter1` 須指定接 WAN 的網卡名稱（可用 `VBoxManage list bridgedifs` 查詢）。在巢狀虛擬化（例如 Proxmox 虛擬機內）且磁碟很慢時，Fedora 安裝可能長時間停在「Installing software」不動：2026-12-12 實測宿主寫入只有約 0.2 MB/s，用 `vmsvga` 停在 2% 約 50 分鐘，改 `vboxvga` 重裝也停在 12% 超過一小時，兩次都沒裝完。先前在同一台、磁碟正常時用 `vmsvga` 約 15 分鐘就裝好，所以主因應是磁碟太慢，不是顯示控制器；`--graphicscontroller vboxvga` 可以試，但沒有證實能解決。

::: tip 紅字 `NativeCommandError` 是正常的
`VBoxManage` 會把進度 `0%...10%...90%...100%` 寫到 stderr，PowerShell 5.1 可能因此印出一段
紅字 `NativeCommandError`（2026-12-12 實測 `createmedium` 只印出進度與 `Medium created`、沒有紅字，兩種輸出都算成功）。最後的 `$LASTEXITCODE` 是 0，
`Medium created` 也會正常出現，代表成功，不必重跑。若出現的是 `Invalid command` 之類的指令錯誤，那才是真的失敗，請先檢查有沒有打錯。
:::

### 掛載安裝媒體

| 安裝媒體類型 | 掛載方式 | 說明 |
| --- | --- | --- |
| ISO 檔（最常見） | `--medium "D:\iso\Fedora-Workstation-Live-43.iso"` | 一般情況直接指定 ISO |
| 實體光碟在光碟機裡 | `--medium host:E:` | 先用 `Get-Volume` 確認代號 |
| USB 隨身碟 | VirtualBox → 設定 → USB → 加入裝置 | 需 Extension Pack 才支援 USB 2.0/3.0 |

掛載 ISO 檔：

先把 IDE 控制器建起來（前面只建了 SATA），否則 storageattach 會說找不到控制器：

```powershell
& $vbm storagectl "Linux-01" --name "IDE" --add ide
```

```powershell
& $vbm storageattach "Linux-01" --storagectl "IDE" --port 0 --device 0 --type dvddrive --medium "D:\iso\Fedora-Workstation-Live-43.iso"
```

若本機是虛擬機且安裝媒體由上層直接掛為 CD-ROM 代號（看不到 `.iso` 檔），改用 `host:<代號>:`（掛載前先用 `Get-Volume` 確認代號；退出或換片時將 `--medium` 設為 `none`）：

```powershell
& $vbm storagectl "Linux-01" --name "IDE" --add ide
```

```powershell
& $vbm storageattach "Linux-01" --storagectl "IDE" --port 0 --device 0 --type dvddrive --medium host:E:
```

## 3. 建立 WK-01（Windows 11，100 GB／C 70 + D 30）

先用下面的「圖形介面」建立 WK-01，建好之後再掛安裝媒體（順序不能反過來，VM 不存在時 `storageattach` 會失敗）。

### 圖形介面

| 欄位 | 值 |
| --- | --- |
| 名稱 | `WK-01` |
| 資料夾 | `D:\VMachine\WK-01` |
| 類型／版本 | Microsoft Windows / Windows 11 (64-bit) |
| 記憶體 | 4096 MB（宿主機記憶體不足時改為 2048 MB） |
| 處理器 | 2 |
| 硬碟 | 100 GB |

![新增 VM 名稱頁：WK-01、資料夾 D:\VMachine、Windows 11 (64-bit)](/img/virtualbox-13-newvm-wk-name.png)

![記憶體與 CPU 頁：4096 MB、2 CPU、勾選使用 EFI（實作機設定，題目不要求）](/img/virtualbox-14-newvm-wk-mem.png)

![硬碟頁：100 GB，路徑 D:\VMachine\WK-01\WK-01.vdi](/img/virtualbox-15-newvm-wk-disk.png)

建立後進 **設定** 調整（VM 執行中時欄位為灰底唯讀，須先關機才能修改）：

| 頁籤 | 設定 |
| --- | --- |
| 系統 → 處理器 | 2 vCPU，勾選 **啟用巢狀分頁（Nested Paging）** |
| 顯示 → 螢幕 | 視訊記憶體 128 MB |
| 網路 → 介面卡 1 | **僅限主機（Host-Only）**，選 `VirtualBox Host-Only Ethernet Adapter`（LAN 側） |

![設定 → 系統 → 主機板：實作機設為 TPM 2.0、勾選 UEFI、未勾安全開機（EFI、TPM 與安全開機皆非題目要求）](/img/virtualbox-20-wk-efi-tpm.png)

![設定 → 網路 → 介面卡 1：僅限主機，選取 VirtualBox Host-Only Ethernet Adapter](/img/virtualbox-21-wk-hostonly.png)

### 掛載安裝媒體

安裝媒體以 ISO 檔為優先，僅在實體光碟或宿主機光碟機情境下改用 `host:`；裝完由 **裝置 → 光碟機 → 退出** 卸載媒體。**建立精靈裡已經選了 ISO 的話，這一段整個跳過**（精靈已經建好光碟機，再加一個 IDE 控制器沒有必要）。

這是新開的 PowerShell 時，先重新設定 `$vbm`：

```powershell
$vbm = "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
```

加一個 IDE 控制器：

```powershell
& $vbm storagectl "WK-01" --name "IDE" --add ide
```

掛上 Windows 11 ISO：

```powershell
& $vbm storageattach "WK-01" --storagectl "IDE" --port 1 --device 0 --type dvddrive --medium "D:\iso\Win11_English_x64.iso"
```

光碟在機器裡時，把上一個 `storageattach` 的 `--medium` 參數改成 `host:E:`（`E:` 依實際光碟機代號）。

### Windows 11 的硬體檢查

EFI、TPM 2.0 與 Secure Boot 都不是題目要求，安裝程式沒擋下就不需動登錄檔。若出現「此電腦無法執行 Windows 11」，按 `Shift + F10` 開命令提示字元執行以下指令（全新安裝有效；24H2 後僅就地升級失效，且 CPU 缺 `POPCNT` 時無法繞過）：

```cmd
reg add HKLM\SYSTEM\Setup\LabConfig /v BypassTPMCheck /t REG_DWORD /d 1 /f
```

```cmd
reg add HKLM\SYSTEM\Setup\LabConfig /v BypassSecureBootCheck /t REG_DWORD /d 1 /f
```

```cmd
reg add HKLM\SYSTEM\Setup\LabConfig /v BypassRAMCheck /t REG_DWORD /d 1 /f
```

```cmd
reg add HKLM\SYSTEM\Setup\LabConfig /v BypassCPUCheck /t REG_DWORD /d 1 /f
```

關閉視窗後按「上一步」再「下一步」即可通過檢查。

### 100 GB 切成 C 70 + D 30

在「您要在何處安裝 Windows？」畫面：

1. **新增** → 輸入 `71680`（MB）→ **套用** → **確定**。
2. 選取剩下的未配置空間 → **新增** → 直接 **套用**（約 30 GB）。
3. 選取 70 GB 分割 → **下一步**。

裝完後確認磁碟：

```powershell
Get-Volume | Format-Table DriveLetter, FileSystemLabel, Size
```

## 3.5 實體網卡（WAN）與 Host-Only（LAN）

競賽機有兩張實體網卡（LAN + WAN）。本指南實作機（Proxmox 虛擬機）只有一張實體網卡，第二張網卡由 VirtualBox 的 Host-Only 提供：

| 角色 | 網卡來源 | Server-01 位址 | 同網段主機 |
| --- | --- | --- | --- |
| WAN | 實體網卡 | `120.118.1.1/24` | Linux-01（橋接，`120.118.1.100`）、Notebook-01（`120.118.1.200`） |
| LAN | VirtualBox Host-Only | `192.168.1.254/24` | WK-01（僅限主機，DHCP 取得 `192.168.1.190`） |

兩台虛擬機各配一張介面卡：

| 虛擬機 | 介面卡 1 | 說明 |
| --- | --- | --- |
| Server-01 | 實體網卡 ＋ Host-Only | 一張對外、一張對內 |
| Linux-01 | 橋接介面卡 → 實體網卡 | 取得 `120.118.1.0/24` 固定位址 |
| WK-01 | 僅限主機 → `VirtualBox Host-Only Ethernet Adapter` | 位於 `192.168.1.0/24` 並由 DHCP 取得位址（誤設橋接會連到 WAN，無法加入網域） |

### 建立並設定 Host-Only 網卡

Host-Only 預設位址為 `192.168.56.1` 且可能啟用內建 DHCP，須改為 `192.168.1.254/24` 並停用 DHCP。

圖形介面：**檔案 → 工具 → 網路管理員 → 「僅限主機」網路**，選取該網卡修改 IPv4 位址與停用 DHCP 後按 **套用**。

![網路管理員（僅限主機）：IPv4 已設為 192.168.1.254/24、DHCP 伺服器停用](/img/virtualbox-23-hostonly-manager.png)

![介面卡頁：紅框手動設定 IPv4 位址 192.168.1.254、遮罩 255.255.255.0](/img/virtualbox-24-hostonly-ip.png)

PowerShell（`hostonlyif create` 每執行一次會新增一張，先 `list` 確認沒有再建立）：

```powershell
$vbm = "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
```

步驟 1：先看有沒有；沒有才建立（不要先建再刪）

```powershell
& $vbm list hostonlyifs | Select-String "Name:|DHCP:|IPAddress:"
```

```powershell
if (-not (& $vbm list hostonlyifs | Select-String '^Name:')) {
    & $vbm hostonlyif create
}
```

步驟 2：取「第一張」的實際名稱
注意：只有一張時 Select-String 回傳的是「單一字串」，不是陣列，
對它取 .Line[0] 會得到單一字元（[char]），.Split() 會失敗、$lan 變空字串，
後面兩個指令就全部失敗。下面用 @() 包起來，一張或多張都正確。

```powershell
$lan = @(& $vbm list hostonlyifs | Select-String '^Name:')[0].Line.Trim().Substring(5).Trim()
```

```powershell
Write-Host "使用中的 Host-Only 介面：$lan"
```

```powershell
& $vbm hostonlyif ipconfig "$lan" --ip 192.168.1.254 --netmask 255.255.255.0
```

步驟 3：內建的 DHCP 若是 Enabled 才需要關（正確旗標是 --disable，不是 --enable off）
較早一次的說法（本輪沒有紀錄可佐證）：host-only 預設的 VBox DHCP（192.168.56.100）會跟 Server-01 搶發 IP，
WK 會拿到 192.168.56.x 而不是 .190。本輪全新安裝的 list hostonlyifs 顯示 DHCP: Disabled，
指令照下面執行即可（對本來就停用的介面也回報成功）。

```powershell
& $vbm dhcpserver modify --ifname "$lan" --disable
```

::: danger 這段程式碼原本有錯，已修正：只有一張 Host-Only 網卡時 `.Line[0]` 會壞掉
舊版寫法 `(... | Select-String '^Name:').Line[0]` 只在**兩張以上**時可用。實測
7.2.22 全新安裝只有**一張** `VirtualBox Host-Only Ethernet Adapter`，此時
`Select-String` 回傳單一 `MatchInfo`，`.Line[0]` 是 **[char]**，於是：

```text
方法引動過程失敗，因為 [System.Char] 未包含名為 'Split' 的方法。
$lan = （空字串）
VBoxManage.exe: error: Code E_INVALIDARG (0x80070057)
```

改用上面 `@(...)[0].Line.Trim().Substring(5).Trim()` 後，
`hostonlyif ipconfig` 立即成功，`IPAddress` 變成 `192.168.1.254`。

**另外兩件實測結果**（7.2.22）：
- 全新安裝後 Host-Only 網卡**已經存在**（`192.168.56.1`、`DHCP: Disabled`），
  `VBoxSDS` 服務是 `Running`，所以**不需要**執行 `hostonlyif create`。
- `VBoxManage dhcpserver list`（或只打 `dhcpserver`）在 7.2.22 會回
  `error: Unknown subcommand: list`；本指南只用到 `dhcpserver modify --ifname ... --disable`，
  該指令可以正常執行（即使該網卡沒有 DHCP 伺服器也回報成功）。
:::

![list hostonlyifs：紅框顯示名稱、DHCP 與預設 IPAddress（192.168.56.1）](/img/virtualbox-01-hostonlyifs.png)

設定完再到 Windows「網路連線」將這張卡改名為 `LAN`（見 [主機命名、磁碟與網路 §3](/guide/system-basics#_3-網路介面名稱與-ip)）。

為何不使用 NAT 或內部網路：NAT 固定配發 `10.0.2.x`，無法指定試題 IP；內部網路僅限於虛擬機之間，宿主機（Server-01）不會擁有 LAN 介面。Host-Only 會直接在 Windows 上建立 LAN 網卡，最貼近實體競賽機架構。

#### 若 `hostonlyif create` 回傳 E_FAIL

實測在 Proxmox 虛擬機內執行 VirtualBox 時，首次 `create` 可能失敗：

```text
VBoxManage.exe: error: Failed to create the host-only adapter
VBoxManage.exe: error: Could not find Host Interface Networking driver! Please reinstall.
```

此時 `Get-Service -Name VBox*` 會顯示 `VBoxSDS` 為 `Stopped`，代表網路驅動程式未註冊成功。重新執行安裝程式（`Start-Process E:\VBoxWin.exe`）後再重新 `create` 即可。

::: tip 這不是每次都會發生
在 VirtualBox 7.2.22 上，`VBoxSDS` 是 `Running`，`hostonlyif create`
也能成功建立 `VirtualBox Host-Only Ethernet Adapter #2`（192.168.130.1），不需要重裝。
本節只在真的出現上面那段錯誤時才照做；用不到的網卡可用
`VBoxManage hostonlyif remove "VirtualBox Host-Only Ethernet Adapter #2"` 移除。
:::

![E_FAIL 失敗畫面：紅框為驅動找不到錯誤與 VBoxSDS Stopped](/img/virtualbox-02-vbinstall.png)

::: danger 巢狀虛擬化下橋接清單為空時
較早一次在 Proxmox 虛擬機內的巢狀環境實測看到 `list bridgedifs` 為空（原因推測是橋接驅動程式 `VBoxNetLwf` 註冊失敗，**未查證**；後來重裝的 7.2.22 `list bridgedifs` 正常，且 Linux 章的 `netcfg` 修復指令**未實測**）：

```powershell
& $vbm list bridgedifs | Select-String "Name:|Status:|IPAddress:"
```

結果：完全沒有輸出

```powershell
& $vbm modifyvm "Linux-01" --nic1 bridged --bridgeadapter1 "Intel(R) 82574L Gigabit Network Connection"
```

警告訊息：`VBoxManage.exe: warning: Interface "Intel(R) 82574L ..." doesn't seem to exist`

![巢狀環境實測：紅框為 bridgeadapter1 警告與空白的 list bridgedifs](/img/virtualbox-04-bridged-empty.png)

這是巢狀環境的驅動程式限制，切勿因此改用 NAT 或「內部網路」（會偏離試題網段拓撲）。修復方式見 Linux 章節的 `netcfg` 指令；實體競賽機的兩張實體網卡則可正常橋接。
:::

::: tip 也有可能完全正常，先確認再修
在 VirtualBox 7.2.22 上，`list bridgedifs` **有輸出**：

```text
Name:    Intel(R) 82574L Gigabit Network Connection
IPAddress: 120.118.1.1
Status:  Up
```

所以先跑一次 `list bridgedifs` 確認；有輸出就直接用，不要照上面那節去改驅動。
:::

## 4. 確認虛擬機清單

![VirtualBox 機器清單：紅框顯示 Linux 與 WK 兩台（實作機命名為 Linux-XX／WK-XX）](/img/virtualbox-22-vm-list.png)

用指令檢查名稱、位置與磁碟容量：

```powershell
$vbm = "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
```

```powershell
& $vbm list hostonlyifs | Select-String "Name:|IPAddress:"
```

```powershell
& $vbm list vms
```

```powershell
Get-ChildItem "D:\VMachine" -Directory | Select-Object Name
```

預期：

```text
"Linux-01"  {....}
"WK-01"     {....}

Name
----
Linux-01
WK-01
```

```powershell
& "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" showhdinfo "D:\VMachine\Linux-01\Linux-01.vdi"
```

```powershell
& "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" showhdinfo "D:\VMachine\WK-01\WK-01.vdi"
```

## 5. 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| `VT-x is not available (VERR_VMX_NO_VMX)` | 宿主機 BIOS 未開啟虛擬化，或虛擬機未啟用巢狀虛擬化 | 於 BIOS 開啟 VT-x／將 Proxmox CPU 類型設為 `host` |
| 開機卡在 `FATAL: No bootable medium found` | ISO 未掛載或開機順序錯誤 | 設定 → 儲存裝置，掛載安裝媒體 |
| Windows 11 安裝程式提示硬體不符 | 硬體檢查 | 用上方的 `LabConfig` 登錄值繞過 |
| 虛擬機執行緩慢 | 記憶體不足、未啟用 VT-x | 調降記憶體，安裝階段一次只執行一台 |
| 已改預設資料夾，但新虛擬機仍在 C: | 建立精靈的「資料夾」欄未變更 | 建立時手動指定 `D:\VMachine\...` |
| 搬移後虛擬機無法啟動 | 直接用檔案總管剪貼造成 UUID 衝突 | 改用 **機器 → 移動** 或 `VBoxManage movevm` |
