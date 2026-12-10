# 主機命名、磁碟與網路（第 4、5 項）

::: info 本章對應
- 第 4 項：實體機名稱 `Server-01`、硬碟容量與標籤
- 第 5 項：電腦管理者、使用者、網路介面的名稱、IP Address、PowerShell 腳本
:::

## 1. 變更電腦名稱

務必在升級網域控制站前完成改名；升級後再變更須執行 `netdom renamecomputer` 並調整 DNS 與 SPN，失敗風險高。

### 圖形介面

1. 開啟 **伺服器管理員** → 左側 **本機伺服器**（或按 `Win + R` 輸入 `sysdm.cpl`）。
2. 點選「電腦名稱」右側的值 → 按 **變更**。
3. 將原本的隨機名稱改為 `Server-01`（01 請換成自己的崗位號碼）→ 按 **確定**。
4. 出現重新啟動提示時按 **確定**，關閉視窗並重新開機。

![系統內容：紅框為「變更」按鈕](/img/system-basics-01-sysdm.png)

![電腦名稱變更對話框：紅框為原本的隨機名稱](/img/system-basics-02-rename-dialog.png)

![紅框內已填入新的電腦名稱](/img/system-basics-03-rename-typed.png)

![重新啟動提示對話框](/img/system-basics-04-rename-confirm.png)

### PowerShell

```powershell
Rename-Computer -NewName "Server-01" -Force
```

```powershell
Restart-Computer -Force
```

## 2. 磁碟容量與標籤

| 磁碟機 | 容量 | 標籤 |
| --- | --- | --- |
| C: | 150 GB | `System` |
| D: | 其餘全部（約 362 GB） | `VMachine` |

C: 不會自動命名為 `System`，D: 也可能尚未格式化而顯示為 RAW。標籤請依試題規定輸入 `VMachine`（V、M 大寫），大小寫不符可能被扣分。

::: tip 用 diskpart 安裝時，標籤與格式都已經做好
若安裝章採用 **diskpart 流程**（`format quick fs=ntfs label=System` /
`label=VMachine`），全新系統的 C: 已標示 `System`、D: 已是 NTFS `VMachine`，
本節只要開啟磁碟管理**核對**即可，不需要再改名或格式化。下面「D: 為 RAW」
與格式化步驟只適用於 **GUI 新增** 建立的磁碟分割。
:::

![磁碟管理：C: 為 149 GB NTFS，紅框的 D: 為 362 GB RAW](/img/system-basics-07-diskmgmt.png)

### 圖形介面

1. `Win + R` 輸入 `diskmgmt.msc` 開啟磁碟管理，確認 D: 為 362 GB 的主要資料分割。
2. 處理 C:：右鍵 → **內容** → 磁碟機標籤填 `System`（不要格式化）。
3. 處理 D:，依狀態選擇：
   - **未配置空間** → 右鍵 **新增簡單磁碟區**
   - **RAW**（已有磁碟區但無檔案系統）→ 右鍵 **格式化**
   - **已是 NTFS** → 右鍵 **內容** 修改標籤即可，不要格式化
4. 磁碟區標籤輸入 `VMachine`、檔案系統選 NTFS、勾選「執行快速格式化」→ **確定**。

若 `D:` 被光碟機占用，先對光碟機按右鍵 → **變更磁碟機代號及路徑** 改為 `Y:` 等其他代號，再將資料磁碟指定為 `D:`。

![格式化 D:：紅框的磁碟區標籤填入 VMachine，檔案系統為 NTFS](/img/system-basics-09-format-label.png)

![格式化警告確認視窗](/img/system-basics-10-format-confirm.png)

![格式化完成：紅框顯示 VMachine (D:) NTFS](/img/system-basics-11-disk-formatted.png)

### PowerShell

::: danger 先確認狀態，再決定要不要執行 Format-Volume
`Format-Volume` 會清空 D: 且無法復原。僅在 `Get-Volume` 顯示 D: 為 RAW 或無檔案系統時，才執行下面標明「才需要格式化」的那一段；D: 已是 NTFS 就**跳過它**。
:::

先看目前狀態，決定走哪一條：

```powershell
Get-Volume | Format-Table DriveLetter, FileSystemLabel, FileSystem, Size
```

C: 只改標籤（不要格式化系統碟）

```powershell
Set-Volume -DriveLetter C -NewFileSystemLabel "System"
```

情況一：D: 已是 NTFS → 只改標籤（安全）

```powershell
Set-Volume -DriveLetter D -NewFileSystemLabel "VMachine"
```

情況二：D: 是 RAW／空白的資料磁碟才需要格式化（**會清空**）。只有 `Get-Volume` 顯示 D: 為 RAW 時才執行這一行：

