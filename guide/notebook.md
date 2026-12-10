---
next: false
---

# Notebook-01（筆記型電腦）

::: info 本章對應
第 3 項：`Notebook-01` 桌面文字設定、OpenOffice 僅安裝 Write 與 Impress、開機時自動於背景啟動 Write。
另含評分表第 5 項第 2 款（加入 AD 並以 AD 帳號登入後自動啟動 Edge 與小算盤）、第 8 項（時間同步）與第 9 項（5555 埠遠端桌面連到 `Linux-01`）中和 `Notebook-01` 有關的檢查。
:::

::: warning 截圖取自虛擬機替代機，不是實體筆記型電腦
本章所有截圖都取自 **VirtualBox 虛擬機 `Notebook-01`**，它代替實體筆記型電腦完成設定。虛擬機的網卡是模擬的 Intel PRO/1000 MT，**沒有無線網卡、沒有電池**，所以下列項目在虛擬機上無法測試，本章標為「未測試」：無線網路連線、電池與電源管理、實體鍵盤／螢幕。
:::

::: danger 本頁狀態：已實作並截圖，但有幾項在測試環境無法完成
| 項目 | 狀態 |
| --- | --- |
| 建立 `Notebook-01`、安裝 Windows 11 Pro、設為 `D:\VMachine`、橋接 WAN | ✅ 已實作 |
| 電腦名稱 `Notebook-01`、`Administrator` 帳號 | ✅ 已實作 |
| `NBuser` 帳號（附表 B） | ⚠️ 本機寫法已在 WK-01（同為 Windows 11 Pro、已加入網域）驗證成功；Notebook-01 本機未重做（見 §4.4） |
| 固定 WAN 位址 `120.118.1.200/24` | ✅ 已實作 |
| 連線到伺服器服務（IIS） | ✅ 已實作 |
| 加入 `ksvs.edu`、以 `KSVS\Administrator` 登入 | ✅ 已實作 |
| 登入後自動啟動 Edge 與小算盤 | ✅ 已實作（以啟動資料夾） |
| 桌面藍色 72 號中文字 | ⚠️ 已實作，但字型是 `PMingLiU-ExtB`，不是一般新細明體（見 §6） |
| 開機自動於背景啟動 Write | ⚠️ 機制已驗證，**OpenOffice 本身未安裝**（現場無安裝檔、無網際網路） |
| 系統時間與 `time.ksvs.edu` 同步 | ⚠️ 與網域控制站同步成功；`Linux-01` 開機後，以 Windows 用戶端 Server-01 驗證 `time.ksvs.edu` 同步成功（階層 11）；Notebook-01 本機仍未實測（見 §10） |
| 以 5555 埠遠端桌面操控 `Linux-01` | ⚠️ 已用 Server-01 的 `mstsc` 連 `linux.ksvs.edu:5555` 到 Linux-01 登入畫面；**Notebook-01 本身未測**（測試環境一次只開一台虛擬機）（見 §11） |
| 無線網路、電池等實體硬體 | ⚠️ 未測試（虛擬機無此硬體） |
:::

## 0. 為什麼要先讀這一節

考場給的是實體筆記型電腦，本章的截圖卻來自虛擬機，原因是測試環境沒有實體筆記型電腦。**步驟本身完全相同**：Windows 安裝、改名、加入網域、桌布、啟動資料夾都一樣。差別只有兩點：

1. 虛擬機的網卡是「橋接介面卡」接到實體 WAN 網卡；實體筆記型電腦是直接插網路線或連無線。
2. 實體機的無線網卡名稱不會叫 `Ethernet`，請依 §4 用 `Get-NetAdapter` 自己認。

::: tip 崗位號碼
本章示範的是 **01 號**（`Notebook-01`、`120.118.1.200`）。請把自己的崗位號碼代入 `Notebook-xx` 與附表的 IP。
:::

## 1. 建立虛擬機（實體機可跳過）

只有在「用 VirtualBox 代替實體筆記型電腦」時才需要這一節。實體機請從 §3 開始。

### 1.1 新增虛擬機

**機器 → 新增**，填寫：

| 欄位 | 值 |
| --- | --- |
| 名稱 | `Notebook-01` |
| 資料夾 | `D:\VMachine`（**不要**留在 C:） |
| 類型／版本 | Microsoft Windows / Windows 11 (64-bit) |
| 記憶體 | 4096 MB |
| 處理器 | 2 |
| 硬碟 | 80 GB，VDI，動態配置 |
| 存放位置 | `D:\VMachine\Notebook-01\Notebook-01.vdi` |

