# 登入設定、開機自動啟動與 NTP 校時（第 5、8 項）

::: info 本章對應
- 第 8 項：NTP 功能設定，`time.ksvs.edu` 為服務指向，實體機與虛擬機都要與 NTP Server 校時
- 第 5 項延伸：加入網域之所有設備「關閉初次登入動畫」，並「設定登入自動啟動 Edge 瀏覽器和小算盤」
:::

## 1. 關閉初次登入動畫

透過 GPO（建議設在 Default Domain Policy，一次套用到 WK-01 與 Notebook-01）或直接寫入登錄值關閉「正在為您準備」動畫。

### GPO 路徑

```text
電腦設定 → 原則 → 系統管理範本 → 系統 → 登入
  └─ 顯示首次登入動畫（Show first sign-in animation）→ 已停用
```

### PowerShell／命令列（單機或 GPO 登錄原則）

```powershell
$path = "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System"
```

```powershell
New-ItemProperty -Path $path -Name "EnableFirstLogonAnimation" -Value 0 -PropertyType DWord -Force
```

或使用 `reg add`：

```cmd
reg add "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" /v EnableFirstLogonAnimation /t REG_DWORD /d 0 /f
```

## 2. 登入後自動啟動 Edge 與小算盤

### 方法 A：啟動資料夾（最單純）

1. 以要套用的使用者登入，按 `Win + R` 輸入 `shell:startup`。
2. 在開啟的資料夾建立兩個捷徑：
   - `Microsoft Edge` → `"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" https://www.ksvs.edu`
   - `Calculator` → `C:\Windows\System32\calc.exe`

PowerShell 建立方式：

```powershell
$startup = [Environment]::GetFolderPath("Startup")
```

```powershell
$edge = New-Object -ComObject WScript.Shell
```

```powershell
$s1 = $edge.CreateShortcut("$startup\Microsoft Edge.lnk")
```

```powershell
$s1.TargetPath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
```

```powershell
$s1.Arguments = "https://www.ksvs.edu"
```

```powershell
$s1.Save()
```

```powershell
$s2 = $edge.CreateShortcut("$startup\Calculator.lnk")
```

```powershell
$s2.TargetPath = "C:\Windows\System32\calc.exe"
```

```powershell
$s2.Save()
```

### 方法 B：登錄檔 Run 機碼（套用至所有使用者）

`HKLM` 會套用到所有使用者；若只想套用單一帳號（如 Administrator），改寫在 `HKCU` 或使用方法 A。

```powershell
$run = "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run"
```

```powershell
Set-ItemProperty -Path $run -Name "MSEDGE" -Value '"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" https://www.ksvs.edu'
```

```powershell
Set-ItemProperty -Path $run -Name "CALC"  -Value "C:\Windows\System32\calc.exe"
```

### Edge 路徑確認

不同版本可能位於 `Program Files` 或 `Program Files (x86)`：

```powershell
Get-ChildItem "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", "C:\Program Files\Microsoft\Edge\Application\msedge.exe" -ErrorAction SilentlyContinue
```

::: warning Edge 第一次在本機啟動時，自動啟動只會開歡迎精靈（2026-12-12 實測）
若這台的 Edge 從未執行過，登入自動啟動（方法 A 或 B 都一樣）第一次只會打開「歡迎使用 Microsoft Edge」精靈（登入同步資料、Google 資料、隱私聲明等數頁），不會直接顯示首頁；完成精靈後，下一次登入才會直接開啟 `https://www.ksvs.edu`。另外方法 A 與方法 B 是二選一，同時套用會開出兩份 Edge 分頁與兩個小算盤視窗（2026-12-12 在 Server-01 實測）。
:::

## 3. NTP 校時（第 8 項）

NTP 服務由 **Linux-01** 提供，DNS 將 `time.ksvs.edu` 指向 `120.118.1.100`（見 [DNS 伺服器](/guide/dns)）。Server-01、WK-01、Notebook-01 皆為用戶端，不要在 Windows Server 開啟 W32Time NtpServer。

