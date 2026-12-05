---
next: false
---

# Notebook-01 與 OpenOffice（第 3 項，10 分）

::: info 本章對應
第 3 項：Notebook-01 桌面文字設定，以及 OpenOffice 軟體安裝（僅 Write、Impress），開機時可自動於背景啟動 Write。
:::

## 1. 系統與命名

筆記型電腦安裝 **Windows 10 專業版（含）以上**，電腦名稱設為 `Notebook-01`，管理帳號為 `Administrator`。

| 設定 | 值 |
| --- | --- |
| 電腦名稱 | `Notebook-01` |
| 網路 | 無線，連 WAN 網段 |
| IP | `120.118.1.200/24`（固定） |
| 帳號 | `Administrator`、`NBUser` |

```powershell
# 內建 Administrator 預設停用，要先設密碼並啟用（附表 A 要求管理帳號是 Administrator）
net user Administrator Skills@2025
net user Administrator /active:yes

net user NBUser Skills2025@ /add
net localgroup Users NBUser /add

# 無線網卡命名成附表 A 的 WAN（不要寫死 ifIndex）
Get-NetAdapter | Format-Table ifIndex, Name, InterfaceDescription, Status
Get-NetAdapter | Where-Object InterfaceDescription -like '*Wireless*' |
    Rename-NetAdapter -NewName "WAN"

Rename-Computer -NewName "Notebook-01" -Force -Restart
```

## 2. 網路設定：固定 WAN 位址

附表 A 指定 Notebook-01 使用 WAN 靜態位址 `120.118.1.200/24`（非 DHCP）。加入網域前先設妥 IP、閘道與 DNS（Windows DNS 預設監聽所有介面，在 WAN 側直接指向 `120.118.1.1` 即可解析 `ksvs.edu`）：

```powershell
# 無線網卡改名成 WAN（不要寫死 ifIndex）
Get-NetAdapter | Where-Object InterfaceDescription -like '*Wireless*' |
    Rename-NetAdapter -NewName "WAN"

# 靜態 IP：閘道指 Server 的 WAN，DNS 直接用 Server 的 WAN 位址
New-NetIPAddress -InterfaceAlias "WAN" -IPAddress 120.118.1.200 -PrefixLength 24 -DefaultGateway 120.118.1.1
Set-DnsClientServerAddress -InterfaceAlias "WAN" -ServerAddresses 120.118.1.1
```

驗證三項皆通再加入網域：

```powershell
ipconfig /all                       # 確認 120.118.1.200 / gw .1 / DNS .1
nslookup ksvs.edu 120.118.1.1      # 解析得到 192.168.1.254
Test-NetConnection 120.118.1.1 -Port 53
```

## 3. 加入網域

第 5 項要求 `Notebook-01` 加入 AD 並可用 AD 登入（若無線網段另有 DHCP，確認 DNS 選項亦指向 `120.118.1.1`）：

```powershell
Add-Computer -DomainName "ksvs.edu" -Credential (Get-Credential) -Restart
```

## 4. 桌面文字設定

桌面須顯示以下四行文字，字型為**藍色（`#0000FF`）新細明體（PMingLiU）、72 號（pt）**：

```text
學校名稱：岡山農工
科別名稱：資訊科
崗位號碼：01
選手姓名：王小明
```

### 用小畫家或 WordPad 製作桌布

1. 開啟 **小畫家**，將畫布調整為合適尺寸（如 1024×768）。
2. 以文字工具輸入四行文字，設為新細明體、72 pt、藍色（也可先在 WordPad 輸入並設定格式，再以 `Win + Shift + S` 截圖貼入小畫家）。
3. 存成 `C:\Users\Public\Desktop-Text.png`。
4. 對圖片按右鍵 → **設成桌面背景**。

若評分驗收帳號（如 `KSVS\Teacher01`）與設定帳號不同，透過 `HKCU` 設定的桌布在切換帳號後不會套用，可改用 PowerShell 寫入機碼原則，或直接以驗收帳號登入設定：

```powershell
$img = "C:\Users\Public\Desktop-Text.png"

# ⚠ HKCU 只對「目前登入的這個帳號」有效。
# 題目最後是用 KSVS\Teacher01 登入驗收，所以要在該帳號下設定，或用 HKLM 對所有使用者：
New-Item -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" -Force | Out-Null
Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" `
                 -Name Wallpaper -Value $img
Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" `
                 -Name WallpaperStyle -Value "10"   # 填滿
rundll32.exe user32.dll,UpdatePerUserSystemParameters
```

## 5. 安裝 OpenOffice

試題限定**僅安裝 Writer 與 Impress**，切勿選擇「完整安裝」（多安裝 Calc、Draw、Base、Math 會扣分）。

1. 執行 OpenOffice 安裝程式。
2. 選擇安裝類型時選 **自訂**。
3. 取消 Calc、Draw、Base、Math，只保留 **Writer** 與 **Impress**，完成安裝。

安裝完成後，開始功能表應僅有：

```text
OpenOffice Writer
OpenOffice Impress
```

## 6. 開機自動於背景啟動 Write

將捷徑放進所有使用者的啟動資料夾（`shell:common startup`，換帳號登入同樣生效），並加 `--minimized` 以最小化方式啟動（工作管理員可見 `soffice` 程序且不遮擋桌面）：

```powershell
# 「所有使用者」的啟動資料夾，換帳號登入也會生效
$startup = [Environment]::GetFolderPath("CommonStartup")
$sh = New-Object -ComObject WScript.Shell
$lnk = $sh.CreateShortcut("$startup\OpenOffice Writer.lnk")
$lnk.TargetPath = "C:\Program Files (x86)\OpenOffice 4\program\soffice.exe"
$lnk.Arguments  = "--writer --minimized"
$lnk.WindowStyle = 7   # 最小化
$lnk.Save()
```

## 7. 桌面與連線確認

- [ ] 桌面四行文字，藍色新細明體 72 號
- [ ] 只有 Writer 與 Impress
- [ ] 開機後 Write 已在背景執行
- [ ] 可用 `KSVS\Teacher01` 登入
- [ ] 可用 5555 埠遠端桌面連到 Linux-01
- [ ] 瀏覽器首頁為 `https://www.ksvs.edu`

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| 桌面文字不是藍色 | 只改了字型未改色彩 | 重新設定色彩 `#0000FF` |
| 字太小 | 單位誤選為像素（px）而非 pt | 字級設為 72 pt |
| 多裝了 Calc | 選了完整安裝 | 移除後重裝，改選自訂安裝 |
| Write 未自動啟動 | 捷徑放錯資料夾 | 放至 `shell:startup`（目前使用者）或 `shell:common startup`（所有使用者） |
| 無線連不上網域 | DNS 設定不正確 | 確認 DNS 指向 Server-01 |

## 對應評分

> **第 3 項｜Notebook-01 桌面文字設定、OpenOffice 軟體安裝 Write、Impress｜10 分**
> 藍色新細明體 72 字號、含學校名稱／科別名稱／崗位號碼／選手姓名；僅安裝 Write、Impress，開機時自動於背景啟動 Write。