```powershell
Format-Volume -DriveLetter D -FileSystem NTFS -NewFileSystemLabel "VMachine" -Confirm:$false
```

## 3. 網路介面名稱與 IP

### 介面命名規則

Server-01 的兩張網卡皆須依規定重新命名並設定 IP：

| 網卡 | 網卡來源 | 名稱 | IP |
| --- | --- | --- | --- |
| 外網 | 實體網卡 | `WAN` | 120.118.1.1/24 |
| 內網 | VirtualBox 的 Host-Only 虛擬網卡 | `LAN` | 192.168.1.254/24 |

競賽機兩張皆為實體網卡；本指南實作環境以實體網卡作為 WAN（Linux-01 橋接此側）、VirtualBox Host-Only 網卡作為 LAN（WK-01 接此側）。Host-Only 預設位址為 `192.168.56.1`，須改為 `192.168.1.254` 並停用 VirtualBox 內建 DHCP（改由 Server-01 的 DHCP 角色發放，見 [DHCP 伺服器](/guide/dhcp)）。

::: danger 請先安裝 VirtualBox，再進行本節
Host-Only 網卡與 `VBoxManage.exe` 由 VirtualBox 提供。尚未安裝時，請先完成 [VirtualBox 建置虛擬機](/guide/virtualbox) 的安裝步驟（含 VC++ 2019 x64）再回來。

**全新安裝的 Server-01 預設只有一張網卡**（實測為 `Intel(R) 82574L`），
`Get-NetAdapter` 不會出現 Host-Only；沒有虛擬機需求的機器（實體競賽機）則兩張都是實體網卡，不需要做 Host-Only 這一步。
:::

每次執行 `hostonlyif create` 都會新增一張網卡（如 `Adapter #2`），先用 `list` 確認尚未建立再執行；若已重複建立，以 `hostonlyif remove` 刪除多餘網卡：

::: tip VirtualBox 7.2 安裝後通常已經有一張，不用再 create
實測 VirtualBox 7.2.22 安裝完成後 `list hostonlyifs` 已有
`VirtualBox Host-Only Ethernet Adapter`（IP `192.168.56.1`、**DHCP 已停用**、
Status Up）。這種情況**不要再跑 `hostonlyif create`**，直接改名與改 IP 即可；
`dhcpserver modify ... --disable` 也不需要。真的要建立時才執行下方 `create`。
:::

```powershell
$vbm = "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
```

先看有沒有：

```powershell
& $vbm list hostonlyifs
```

只有在上面完全沒有輸出時才會建立（已經有一張就什麼都不做）：

```powershell
if (-not (& $vbm list hostonlyifs | Select-String '^Name:')) {
    & $vbm hostonlyif create
}
```

取「第一張」的實際名稱（可能是 `...Adapter #2`）。用 `@()` 包起來，一張或多張都能正確取到（原因見 [VirtualBox 章](/guide/virtualbox) 同一段的說明）：

```powershell
$lan = @(& $vbm list hostonlyifs | Select-String '^Name:')[0].Line.Trim().Substring(5).Trim()
```

確認有取到名稱（印出空白就不要往下做）：

```powershell
Write-Host "使用中的 Host-Only 介面：$lan"
```

```powershell
& $vbm hostonlyif ipconfig "$lan" --ip 192.168.1.254 --netmask 255.255.255.0
```

內建 DHCP 若是 Enabled 才需要關（正確旗標是 --disable，不是 --enable off）

```powershell
& $vbm dhcpserver modify --ifname "$lan" --disable
```

### 圖形介面

1. **控制台** → **網路和共用中心** → **變更介面卡設定**。
2. 辨識網卡：`VirtualBox Host-Only Ethernet Adapter` 為 LAN，實體網卡（如「乙太網路」）為 WAN。
3. 選取網卡按 `F2`，分別改名為 `LAN` 與 `WAN`。
4. 右鍵 → **內容** → **網際網路通訊協定第 4 版 (TCP/IPv4)** → **內容**。
5. 選「使用下列的 IP 位址」，依下表填入（`/24` 對應遮罩 `255.255.255.0`，預設閘道留空）。若 `LAN` 已由 `VBoxManage` 設好 IP，確認無誤按 **取消** 即可。

| 網卡 | IP | 遮罩 | 預設閘道 |
| --- | --- | --- | --- |
| `WAN` | `120.118.1.1` | `255.255.255.0` | 留空 |
| `LAN` | `192.168.1.254` | `255.255.255.0` | 留空 |

![網路連線：紅框選取要改名的網卡](/img/system-basics-ncpa.png)