![新增虛擬機：紅框處名稱 `Notebook-01` 與資料夾 `D:\VMachine`](/img/notebook-01-newvm-name.png)

![記憶體與 CPU 頁：4096 MB、2 顆 CPU，並勾選「使用 EFI」](/img/notebook-02-newvm-memory.png)

![硬碟頁：紅框處路徑 `D:\VMachine\Notebook-01\Notebook-01.vdi`、大小 80.00 GB、VDI](/img/notebook-03-newvm-disk.png)

::: tip EFI 與 TPM 不是競賽要求
新增精靈選 Windows 11 時會預設帶出 EFI 與 TPM 2.0，維持預設即可，這只是讓安裝程式通過硬體檢查。若安裝程式仍擋下，請參考 [WK-01 章](/guide/wk) 的 `LabConfig` 機碼。
:::

### 1.2 網路：橋接到 WAN 網卡

**設定 → 網路 → 介面卡 1**：

| 欄位 | 值 |
| --- | --- |
| 啟用網路介面卡 | 勾選 |
| 附加到 | **橋接介面卡** |
| 名稱 | 接 WAN 網段（`120.118.1.0/24`）的實體網卡 |

![網路設定：紅框處「附加到：橋接介面卡」與「名稱：Intel(R) 82574L Gigabit Network Connection」](/img/notebook-04-net-bridged.png)

實作機的 WAN 網卡是 `Intel(R) 82574L`。**你的機器不會一樣**，請在宿主機用 `Get-NetAdapter` 找「有 `120.118.1.x` 位址」的那一張。

### 1.3 掛上 Windows 安裝光碟

若新增精靈的「ISO 映像」選不到宿主機光碟機，建立後再進 **設定 → 儲存裝置 → SATA 埠 1 → 光碟機圖示 → 主機磁碟機「F:」** 掛載。

::: warning 光碟機的「附加到」顯示別台虛擬機是正常的
F: 是共用的實體光碟機，VirtualBox 會顯示它上一個使用者（例如 `WK-XX`）。這不是錯誤，也不必修正。
:::

### 1.4 核對設定

![`Notebook-01` 詳細資料：Windows 11 (64-bit)、4096 MB、TPM 2.0、EFI、80.00 GB VDI、橋接 Intel 82574L](/img/notebook-05-summary.png)

三台虛擬機都應是「已關閉電源」或只有你要用的那一台在跑。**一次只開一台。**

## 2. 安裝 Windows 11 專業版

### 2.1 開機並按鍵

按下「啟動」後若出現 `Press any key to boot from CD or DVD`，**要在數秒內按任意鍵**，否則會直接跳過光碟，出現 `No bootable option or device was found`。真的跳過時：**機器 → 重設**，再重試。

![Windows 安裝程式語言頁：語言 English (United States)、鍵盤 US](/img/notebook-06-win-lang.png)

::: warning 這片媒體只有英文
`Win11_English_x64v1.iso` 的語言清單**沒有繁體中文**，所以客體系統是英文介面。題目只要求「Windows 10 專業版（含）以上」，沒有要求介面語言，因此可用；中文字型另外處理（見 §6）。若你手上有繁體中文版媒體，直接選繁體中文更省事。
:::

### 2.2 版本與金鑰