### 用戶端：指向 time.ksvs.edu

在 **Server-01、WK-01、Notebook-01** 的 PowerShell 執行（因包含 `Restart-Service`，請勿貼進 `cmd`）：

```powershell
w32tm /config /manualpeerlist:"time.ksvs.edu,0x8" /syncfromflags:manual /reliable:no /update
```

```powershell
Restart-Service w32time
```

```powershell
w32tm /resync
```

```powershell
w32tm /query /status
```

`w32tm /query /status` 的「來源」應顯示 `time.ksvs.edu`。

![Windows 校時成功：階層 11、參照識別碼 120.118.1.100、來源 time.ksvs.edu](/img/ntp-02-windows-sync.png)

### Linux-01（Fedora）：提供 NTP 服務

::: tip 先決條件，以及別做兩次
這一段要在 Linux-01 已經裝好、`/mnt/rpms` 已經掛上之後才能做（見 [Linux-01 章](/guide/linux) 與 [RPM 套件（二）離線](/guide/linux-rpm-offline)）。它跟 [Linux 章第 6 節](/guide/linux#_6-ntp-時間伺服器) 是同一件事，**兩邊只要做一邊**；兩邊都做，`/etc/chrony.conf` 會多出重複的 `allow` 與 `local stratum` 行（不影響運作，但沒有必要）。
:::

無 Internet 時改用離線套件庫（套件準備見「RPM 套件（一）線上」與「（二）離線」兩章）

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms --setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64 chrony
```

無對外網路時：不要留抓不到的上游，改用本機時鐘當來源（同 Linux 章 §6）

```bash
sudo sed -i 's/^pool /#pool /' /etc/chrony.conf
```

先看是不是已經有 `local stratum`：

```bash
grep '^local stratum' /etc/chrony.conf
```

**沒有輸出**才執行下一條（已經有就跳過，避免重複）：

```bash
echo 'local stratum 10' | sudo tee -a /etc/chrony.conf
```

允許內網用戶端校時：

```bash
echo "allow 192.168.0.0/16" | sudo tee -a /etc/chrony.conf
```

```bash
echo "allow 120.118.0.0/16" | sudo tee -a /etc/chrony.conf
```

```bash
sudo systemctl enable --now chronyd
```

```bash
sudo systemctl restart chronyd
```

說明：剛追加 allow，要 restart 才會載入

```bash
sudo firewall-cmd --permanent --add-service=ntp
```

```bash
sudo firewall-cmd --reload
```

確認有在監聽 123/UDP：

```bash
sudo ss -lunp | grep 123
```

Linux-01 本機用 `chronyc tracking` 檢查狀態；用戶端才用 `chronyc sources` 檢視是否選到 `time.ksvs.edu`。

VirtualBox 預設會讓虛擬機跟宿主機（Server-01）同步時間。Linux-01 本身就是 NTP 伺服器，若評審手動改了 Server-01 的時間，Linux-01 可能被一起拉走，用戶端就會跟著錯的時間校時。要避免這種情形，可在 **Server-01** 上關掉某台虛擬機的時間同步（虛擬機要先**關機**，下面以 Linux-01 為例，WK-01 同理）：

```powershell
& "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" setextradata "Linux-01" "VBoxInternal/Devices/VMMDev/0/Config/GetHostTimeDisabled" 1
```

::: warning 未實測
這行取自 VirtualBox 使用手冊中「關閉 Guest Additions 時間同步」的段落，本指南**沒有在實驗室跑過**，也沒有重做「改時間後再校時」的測試（實驗室裡那次手動改時間後 `w32tm /resync` 回報成功，但時間沒有變回來，原因未查明）。評分前至少確認 `w32tm /query /status` 的來源是 `time.ksvs.edu`。
:::

## 4. 驗證清單

- [ ] 登入時無「正在為您準備」動畫
- [ ] 登入後 Edge 自動開啟 `https://www.ksvs.edu`
- [ ] 小算盤自動開啟
- [ ] `w32tm /query /status` 來源為 `time.ksvs.edu`
- [ ] Linux-01 的 `sudo ss -lunp | grep 123` 顯示 chronyd 監聽 123/UDP
- [ ] 重開機後以上設定仍生效

## 5. 實測紀錄（2026-12-08，WK-01 與 Server-01；Notebook-01 未做）

**初次登入動畫**

- 套用前：`KSVS\Teacher01` 第一次登入時畫面全黑，顯示「This might take a few minutes / Don't turn off your PC」；本機 `Administrator` 第一次登入還多一個「Choose privacy settings」頁。
- 設定方式：在 Server-01 以 `Set-GPRegistryValue` 寫入 `Default Domain Policy`（實測此 GPO 原本在 `Policies\System` 下沒有任何值）：

  ```powershell
  Set-GPRegistryValue -Name "Default Domain Policy" -Key "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" -ValueName EnableFirstLogonAnimation -Type DWord -Value 0
  ```

  這寫入的是上面「GPO 路徑」那條原則對應的同一個登錄值；**GPO 主控台的圖形介面路徑（系統管理範本 → 系統 → 登入）本輪沒有點過**。（舊版本章另外寫了 `DisableLogonBackgroundImage`，它控制的是登入畫面背景圖，不是這個動畫，已經移除。）
- WK-01 執行 `gpupdate /force` 後，`Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System"` 顯示 `EnableFirstLogonAnimation : 0`。
- 套用後：`KSVS\Student02` 第一次登入只出現「Preparing Windows」轉圈，沒有全螢幕的「This might take a few minutes」，約 40 秒內進到桌面。

**登入自動啟動 Edge 與小算盤**

- 本輪只實測方法 B（`HKLM\...\Run`，兩個值寫入後 `Get-ItemProperty` 回 `MSEDGE`／`CALC`，`msedge.exe` 路徑在 `Program Files (x86)` 下存在）。方法 A（啟動資料夾）本輪未做。
- `KSVS\Student02` 第一次登入：Edge 自動開啟 `https://www.ksvs.edu`、小算盤自動開啟；重開機後 `KSVS\Administrator` 登入同樣兩者都啟動。

**NTP（以 Windows 用戶端 Server-01 測試，Linux-01 開機）**

- 套用前 Server-01 為階層 1、來源 `Local CMOS Clock`（網域主要控制站預設）。
- 執行本章「用戶端」的四個指令後：`w32tm /resync` 成功，`w32tm /query /status` 顯示階層 11、參照識別碼 `0x78760164`（來源 IP `120.118.1.100`）、來源 `time.ksvs.edu,0x8`。階層 11 是 Linux-01 的 `local stratum 10` 加 1。
- 改用 `w32tm /configure /manualpeerlist:time.ksvs.edu /syncfromflags:manual /update` 加 `w32tm /resync` 也成功（來源顯示 `time.ksvs.edu`、階層 11）。
- `w32tm /stripchart /computer:time.ksvs.edu /samples:3 /dataonly` 在時間一致時偏移約 +0.02 秒。
- **手動調時情境結果不明確**：在 Server-01 把時間調慢 2 分鐘後 `w32tm /resync` 回報成功，但幾秒後時間仍是被調慢的值；之後另一次檢查看到 Server-01 比 `time.ksvs.edu` 快約 9 分鐘（`stripchart` 偏移 −563 秒），w32time 自行把它校回（偏移 +0.008 秒）。原因沒有查明；推測與 Linux-01 的 VirtualBox Guest Additions 時間同步有關（見第 3 節最後一段的提醒），但**沒有驗證**。
- WK-01 與 Notebook-01 本身改指 `time.ksvs.edu` **未實測**（需兩台虛擬機同時開機）。

## 對應評分

> **第 8 項｜NTP 功能設定｜10 分**
> 測試時以手動異動系統時間，每部實體／虛擬機需能自動或輸入指令與 NTP Server 校時。
> **第 5 項延伸**：關閉初次登入動畫、登入自動啟動 Edge 與小算盤。