![網卡內容：選取紅框的 IPv4 與「內容」](/img/system-basics-ipv4-select.png)

![IPv4 內容：紅框選取「使用下列的 IP 位址」](/img/system-basics-05-ncpa-ipv4.png)

### PowerShell

先看介面索引與名稱，認出哪張是 Host-Only（LAN）、哪張是實體網卡（WAN）

```powershell
Get-NetAdapter | Format-Table ifIndex, Name, InterfaceDescription, Status
```

改名：不要寫死 ifIndex（每台機器不一樣），用描述去抓物件
實測不同次安裝 Host-Only 的 ifIndex 出現過 11、9，寫死會把 WAN 誤改成 LAN：

```powershell
Get-NetAdapter | Where-Object InterfaceDescription -like '*Host-Only*' | Rename-NetAdapter -NewName "LAN"
```

WAN 是實體網卡，描述**每台機器都不一樣**。本指南實驗機的是 `Intel(R) 82574L`，所以下面寫 `*82574L*`；請換成你在第一個表格看到的實體網卡描述關鍵字（例如 `*I219*`、`*Realtek*`）。關鍵字對不到時這一行**不會報錯，也不會改名**，所以一定要做下一步確認：

```powershell
Get-NetAdapter | Where-Object InterfaceDescription -like '*82574L*' | Rename-NetAdapter -NewName "WAN"
```

確認兩張都改好了：

```powershell
Get-NetAdapter | Format-Table Name, InterfaceDescription, Status
```

預期：`Name` 欄有 `LAN` 與 `WAN` 兩列。沒有 `WAN` 就是上一行的關鍵字沒對到，換成正確的描述再執行一次。

![hostonlyifs、Get-NetAdapter ifIndex 與 LAN 位址對照](/img/system-basics-14-ifindex.png)

請勿猜測 `-InterfaceIndex` 編號：每台機器、每次重裝的索引值都可能不同（實測 Host-Only 在不同次安裝分別是 `11` 與 `9`，WAN 分別是 `4` 與 `5`；**全新安裝第一次就是 `11`**），寫錯如 `7` 會回報「找不到內容『InterfaceIndex』等於『7』」，建議一律以 `InterfaceDescription` 或 `-Name` 比對。

::: tip 改名後 `Name` 才變 `LAN`／`WAN`
尚未改名時，`Get-NetAdapter` 的 `Name` 欄顯示的是 Windows 預設名稱（如
`乙太網路`），Host-Only 的字樣只出現在 `InterfaceDescription`。用
`InterfaceDescription -like '*Host-Only*'` 才抓得到；用 `-Name` 會抓不到。
:::

位址：LAN 已由 VBoxManage 設好，先確認；WAN 這張實體網卡才是這裡要填的：

```powershell
Get-NetIPAddress -AddressFamily IPv4 | Format-Table InterfaceAlias, IPAddress, PrefixLength
```

LAN 沒有 192.168.1.254 時才需要這一行（已經有值就會報 already exists）

```powershell
New-NetIPAddress -InterfaceAlias "LAN" -IPAddress 192.168.1.254 -PrefixLength 24
```

WAN 一定要自己設，預設閘道留空：

```powershell
New-NetIPAddress -InterfaceAlias "WAN" -IPAddress 120.118.1.1 -PrefixLength 24
```

![WAN 120.118.1.1 已生效；下方紅字為重複設定 LAN IP 的 already exists 錯誤](/img/system-basics-15-lan-exists.png)

若 `VBoxManage hostonlyif ipconfig` 已設過 `192.168.1.254`，再以 `New-NetIPAddress` 重設會回報 `Instance MSFT_NetIPAddress already exists`（錯誤 87）。請先執行 `Get-NetIPAddress`，若已有位址即可略過。

![改名完成：WAN 與 LAN 皆為 Up，IP 分別為 120.118.1.1 與 192.168.1.254](/img/system-basics-06-adapters-renamed.png)

### 為什麼兩張網卡都不設預設閘道

Server-01 本身就是兩個網段之間的閘道，`120.118.1.0/24` 與 `192.168.1.0/24` 皆直接相連，兩張網卡的預設閘道都要留空。若填入閘道，封包會被誤送上游或形成路由迴圈。預設閘道只需設在用戶端：WK-01 指向 `192.168.1.254`，Linux-01 指向 `120.118.1.1`。

## 4. 讓兩個網段互通（WK-01 ↔ Linux-01）

WK-01 在 LAN（`192.168.1.0/24`），Linux-01 在 WAN（`120.118.1.0/24`）。兩張網卡不會自動轉送封包，Server-01 必須啟用 IPv4 路由，否則 WK-01 連不到 `https://linux.ksvs.edu` 也無法校時。