![啟用 Windows：選「I don't have a product key」](/img/notebook-07-win-key.png)

版本清單選 **Windows 11 Pro**（題目要求 Windows 10 專業版以上）。接受授權條款後選 **Custom: Install Windows only**。

![安裝位置：紅框處「Drive 0 Unallocated Space 80.0 GB」](/img/notebook-08-win-disk.png)

直接選未配置空間按 **Next**，安裝程式會自動建立 EFI／MSR／系統分割。之後是複製檔案、數次重開機，約需 10–20 分鐘。

## 3. 首次開機（OOBE）與帳號

### 3.1 地區、鍵盤、網路

依序選 **United States → Yes**、鍵盤 **US**、第二鍵盤 **Skip**。網路頁會顯示「No Internet」——這是正常的，WAN 網段沒有 DHCP，我們要手動設固定 IP；選 **Continue with limited set up**。

::: tip 視窗比客體畫面小時
VirtualBox 視窗預設比客體畫面小，OOBE 的按鈕會被切掉。用 **檢視 → 縮放模式**（Host+C）再最大化視窗，整個客體畫面就會完整顯示。
:::

### 3.2 建立帳號（重要陷阱）

![OOBE 帳號頁：輸入 `Administrator` 後紅字「Please type a different user name.」](/img/notebook-09-oobe-admin-rejected.png)

**全新安裝的 Windows 11 不允許在 OOBE 建立叫 `Administrator` 的帳號**，會出現上圖的紅字。這是實測結果，不是打錯字。

處理方式：先建一個臨時帳號（本章用 `SetupUser`），裝好後再啟用內建 Administrator（§4.4）。

::: danger 密碼不要出現在畫面
密碼欄位只顯示圓點。截圖時請在**輸入密碼前**先拍，或確認畫面只看得到圓點。本章所有截圖都沒有明文密碼。
:::

後面三道安全性問題任意填寫即可（本章的答案與密碼無關）。

## 4. 改名、固定 IP、帳號

### 4.1 開命令提示字元並確認輸入法

按 `Win+R` 輸入 `cmd`。**若工作列輸入法顯示「中」，先按 `Shift` 切到「英」**，否則打出來的字會被注音吃掉。

::: tip 這是本章最常卡住的地方
中文模式下 `&`、`\`、`:` 等符號會被輸入法吞掉，指令看起來「沒反應」。打字前先確認工作列是 **英**。
:::

### 4.2 把網卡改名為 WAN

用「執行」開 `ncpa.cpl`，對唯一的網路卡按右鍵 → **重新命名** → 輸入 `WAN`。

也可以直接用指令（`ifIndex` 依你的機器為準，不要照抄）：

```powershell
Get-NetAdapter | Format-Table ifIndex, Name, InterfaceDescription, Status
```

```powershell
Get-NetAdapter -InterfaceIndex 9 | Rename-NetAdapter -NewName "WAN"
```

### 4.3 設固定 IP（附表的 WAN 位址）

在 `ncpa.cpl` 對 `WAN` 按右鍵 → **屬性** → 選 **Internet Protocol Version 4 (TCP/IPv4)** → **內容**：

| 欄位 | 值 |
| --- | --- |
| IP address | `120.118.1.200` |
| Subnet mask | `255.255.255.0` |
| Default gateway | `120.118.1.1` |
| Preferred DNS server | `120.118.1.1` |
| Alternate DNS server | **留空** |

![IPv4 內容：固定 IP `120.118.1.200`、遮罩 `255.255.255.0`、閘道 `120.118.1.1`](/img/notebook-22-ipv4-gui.png)

::: danger 兩個實測陷阱
1. **Alternate DNS 不能和 Preferred 相同**，否則 Windows 會擋下並顯示「The alternate DNS server cannot be the same as the preferred DNS server」。留空即可。
2. 這幾個遮罩欄位**不吃 `Ctrl+A`**。要清空請連續按 `Backspace`，不要用 `Ctrl+A` 再打字，否則會得到 `0 . 118 . 120` 這種殘缺值，並出現「invalid subnet mask」。
:::

用 `ipconfig` 確認：

![`ipconfig`：Ethernet adapter **WAN**，IPv4 `120.118.1.200`、Subnet Mask `255.255.255.0`、Default Gateway `120.118.1.1`](/img/notebook-21-static-ip.png)

### 4.4 啟用 Administrator、建立 NBuser

```powershell
net user Administrator Skills@2025
```

```powershell
net user Administrator /active:yes
```

```powershell
net user NBuser Skills2025@ /add
```

附表 B 的群組 `Users` 是 Windows 內建的**本機**群組，新增的本機帳號預設就在裡面，可用 `net localgroup Users` 確認。

::: warning NBuser 本機寫法：已在 WK-01 驗證，Notebook-01 本身沒有重做
最早的測試是加入網域後執行 `net user NBuser Skills2025@ /add /domain`，在網域控制站建立了同名帳號（成功，群組顯示 Domain Users）。附表 B 的字面意思較接近本機帳號，所以本章以本機寫法為準；若評分方式要求網域帳號，再改用 `/domain`（必須已加入網域）。

2026-12-08 在 WK-01（Windows 11 Pro，已加入 `ksvs.edu`，以 `KSVS\Administrator` 開系統管理員 PowerShell）實測本機寫法：

- `net user NBuser Skills2025@ /add` 回「The command completed successfully.」。
- `net localgroup Users` 的成員列出 `NBuser`（還有 `KSVS\Domain Users`、`NT AUTHORITY\Authenticated Users`、`NT AUTHORITY\INTERACTIVE`），不必另外執行 `net localgroup Users NBuser /add`。
- `net user NBuser` 顯示 `Account active Yes`、`Local Group Memberships *Users`。
- Server-01 的 `Get-ADUser` 查不到 `NBuser`（本機帳號不會在 AD 建立物件）。測試完已用 `net user NBuser /delete` 刪除。

這是在 WK-01 上做的，不是 Notebook-01；兩台是同一版 Windows 11 Pro，指令行為預期相同，但 Notebook-01 上沒有實際執行。
:::

### 4.5 確認帳號狀態

```powershell
net user Administrator | findstr /i active
```

應顯示 `Account active               Yes`。

## 5. 加入網域 ksvs.edu

用 `Win+R` → `sysdm.cpl` → **Change**：

1. **Computer name** 輸入 `Notebook-01`。
2. 選 **Domain**，輸入 `ksvs.edu`，按 **OK**。
3. 跳出帳號視窗時輸入 `KSVS\Administrator` 與其密碼。

![加入網域後：Welcome to the ksvs.edu domain.](/img/notebook-10-domain-welcome.png)

按確定後會要求重開機：

![「You must restart your computer to apply these changes」](/img/notebook-11-domain-restart.png)

::: tip 第一次按完好像沒反應？其實成功了
輸入網域帳密後，兩個視窗會直接關閉，**當下不會顯示成功訊息**。真正的「Welcome to the ksvs.edu domain.」要再打開 `sysdm.cpl` 按一次 **Change** 才會看到。這是正常的。
:::

重開後在登入畫面選 **Other user**，輸入 `KSVS\Administrator`：

![登入畫面：Other user、`KSVS\Administrator`，下方「Sign in to: KSVS」](/img/notebook-12-domain-logon.png)

::: warning 只打 Administrator 會變成登入本機
只輸入 `Administrator` 時，下方提示會變成 `NOTEBOOK-01`，那是**本機**帳號。要登入網域帳號必須寫 `KSVS\Administrator`，並確認下方顯示「Sign in to: KSVS」。
:::

## 6. 桌面文字：藍色新細明體 72 號

題目要求桌面有「學校名稱、科別名稱、崗位號碼、選手姓名」四項，**藍色、新細明體、72 號字**。

![完成後桌面：四行藍色字，學校名稱岡山農工、科別名稱資訊科、崗位號碼 01、選手姓名王小明](/img/notebook-13-wallpaper.png)

### 6.1 先確認有沒有新細明體

Windows 11 英文版**預設沒有新細明體**。用 PowerShell 查：

```powershell
Add-Type -AssemblyName System.Drawing
```

```powershell
(New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name } | Select-String -Pattern Ming
```

實測英文版只有 **MingLiU-ExtB / MingLiU_HKSCS-ExtB / PMingLiU-ExtB** 三個（`-ExtB` 字集）。`PMingLiU-ExtB` 可以正確顯示本題需要的字。

::: tip 要一般的新細明體（PMingLiU）怎麼辦
1. 到 **設定 → 時間與語言 → 語言及區域 → 新增語言 → 中文（繁體，台灣）**，勾選「補充字型」。
2. 或把 `mingliu.ttc` 複製到 `C:\Windows\Fonts`（虛擬機可用 **設定 → 共用資料夾** 把檔案帶進客體，這是題目允許的檔案交換方式）。

本章是用 `PMingLiU-ExtB` 完成。它是新細明體的擴充字集（ExtB）字型，**不是一般的 `PMingLiU`**，評分時是否接受沒有確認；有條件請照上面兩個方法裝回一般新細明體。
:::

### 6.2 製作桌布圖

最快且字級精確的方法是用 PowerShell 直接畫一張 1024×768 的圖（客體解析度就是 1024×768，畫太大會被裁掉）：

```powershell
Add-Type -AssemblyName System.Drawing
```

```powershell
$b = New-Object Drawing.Bitmap 1024,768
```

```powershell
$g = [Drawing.Graphics]::FromImage($b)
```

```powershell
$g.Clear([Drawing.Color]::Black)
```

字型：本指南的實驗機只有 `PMingLiU-ExtB`，所以寫這個。若你已經照上面的提示裝好一般的新細明體，把 `'PMingLiU-ExtB'` 改成 `'PMingLiU'` 再執行；字型名稱寫錯時 Windows 會**默默改用別的字型**，不會報錯。

```powershell
$f  = New-Object Drawing.Font 'PMingLiU-ExtB',72
```

```powershell
$br = New-Object Drawing.SolidBrush ([Drawing.Color]::Blue)
```

```powershell
$fmt = New-Object Drawing.StringFormat
```

```powershell
$fmt.Alignment='Center'
```

```powershell
$fmt.LineAlignment='Center'
```

```powershell
$l = @('5B78,6821,540D,7A31|5CA1,5C71,8FB2,5DE5', '79D1,5225,540D,7A31|8CC7,8A0A,79D1', '5D17,4F4D,865F,78BC|30,31', '9078,624B,59D3,540D|738B,5C0F,660E')
```

```powershell
$y = 88
```

```powershell
foreach ($line in $l) {
  $p = $line.Split('|')
  $a = -join ($p[0].Split(',') | ForEach-Object {[char][Convert]::ToInt32($_,16)})
  $v = -join ($p[1].Split(',') | ForEach-Object {[char][Convert]::ToInt32($_,16)})
  $g.DrawString(($a+'：'+$v), $f, $br, (New-Object Drawing.PointF 512,$y), $fmt)
  $y += 162
}
```

```powershell
$g.Dispose()
```

```powershell
$b.Save('C:\Users\Public\wall.png')
```

```powershell
$b.Dispose()
```

::: tip 為什麼用 `[char]0x....`
測試用的遠端主控台打不出中文（注音輸入法會吃掉字元），所以用 Unicode 碼點組字。**你在實體機上直接打中文就好**，不必用這個寫法。左邊那串碼點就是「學校名稱：岡山農工」等四行。
:::

### 6.3 套用桌布

到 **設定 → 個人化 → 背景 → 瀏覽相片**，選 `C:\Users\Public\wall.png`，**選擇配合方式：填滿**。

![設定 → 個人化 → 背景：預覽已是四行藍色中文字](/img/notebook-14-wallpaper-settings.png)

::: danger 兩個實測陷阱
1. **改圖後桌布不會自動更新**：Windows 會快取舊圖。覆蓋 PNG 後必須回「設定 → 背景」**重新選一次**該檔，才會換成新圖。只刪 `TranscodedWallpaper` 沒用。
2. **圖太大會被裁掉**：客體是 1024×768，若做 1920×1080 的圖再「填滿」，左右與下方會被裁掉，中文字會不見。請直接做 1024×768。
:::

## 7. 登入後自動啟動 Edge 與小算盤

評分表第 5 項第 2 款要求：以 AD 帳號登入後**自動啟動 Edge 瀏覽器及小算盤**。做法是把捷徑放進「所有使用者」的啟動資料夾，這樣任何帳號登入都生效。

```powershell
$s = New-Object -ComObject WScript.Shell
```

```powershell
$startup = [Environment]::GetFolderPath('CommonStartup')
```

```powershell
$e = $s.CreateShortcut("$startup\Edge.lnk")
```

```powershell
$e.TargetPath = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
```

```powershell
$e.WindowStyle = 7
```

```powershell
$e.Save()
```

```powershell
$c = $s.CreateShortcut("$startup\Calc.lnk")
```

```powershell
$c.TargetPath = 'C:\Windows\System32\calc.exe'
```

```powershell
$c.WindowStyle = 7
```

```powershell
$c.Save()
```

`WindowStyle = 7` 是最小化啟動。重開機並以 `KSVS\Administrator` 登入後確認：

```powershell
tasklist | findstr /i "msedge Calculator"
```

![登入後 `tasklist`：列出 `Calculator.exe` 與多個 `msedge.exe`](/img/notebook-16-edge-calc-autostart.png)

Edge 會自動開啟；第一次啟動會有歡迎畫面，選 **Complete setup → Continue without signing in** 即可。最後把首頁設為 `https://www.ksvs.edu`（**設定 → 開始、首頁和新索引標籤**）。

## 8. OpenOffice：僅安裝 Write 與 Impress

::: danger 這一項未能在測試環境完成
測試環境**沒有 OpenOffice 安裝檔，也沒有網際網路**（`ping download.openoffice.org` 回「could not find host」），因此**選擇性安裝與「開機自動啟動 Write」都沒有實際安裝驗證**。以下步驟依題意與安裝程式的一般流程撰寫，**請以你手上的安裝檔為準**。
:::

### 8.1 選擇性安裝

執行 `Apache_OpenOffice_*_Win_x86_install_*.exe`：

1. 歡迎頁按 **Next**。
2. 使用者資訊頁按 **Next**。
3. 安裝類型選 **Custom**（自訂），按 **Next**。
4. 在元件樹展開 **Optional Components**，**只留 Writer 與 Impress**，取消 Calc、Draw、Base、Math。
5. 按 **Next** 完成安裝。

安裝後開始功能表應該**只有** `OpenOffice Writer` 與 `OpenOffice Impress` 兩項。多裝了會扣分，發現多裝請移除後重裝。

### 8.2 開機自動於背景啟動 Write

把 Write 的捷徑放進所有使用者的啟動資料夾，並最小化啟動：

```powershell
$s = New-Object -ComObject WScript.Shell
```

```powershell
$startup = [Environment]::GetFolderPath('CommonStartup')
```

```powershell
$l = $s.CreateShortcut("$startup\OpenOffice Writer.lnk")
```

```powershell
$l.TargetPath  = 'C:\Program Files (x86)\OpenOffice 4\program\soffice.exe'
```

```powershell
$l.Arguments   = '--writer --minimized'
```

```powershell
$l.WindowStyle = 7
```

```powershell
$l.Save()
```

::: tip 這個機制本身已驗證
雖然 OpenOffice 未安裝，但**同一套啟動資料夾機制**已用小算盤驗證成功（見 §7 的 `tasklist` 截圖）。只要把上面的 `TargetPath` 換成實際安裝路徑即可。
:::

驗證方式：重開機登入後執行 `tasklist | findstr soffice`，應看到 `soffice.exe` / `soffice.bin` 在背景執行。

## 9. 連線到伺服器服務

Edge 開啟 `http://120.118.1.1/` 應看到 Server-01 的 IIS 預設頁：

![Edge 連到 `http://120.118.1.1/`，顯示 Internet Information Services 歡迎頁](/img/notebook-20-iis.png)

::: warning 用 IP 開 `https://120.118.1.1/` 會被重設連線
Edge 會顯示 `ERR_CONNECTION_RESET`，原因未查明。評分用的是網站名稱 `https://www.ksvs.edu`，請依 [IIS 章](/guide/iis) 設定。
:::

## 10. 系統時間同步

試題原文（第 6 頁，Linux-xx 相關設定第 2 款）：

> 啟用 Network Time Protocol 服務，以 time.ksvs.edu 作為服務指向，Notebook-xx、實體機與虛擬機之系統時間皆須與其同步。

也就是 `time.ksvs.edu` 應該是 NTP 伺服器，`Notebook-01` 的時間要跟它一致。

加入網域後，Windows 預設就會向網域控制站校時：

![`w32tm /query /status`：Source 為 `Server-01.ksvs.edu`，ReferenceId `120.118.1.1`](/img/notebook-17-ntp-status.png)

::: warning 先前 `time.ksvs.edu` 校時失敗：當時 `Linux-01` 沒開機
最早的測試中，`nslookup time.ksvs.edu` 解得 `120.118.1.100`（`Linux-01` 的位址），但把校時來源指過去再 `w32tm /resync`，得到「The computer did not resync because no time data was available.」

![`w32tm /resync` 失敗：no time data was available（最後一行貼近圖片下緣）](/img/notebook-18-ntp-fail.png)

當時 `Linux-01` 沒開機（一次只能開一台虛擬機），所以 `120.118.1.100` 沒有回應 NTP；該次沒有另外確認原因。
:::

::: tip 2026-12-08 補測：`Linux-01` 開機後，Windows 用戶端校時成功
這次在 Server-01（Windows Server，用戶端角色）測試，**不是 Notebook-01**；`Linux-01` 已依 [Linux-01 章](/guide/linux) 設好 `chrony`（`local stratum 10`），WK-01 與 Notebook-01 當時沒有開機。

```powershell
w32tm /configure /manualpeerlist:time.ksvs.edu /syncfromflags:manual /update
```

```powershell
w32tm /resync
```

```powershell
w32tm /query /status
```

實測兩個指令都回「命令已經成功完成」（Server-01 為中文介面），`w32tm /query /status` 顯示階層 11（`Linux-01` 的 10 加 1）、來源 `time.ksvs.edu`、最後同步時間為剛才。`w32tm /stripchart /computer:time.ksvs.edu /samples:3 /dataonly` 偏移約 +0.02 秒。完整紀錄（含登入設定章版本的指令與參照識別碼 `120.118.1.100`）見 [登入設定](/guide/logon) 的「實測紀錄」。

**沒有結論的部分**：把時間手動調慢 2 分鐘再 `w32tm /resync`，指令回報成功但時間沒有立刻被校回；原因沒查明（見登入設定章的說明），請不要把「手動調時後立刻校回」當成已驗證。Notebook-01 本機改指 `time.ksvs.edu` 仍**未實測**。
:::

### 10.1 時區一定要設對

這一項最容易漏掉：時區錯了，就算 NTP 正常，時間也會差好幾小時。

```powershell
tzutil /g
```

說明：若顯示 Pacific Standard Time 就是錯的

```powershell
tzutil /s "Taipei Standard Time"
```

實測英文版安裝完預設是 **Pacific Standard Time**，導致時鐘顯示晚上 8 點而牆上時鐘是早上 7 點。改成 `Taipei Standard Time` 後才正確。

## 11. 以 5555 埠遠端桌面操控 Linux-01

::: warning Notebook-01 本身沒有連過；以下是 2026-12-08 用 Server-01 的 `mstsc` 做的補測
測試環境一次只開一台虛擬機，Notebook-01 沒有開機，所以**不是從 Notebook-01 連的**。改從 Windows 用戶端 Server-01（位於同一個 WAN 網段）驗證 `Linux-01` 這一端：

```powershell
Test-NetConnection linux.ksvs.edu -Port 5555
```

```powershell
mstsc /v:linux.ksvs.edu:5555
```

- `nslookup linux.ksvs.edu` 解得 `120.118.1.100`；`Test-NetConnection linux.ksvs.edu -Port 5555` 與 `Test-NetConnection 120.118.1.100 -Port 443` 都是 `TcpTestSucceeded : True`（`Linux-01` 冷開機後約 3 分鐘）。
- 帳密視窗預設帶出目前的網域帳號 `KSVS\Administrator`，**那組不是 `Linux-01` 的帳號**，要點「其他選擇」→「使用其他帳戶」，輸入 [Linux-01 章](/guide/linux) 用 `grdctl set-credentials` 設的帳密（實測 `.\labadmin`）。輸入時若輸入法跳成「中」，帳號欄會被注音吃掉，先按 `Shift` 切回「英」。
- **以名稱連線沒有憑證名稱警告**（以 `120.118.1.100` 連線時會有「名稱不符」警告），直接進到全螢幕的遠端工作階段；`Linux-01` 的 GNOME 仍跳「Continue With Insecure Connection?」，按 **Continue** 後看到 GDM 的使用者清單（`labadmin`、`Lab01`…`Lab49`…）。本次沒有再登入桌面（登入 `Lab01` 在前次 Server-01 的測試已驗證）。
- 這證明 5555 埠、DNS 名稱與 `Linux-01` 的 RDP 服務可用；Notebook-01 的網路設定（`120.118.1.200/24`）與 `mstsc` 本身**沒有**驗證。

下面這張是 `Linux-01` 沒開機（且當時連的是 `120.118.1.1:5555`，即 Server-01）的舊截圖：

![遠端桌面連不上時的標準錯誤畫面（拍攝時 `Linux-01` 沒開機，當時連的是 `120.118.1.1:5555`，即 Server-01，不是 `Linux-01`）](/img/notebook-19-rdp-fail.png)

`Linux-01` 沒開機時連 `120.118.1.100:5555` 應會看到同類錯誤，但這一點沒有實測。
:::

::: tip 要先做的事
1. `Linux-01` 必須已開機並已設好 5555 埠的遠端桌面（見 [Linux-01 章](/guide/linux)）。
2. 確認 `Test-NetConnection 120.118.1.100 -Port 5555` 為 `TcpTestSucceeded : True`，再開 `mstsc`。
:::

## 12. 重開機後再檢查（評分會重開機）

所有設定都必須在重開機後仍生效。用一個畫面同時確認五件事：

```powershell
hostname
```

```powershell
whoami
```

```powershell
echo %USERDOMAIN%
```

```powershell
ipconfig | findstr /i "IPv4"
```

```powershell
tzutil /g
```

![一次確認：主機 `Notebook-01`、帳號 `ksvs\administrator`、網域 `KSVS`、IP `120.118.1.200`、時區 `Taipei Standard Time`](/img/notebook-15-verify-all.png)

### 檢查清單

- [ ] 電腦名稱 `Notebook-01`，已加入 `ksvs.edu`
- [ ] 可用 `KSVS\Administrator` 登入（登入畫面顯示 Sign in to: KSVS）
- [ ] 桌面四行文字：藍色、新細明體、72 號，含學校／科別／崗位／姓名（本章測試用的是 `PMingLiU-ExtB`）
- [ ] 登入後 Edge 與小算盤自動啟動
- [ ] 只有 OpenOffice Writer 與 Impress
- [ ] 開機後 `soffice` 在背景執行
- [ ] 固定 IP `120.118.1.200/24`、閘道與 DNS `120.118.1.1`
- [ ] 可開啟 `http://120.118.1.1/`（IIS）
- [ ] 時區 `Taipei Standard Time`、時間與伺服器一致
- [ ] 以 `mstsc /v:120.118.1.100:5555` 連到 `Linux-01`

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| 開機出現 `No bootable option or device was found` | 錯過「Press any key」 | 機器 → 重設，一開機就連續按鍵 |
| OOBE 不給建 `Administrator` | Windows 11 保留此名稱 | 先建臨時帳號，裝好再啟用內建 Administrator |
| 指令打了沒反應 | 輸入法在「中」 | 按 `Shift` 切到「英」 |
| `/add /domain` 語法錯誤 | `/domain` 位置錯或打成 `\domain` | 寫成 `... /add /domain`，送出前先看畫面 |
| Alternate DNS 被拒 | 與 Preferred 相同 | 留空 |
| 遮罩變成 `0 . 118 . 120` | 用 `Ctrl+A` 清欄位 | 改用連續 `Backspace` |
| OOBE 按鈕被切掉 | 視窗比客體小 | 檢視 → 縮放模式（Host+C）後最大化 |
| 桌布換了沒變 | Windows 快取舊圖 | 設定 → 背景，重新選一次該檔 |
| 桌布文字被裁掉 | 圖尺寸大於客體解析度 | 做 1024×768 的圖 |
| 桌面中文變成方塊 | 沒有新細明體 | 安裝中文（繁體）補充字型，或用 PMingLiU-ExtB |
| 時鐘差好幾小時 | 時區是 Pacific | `tzutil /s "Taipei Standard Time"` |
| `time.ksvs.edu` 校時失敗 | `Linux-01` 沒開機或 `chrony` 沒設好（已確認：`Linux-01` 開機且 `chrony` 設好後，`w32tm /configure` 加 `/resync` 成功） | 先開 `Linux-01` 並設好 `chrony`；在那之前由網域控制站校時 |
| `mstsc` 連 5555 失敗 | 位址不是 `120.118.1.100`，或 `Linux-01` 沒開機、5555 沒在聽 | 確認位址，先開 `Linux-01`，確認 5555 為 True |
| `mstsc` 帳密視窗用網域帳號進不去 | `Linux-01` 的 RDP 帳密是 `grdctl set-credentials` 設的本機帳號 | 選「使用其他帳戶」，輸入 `.\labadmin` 與設定的密碼 |

## 實測範圍摘要

**2026-12-08 補測（用其他機器代替 Notebook-01）**

| 項目 | 結果 | 實際測試的機器 |
| --- | --- | --- |
| §4.4 `net user NBuser Skills2025@ /add`、`net localgroup Users` | 已實測，成功且自動屬於 `Users` | WK-01（Windows 11 Pro，已加入網域） |
| §10 `w32tm /configure /manualpeerlist:time.ksvs.edu ...` 加 `/resync` | 已實測，階層 11、來源 `time.ksvs.edu` | Server-01 |
| §11 `mstsc /v:linux.ksvs.edu:5555`（以名稱） | 已實測，無憑證名稱警告，到 GDM 登入畫面 | Server-01 |
| §11 `Test-NetConnection` 到 5555／443 | 已實測，皆 True | Server-01 |

**仍未實測**（本章其他部分沿用先前 Notebook-01 虛擬機的紀錄，這輪沒有重做，也沒有開 Notebook-01）：

- Notebook-01 本身：改名、固定 IP、加入網域、桌布、啟動資料夾、時區、重開機後驗證（先前的紀錄見上方各節）。
- Notebook-01 → `Linux-01` 的 `mstsc`、Notebook-01 改指 `time.ksvs.edu`、手動調時後立刻校回。
- OpenOffice 安裝與開機自動啟動 Write（沒有安裝檔）、無線網路與電池。
- `NBuser` 的 `/domain` 寫法本輪沒有再測。

## 對應評分

> **第 3 項｜Notebook-xx 桌面文字設定、OpenOffice 軟體安裝 Write、Impress｜10 分**
> 評分說明：1. 藍色新細明體 72 字號、含〈學校名稱〉、〈科別名稱〉、〈崗位號碼〉、〈選手姓名〉等。2. 依指定內容安裝 Office 軟體並於重開機時自動於背景啟動 Write。

> **評分表第 5 項第 2 款**（節錄）｜Notebook-xx 正確加入 AD 且可透過 AD 登入，登入後自動啟動 Edge 瀏覽器及小算盤。

> **評分表第 9 項**｜Notebook-xx 使用 5555 埠遠端桌面連線操控 Linux-xx。

> **第 8 項**｜NTP 功能設定：以 `time.ksvs.edu` 作為服務指向，`Notebook-xx`、實體機與虛擬機之系統時間皆須與其同步。