### 做法一：啟用兩張網卡的 IPv4 轉送

![安裝 Routing 角色回報 Success](/img/net-21-routing.png)

![兩張網卡的 IPv4 Forwarding 皆為 Enabled](/img/net-22-forwarding.png)

![Server-01 ping Linux-01（120.118.1.100），0% 遺失](/img/net-23-ping-linux.png)

```powershell
Install-WindowsFeature -Name Routing -IncludeManagementTools
```

本次實測 Restart Needed 是 False（沒有要求重開機）；若你的畫面顯示 True，
先重開機再往下做（True 的情形本次沒有重現）
兩張網卡都要開 Forwarding：

```powershell
Get-NetIPInterface -AddressFamily IPv4 | Set-NetIPInterface -Forwarding Enabled
```

持久化（重開機也有效）

```powershell
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters" -Name "IPEnableRouter" -Value 1 -Type DWord
```

這次查詢只是「設定當下」：

```powershell
Get-NetIPInterface -AddressFamily IPv4 | Format-Table InterfaceAlias, Forwarding -Auto
```

::: danger 設定完務必重開機複查
`IPEnableRouter` 於開機時讀取。請重開機後再查一次，確認兩張網卡仍為 `Enabled`，並在 WK-01 測試 `ping 120.118.1.100` 與 `curl https://linux.ksvs.edu`：

```powershell
Restart-Computer -Force
```

重開後：

```powershell
Get-NetIPInterface -AddressFamily IPv4 | Format-Table InterfaceAlias, Forwarding -Auto
```

:::

### 做法二：用 RRAS 設定 LAN 路由

::: warning 與做法一二選一，且未實測
做法一已經足夠，本指南的截圖與測試都是做法一。做法二是替代方案，**本指南沒有實測**；不要兩種都做（RRAS 啟動後會自己管理轉送設定）。
:::

```powershell
Install-WindowsFeature -Name RemoteAccess,Routing -IncludeManagementTools
```

接著到 **伺服器管理員 → 工具 → 路由及遠端存取** → 對伺服器按右鍵 **設定並啟用路由及遠端存取** → 選 **自訂設定** → 勾選 **LAN 路由** → 完成 → **啟動服務**。

::: danger 本題不要開啟 NAT
若對 LAN→WAN 開啟 NAT，WK-01 連線到 Linux-01 時來源 IP 會變成 Server-01 的 WAN IP，導致 `linux.ksvs.edu`（僅放行 `192.168.1.190`）回傳 403。兩個網段請使用純路由，不要開啟 NAT。本題不需內網連外；若有對外需求，應另由 WAN 上游處理。
:::

### 驗證（在 WK-01 上）

這一段要等 WK-01 與 Linux-01 都建好之後才能做（見 [VirtualBox 章](/guide/virtualbox)、[Linux-01 章](/guide/linux) 與 [WK-01 章](/guide/wk)）。第一次照順序讀到這裡時先跳過，最後再回來驗證。

```powershell
ping 120.118.1.100
```

```powershell
curl.exe -u root:Skills@2025 https://linux.ksvs.edu/
```

```powershell
w32tm /query /status
```

三項皆通才算完成路由設定。同時確認 Linux-01 的預設閘道指向 Server-01 的 WAN（`120.118.1.1`），否則封包無法回傳至 LAN。

## 5. DNS 指向自己

升級網域控制站前，將 LAN 網卡的 DNS 設為 `127.0.0.1`（或 LAN IP）；WAN 網卡不用設 DNS。

```powershell
Set-DnsClientServerAddress -InterfaceAlias "LAN" -ServerAddresses 127.0.0.1
```

## 6. 確認設定

```powershell
hostname
```

```powershell
ipconfig /all
```

預期結果：

```text
Server-01

LAN: IPv4 192.168.1.254  遮罩 255.255.255.0
WAN: IPv4 120.118.1.1    遮罩 255.255.255.0
DNS: 127.0.0.1
```

![ipconfig 確認：WAN 120.118.1.1、LAN 192.168.1.254，遮罩皆為 255.255.255.0](/img/system-basics-13-ipconfig.png)

## 7. 設定 PowerShell 執行原則

後續評分需執行 `RemoveID.ps1`，先設好執行原則以免遭到封鎖：

```powershell
Set-ExecutionPolicy RemoteSigned -Scope LocalMachine -Force
```

## 對應評分

> **第 4 項**：實體機名稱 `Server-01`、C: 150 GB、D: 標籤 `VMachine`。
> **第 5 項**：電腦與網路介面名稱、IP Address 設定正確，PowerShell 腳本可執行。
