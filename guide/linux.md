# Linux-01（Fedora）

::: info 本章對應
- 第 4 項：VirtualBox 虛擬機 `Linux-01`、磁碟 50 GB、建置於 `D:\VMachine`
- 第 5 項：`Lab01`–`Lab70`、`LabGroup`、`/bin/bash`
- 第 6 項：`linux.ksvs.edu` HTTPS 站台，僅 root 可瀏覽
- 第 8 項：NTP 校時
- 第 9 項：以 5555 埠遠端桌面操控
:::

## 1. 建立虛擬機

在 VirtualBox 建立虛擬機（磁碟務必建於 `D:\VMachine\Linux-01\`，網路改用橋接至 WAN 網卡，切勿使用預設 NAT 或 Host-Only）：

| 設定 | 值 |
| --- | --- |
| 名稱 | `Linux-01` |
| 類型／版本 | Linux / Fedora (64-bit) |
| 記憶體 | 2048 MB 以上 |
| 硬碟 | 50 GB（VDI，動態配置） |
| 存放位置 | `D:\VMachine\Linux-01\` |
| 網路 | **橋接介面卡（Bridged）**，綁定接 WAN（`120.118.1.0/24`）的實體網卡 |

### 確認要橋接哪張網卡

確認 IPv4 為 `120.118.1.1` 的網卡即為 WAN 網卡（切勿選成 `192.168.1.254` 的 Host-Only）：

- 圖形介面：按 `Win + R` 輸入 `ncpa.cpl`，查看哪張網卡的狀態顯示 `120.118.1.1`。
- 或用 `ipconfig`：

```powershell
ipconfig | Select-String -Pattern "adapter","IPv4"
```

- 列出 VirtualBox 偵測到的橋接介面名稱：

```powershell
& "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" list bridgedifs | Select-String "Name:|IPAddress:|Status:"
```

![list bridgedifs：紅框顯示實體網卡名稱與 120.118.1.1](/img/linux-10-bridged-wan.png)

::: warning 巢狀虛擬化下橋接清單可能為空
較早一次在 Proxmox 虛擬機內安裝 VirtualBox 時，看過 `list bridgedifs` 空白；原因推測是橋接驅動程式 `VBoxNetLwf` 未註冊成功（**未查證**）。後來重裝的 VirtualBox 7.2.22 `list bridgedifs` 正常列出網卡，所以不是每次都會發生。若真的空白，切勿改用 Host-Only 或 Internal Network（會與附表 A 的 `120.118.1.100` 衝突），可以系統管理員身分嘗試重裝驅動程式（**下面的 `netcfg` 指令未實測**）：

以管理員身分執行（路徑依實際安裝位置）

```cmd
netcfg -v -l "C:\Program Files\Oracle\VirtualBox\drivers\network\netlwf\VBoxNetLwf.inf" -c s -i oracle_vboxnetlwf
```

:::

::: danger 安裝完成先退出 ISO 再開機
安裝完成後若未卸載光碟機的 ISO，重開機可能再次進入 Live 環境（所有設定於重開後都會消失）。請先關機，至 **VirtualBox → 設定 → 儲存裝置** 移除 ISO 後再從硬碟開機。
:::

Fedora Workstation 安裝程式不含 root／使用者設定頁；初次開機於 Initial Setup 建立一名管理員使用者後，可用以下指令設定 root 密碼：

```bash
sudo passwd root
```

建立後若要修正介面卡設定，先關機再改並以 `showvminfo` 確認：

```powershell
$vbm = "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
```

```powershell
& $vbm controlvm "Linux-01" acpipowerbutton
```

說明：等 VMState 變成 poweroff

引號內的 `Intel(R) 82574L Gigabit Network Connection` 是本指南實驗機的網卡名稱，**你的機器不會一樣**：請換成上面 `list bridgedifs` 列出、接 WAN 的那張的 `Name`。名稱不對時 VBoxManage 只會印警告（`doesn't seem to exist`），不會真的橋接。

```powershell
& $vbm modifyvm "Linux-01" --nic1 bridged --bridgeadapter1 "Intel(R) 82574L Gigabit Network Connection"
```

```powershell
& $vbm showvminfo "Linux-01" --machinereadable | Select-String 'nic1=|bridgeadapter1='
```

![showvminfo：紅框顯示 nic1=bridged 與 bridgeadapter1 為 Intel 82574L](/img/linux-23-nic-bridged.png)

### 安裝畫面

Fedora 43 Workstation 安裝程式共四個步驟：Welcome → Installation method → Storage configuration → Review and install。

::: danger 開機選單預設是「Test this media」，在 VirtualBox 內這項媒體檢查失敗並停止開機
Fedora-Workstation-Live-43 開機時會先出現 GRUB 選單，**預設反白的是第二項**（前面有 `*`）：

![Fedora Live 的 GRUB 選單：第一項 Start Fedora-Workstation-Live，第二項 Test this media & start（預設反白）](/img/linux-grub-menu.png)

直接等倒數或按 Enter，會執行媒體檢查。在 VirtualBox 內以 `host:E:` 掛載這片 ISO 時，檢查**失敗後停止開機**，沒有進到圖形安裝程式：

```text
Supported ISO: no
Checking: 100.0%
The media check is complete, the result is: FAIL.
It is not recommended to use this media.
dracut-initqueue: Warning: Media check failed! ... System will halt in ...
```

檢查為什麼失敗**未查明**（同一片媒體在較早的實作中可以安裝）。畫面上有 `Supported ISO: no`（checkisomd5 的訊息，含意本指南未確認）。以上只代表我們用的這片 ISO（`Fedora-Workstation-Live-43-1.6`），考場提供的光碟不一定如此，請以開機時實際看到的選單為準。

**不按任何鍵也一樣：** 選單倒數結束後會自動開機進入預設的第二項，同樣跑媒體檢查（實測：啟動虛擬機後約 1 分鐘內畫面已在跑媒體檢查，未精確計時；檢查跑到 100% 後顯示 `FAIL` 並停止）。所以**必須在倒數結束前**按鍵。

**避開的做法（已實測）：** 在選單上按 `↑` 選第一項 `Start Fedora-Workstation-Live`（開頭出現 `*`）再按 Enter，就不會執行媒體檢查。實測依序出現 Fedora 標誌畫面、GNOME Live 桌面（約 100 秒），再從「Welcome to Fedora Linux」視窗點 `Install Fedora Linux…` 進入安裝程式，安裝程式初始化約 2 分鐘，整個安裝約 15 分鐘（2048 MB 記憶體、vmsvga）。另一個做法是在選單上按 `e`，把 `rd.live.check` 刪掉後按 `Ctrl+X`，沒有測試。

兩個重裝／巢狀實測補充（2026-12-12）：安裝中途中止後重裝同一台虛擬機時，第二步「Installation method」會改預選「Share disk with other operating systems」並警告可用空間不足，務必改選 **Use entire disk** 再往下（與上方步驟 2 的確認相同）。另外在巢狀環境且磁碟很慢時，Anaconda 可能長時間停在「Installing software」，甚至顯示「Install to Hard Drive Is Not Responding」：2026-12-12 實測宿主寫入約 0.2 MB/s，`VMSVGA` 停在 2%、改 `VBoxVGA` 停在 12%，各等 50 分鐘以上都沒裝完（磁碟正常時同樣設定約 15 分鐘裝好，見 [VirtualBox 章](/guide/virtualbox)）。遇到時先看宿主磁碟有沒有在寫入，再判斷是卡死還是單純慢。
:::

::: tip 安裝畫面的實測補充
- 巢狀環境下 GNOME 反應很慢，點擊後常要等 15～60 秒才有畫面變化，請耐心等待，不要連點。
- 安裝完成頁只有一顆按鈕 `Exit to live desktop`，文字寫「reboot your system」但**沒有重新啟動按鈕**。
- 此時若光碟 ISO 仍掛著而重開機，會再回到 Live 的 GRUB 選單並自動進入「Test this media」（實測 `controlvm reset` 後 10 秒內即見到）。請先關機、退出 ISO 再開機。
:::

![歡迎畫面：紅框「Install Fedora Linux…」](/img/linux-02-installer-welcome.png)

![Welcome 頁：語言選 English (United States)、鍵盤 us，按紅框「Next」](/img/linux-05-language.png)

![Installation method：紅框確認 53.7 GB 磁碟與 Use entire disk](/img/linux-06-method.png)

![Storage configuration：取消或不勾紅框的 Encrypt my data](/img/linux-07-storage.png)

![Review and install：確認 sda 53.7 GB、btrfs 後按「Erase data and install」](/img/linux-08-review.png)

![安裝進行中畫面](/img/linux-09-progress.png)

### 首次開機：Initial Setup

照上面「先退出 ISO」開機後，進入的是 GNOME Initial Setup（實測依序出現的頁面）：

1. **Welcome**：語言 English (United States)。
2. **Typing**：鍵盤 English (US)。
3. **Privacy**：`Location Services` 與 `Automatic Problem Reporting` 預設都是開啟，按 Next。
4. **Time Zone**：**必須選了城市 Next 才會變成可按**。虛擬機沒有網路、無法自動偵測，請在搜尋框輸入 `Taipei`，選 `Taipei, Taiwan`。
5. **Third-Party Repositories**：按 Next。
6. **About You**：填 Full Name 與 Username（實測用 `labadmin`）。
7. **Password**：`Password` 與 `Confirm Password` 兩欄都要填，相同才能按 Next（實測用 `Skills@2025`；兩欄都顯示成點，按眼睛圖示可確認內容）。
8. 出現 **All done!** → 按 `Start Using Fedora Linux`，進入桌面；第一次會跳出 `Welcome to Fedora Linux 43` 視窗，按 `Skip`。

桌面剛出現時畫面是空的，等幾秒。這個管理員使用者在 `wheel` 群組（`id labadmin` 實測為 `groups=1000(labadmin),10(wheel)`），所以可以用 `sudo`。

::: tip 怎麼打開終端機
實測（用遠端主控台送鍵）：按 `Ctrl + Alt + T` 後畫面停在「活動」總覽，沒有看到終端機；這可能與送鍵方式或剛登入、系統還很慢有關，**實體鍵盤是否也如此未確認**。可改按 `Super`（Windows 鍵）或點左上角「活動」，直接輸入 `terminal`，按 Enter（這個做法有效）；終端機要等一下才會出現（巢狀環境下很慢，期間打的字不會進終端機，請等提示符號 `labadmin@fedora:~$` 出現再輸入）。
:::

::: tip 打錯指令名稱時會卡住
離線環境下，輸入不存在的指令名稱，Fedora 的 command-not-found 會先去連 `mirrors.fedoraproject.org` 並印出 `Failed to search for file: cannot update repo 'updates' ... Could not resolve host`，這段要等一陣子（未精確計時）。這段時間內繼續輸入的內容會錯位，所以輸入完一個指令、看到提示符號回來之後再輸入下一個。
:::

安裝完成並首次開機後，開啟終端機設定主機名稱並啟用 root 帳號（Fedora 預設鎖定 root）：

```bash
sudo hostnamectl set-hostname Linux-01
```

```bash
sudo passwd root
```

說明：題目未規定 root 密碼，本指南用 Skills@2025

實測：第一次 `sudo` 會出現 `[sudo] password for labadmin:`（輸入的密碼不會顯示）。`hostnamectl` 執行後 `hostnamectl | head -4` 顯示 `Static hostname: Linux-01`，但**已經開著的終端機提示符號仍是 `labadmin@fedora`**，重開機（或開新的終端機）才會變成 `labadmin@Linux-01`。`passwd root` 要輸入兩次，`Skills@2025` 被接受（顯示 `password updated successfully`），沒有出現弱密碼拒絕。

網路設定不需在安裝程式裡做，留到下一節用 `nmcli` 指定 `120.118.1.100/24`。

## 2. 網路設定

![首次開機精靈 About You：紅框填入 Full Name 與 Username](/img/linux-91-account.png)

![Linux-01 VM 設定：Fedora、D:\VMachine\Linux-01、nic1=bridged、記憶體 4096 MB](/img/linux-196-vminfo.png)

步驟 1：先看現在的介面叫什麼（Fedora 預設是 enp0s3 / ens33 這類）

```bash
ip -br link
```

```bash
nmcli device status
```

附表 A 要求介面名稱為 `Eth0`。變更裝置名稱須建立 systemd `.link` 檔，僅修改 NetworkManager 連線名稱不夠：

步驟 2：用 udev/systemd 把裝置改名
OriginalName 要寫「核心原始名稱」eth0，不是 enp0s3（原因見下方警告）

```bash
sudo tee /etc/systemd/network/10-eth0.link > /dev/null <<'EOF'
[Match]
OriginalName=eth0

[Link]
Name=Eth0
EOF
```

```bash
sudo dracut -f
```

```bash
sudo reboot
```

重開後確認：

```bash
ip -br link
```

預期：應該看到 Eth0

實測（Fedora 43、VirtualBox 預設網卡，MAC `08:00:27:…`）：`dracut -f` 回傳 0；重開機後 `ip -br link` 顯示 `lo` 與 **`Eth0  UP`**，`nmcli device status` 的 DEVICE 欄也變成 `Eth0`，原本的 `Wired connection 1` 連線自動綁到它身上。

步驟 3：用新的介面名建立連線並設靜態 IP：

```bash
sudo nmcli connection add type ethernet ifname Eth0 con-name Eth0 ipv4.method manual ipv4.addresses 120.118.1.100/24 ipv4.gateway 120.118.1.1 ipv4.dns 192.168.1.254
```

```bash
sudo nmcli connection up Eth0
```

```bash
ip -br addr show Eth0
```

說明：確認位址掛在 Eth0 上

```bash
ip route
```

說明：確認 default via 120.118.1.1

::: warning 為什麼 `OriginalName=` 要寫 `eth0`（實測）
先前這裡寫 `OriginalName=enp0s3`，照做並 `dracut -f`、重開機後 `ip -br link` **仍顯示 `enp0s3`**（實測）。原因：`OriginalName=` 比對的是核心剛建立網卡時的名稱（這張 VirtualBox 網卡是 `eth0`），不是 udev 事後改成的 `enp0s3`。此時用 `udevadm test-builtin net_setup_link /sys/class/net/enp0s3` 反而會顯示 `Config file /etc/systemd/network/10-eth0.link is applied` 與 `ID_NET_NAME=Eth0`，容易誤以為設定成功——**以重開機後的 `ip -br link` 為準**。

改成 `OriginalName=eth0`（其餘不變）、`dracut -f`、重開機後才看到 `Eth0`。別台機器的核心原始名稱未必是 `eth0`；若重開機後名稱沒變，也可改用 `MACAddress=` 比對（`MACAddress=` 寫法**本輪未實測**）。評分會同時檢查介面名稱與位址。
:::

實測 `nmcli` 的結果：`Connection 'Eth0' (…) successfully added.`、`Connection successfully activated`；`ip -br addr show Eth0` 顯示 `120.118.1.100/24`，`ip route` 有 `default via 120.118.1.1 dev Eth0 proto static metric 20100` 與 `120.118.1.0/24 dev Eth0 … src 120.118.1.100`。`nmcli connection show` 會同時列出新的 `Eth0` 與舊的 `Wired connection 1`（舊的沒有裝置，不啟用）。

Linux-01 位於 WAN 網段（`120.118.1.0/24`），DNS 須指向 Server-01 的 LAN 位址（`192.168.1.254`）才能解析 `ksvs.edu`。

::: warning 實測：Server-01 沒開 IPv4 轉送時，ping 不到 192.168.1.254、DNS 也不通
本輪 Server-01 的 `Get-NetIPInterface` 顯示兩張網卡 `Forwarding` 都是 `Disabled`（`IPEnableRouter` 為 `0`）。此時在 Linux-01：`ping 120.118.1.1` 通（0.4 ms），`ping 192.168.1.254` **100% 遺失**，`getent hosts www.ksvs.edu` 要等很久。在 Server-01 照 [系統基本設定](/guide/system-basics) 第 4 節「讓兩個網段互通」執行 `Get-NetIPInterface -AddressFamily IPv4 | Set-NetIPInterface -Forwarding Enabled`（並設 `IPEnableRouter=1`）後，`ping 192.168.1.254` 回應（`ttl=127`、0% 遺失），`getent hosts` 立刻解出 `www.ksvs.edu → 192.168.1.254`、`linux.ksvs.edu` 與 `time.ksvs.edu → 120.118.1.100`，`resolvectl status Eth0` 顯示 `DNS Servers: 192.168.1.254`。
:::

## 3. 建立 Lab01–Lab70

建立 70 個帳號、群組 `LabGroup`、密碼 `Lab2025@`，並以 `-s /bin/bash` 指定 Login Shell（未加 `-s` 時預設可能為 `/bin/sh` 或 `/sbin/nologin`，會直接扣分）：

```bash
sudo groupadd LabGroup
```

```bash
for i in $(seq 1 70); do
  n=$(printf "%02d" $i)
  sudo useradd -m -g LabGroup -s /bin/bash "Lab$n"
  echo "Lab$n:Lab2025@" | sudo chpasswd
done
```

驗證：

用「主要群組」計數才對（useradd -g 設的是 primary group，不會出現在 getent group 的附加成員欄）

```bash
getent passwd | awk -F: '$4=='"$(getent group LabGroup | cut -d: -f3)"' {print $1}' | wc -l
```

預期：70

```bash
getent passwd Lab01
```

預期：shell 應為 `/bin/bash`

實測：迴圈跑完沒有任何輸出；上面的計數指令印出 `70`；`getent passwd Lab01` 是 `Lab01:x:1001:1001::/home/Lab01:/bin/bash`，`Lab70` 是 `…:1070:1001::/home/Lab70:/bin/bash`；`id Lab35` 為 `uid=1035(Lab35) gid=1001(LabGroup) groups=1001(LabGroup)`；`su -c true Lab01` 輸入 `Lab2025@` 通過。建立完帳號後，**登入畫面（GDM）的使用者清單變得很長**；實測捲到清單最底下，最後一位是 `Lab49`（`labadmin` 加 `Lab01`–`Lab49` 共 50 筆），`Lab50` 之後**沒有出現在清單**，所以登入時點 `Not listed?` 手動輸入帳號比較可靠。

::: warning 迴圈要在 sudo 密碼已輸入之後才貼
若 sudo 還沒輸入過密碼（或 5 分鐘快取已過），迴圈第一個 `sudo` 會停下來等密碼，後面幾行有可能被當成密碼或指令輸入而失敗。實測第一次嘗試只建了群組、0 個使用者（`getent passwd | grep -c '^Lab[0-9]'` 為 `0`）；當時畫面上密碼被當成指令執行（`Skills@2025: command not found`），又碰上 command-not-found 的延遲而打亂輸入，**確切原因本次沒有逐一拆解**。先單獨執行一次 `sudo -v`、輸入密碼，再執行迴圈比較保險。
:::

## 4. HTTPS 站台（linux.ksvs.edu）

### 安裝 Apache 與 mod_ssl

考場沒有對外網路，`dnf install` 連不到映像站會直接失敗，所以套件一律從**本地套件庫**離線安裝。套件庫要先在有網際網路的筆電上備好：下載與建庫見 [RPM 套件（一）線上](/guide/linux-rpm)，帶進考場、掛給 Linux-01 並離線安裝見 [RPM 套件（二）離線](/guide/linux-rpm-offline)。

本章的安裝指令都是離線寫法，**每個指令單獨打、看完輸出再打下一個**。

::: tip 套件從哪裡來
`httpd`（含 `httpd-core`、`httpd-tools`）、`mod_ssl`、`mod_http2`、`fedora-logos-httpd`、`apr-util`、`mailcap` 等都已列在離線套件清單中，不需要在這裡另外下載。
:::

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms --setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64 httpd mod_ssl mod_http2 fedora-logos-httpd apr-util mailcap httpd-tools
```

安裝前先確認共用資料夾已掛在 `/mnt/rpms`（見 [離線章](/guide/linux-rpm-offline) 第 2 節；重開機後不會保留）。`offline.gpgkey` 的原因見下方「實測：離線安裝」；出現 `conflicting requests` 才需要加 `--allowerasing`。

只設開機啟動，**先不要 start**（憑證還沒好）：

```bash
sudo systemctl enable httpd
```

防火牆放行 HTTPS：

```bash
sudo firewall-cmd --permanent --add-service=https
```

重新載入防火牆規則：

```bash
sudo firewall-cmd --reload
```

::: details 實測：離線安裝（網路關閉）的三個錯誤
在剛裝好的 Fedora 43 上關閉網路，只用本地套件庫，照原本的指令（沒有 `--allowerasing`、沒有 `gpgkey`；實測用的是 [離線章](/guide/linux-rpm-offline) 第 3 節的完整套件清單，不是上面這行的 7 個套件）依序遇到：

1. `Curl error (37): Could not read a file:// file for file:///mnt/rpms/repodata/…`，接著 `No match for argument: mod_ssl`。原因是套件庫的 `repodata` 檔名被截短（本次測試用的光碟映像把長檔名截成 64 字元），與 `repomd.xml` 記的檔名對不上；這是套件庫製作問題，不是安裝步驟的問題。處理方式見 [離線章](/guide/linux-rpm-offline#_5-常見問題) 的常見問題。
2. 檔名修好後出現 `conflicting requests`：套件庫裡的 `httpd-core` / `mod_ssl` 2.4.69 需要 `pcre2` 10.47，而已安裝的 `pcre2-utf16` 是 10.46、要求 `pcre2-syntax = 10.46`。原因是備好套件庫的電腦比安裝光碟新，**這是我們這次環境的情形，不一定每個人都會遇到**；若沒有出現這個錯誤就不需要 `--allowerasing`。加 `--allowerasing` 後 dnf 移除 `pcre2-utf16` 並把 pcre2 升級，交易才能進行；同一次交易還替換了數十個已安裝套件（畫面共 72 筆 `Removing`，含 httpd、dbus、selinux-policy-targeted、qt 等舊版）。它會讓 dnf 自行移除套件，建議重跑時拿掉 `-y`、看過清單再按 `y`。
3. 下載完成後 `Transaction failed: Signature verification failed … The repository does not have any OpenPGP keys configured.`。用 `--repofrompath` 臨時建立的套件庫沒有設定金鑰，加上 `--setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64`（Fedora 內建的金鑰檔）後 `Complete!`。不要用 `--nogpgcheck` 代替。

安裝結束時會看到 libselinux 的 `Regex version mismatch` 警告（pcre2 在同一次交易中升級），不影響結果。
:::

實測安裝後 `rpm -q httpd mod_ssl chrony xrdp virtualbox-guest-additions` 為 `httpd-2.4.69-1`、`mod_ssl-2.4.69-1`、`chrony-4.8-1`、`xrdp-0.10.6.1-3`、`virtualbox-guest-additions-7.1.8-2`；`pcre2-utf16` 已不在。`htpasswd` 與 `semanage` 指令都存在。

::: tip 剛裝好的 Fedora 已經有哪些套件
實測我們這片 Live ISO 安裝完成時（其他來源的光碟未確認），`httpd`、`httpd-tools`、`mod_http2`、`apr-util`、`mailcap`、`fedora-logos-httpd`、`chrony`、`gnome-remote-desktop`、`policycoreutils-python-utils` 都已安裝，真正缺的只有 `mod_ssl`、`xrdp`、`xorgxrdp`、`xrdp-selinux`。`httpd` 此時尚未啟動。
:::

### 建立網站內容

```bash
sudo mkdir -p /var/www/linux
```

```bash
sudo tee /var/www/linux/index.html > /dev/null <<'EOF'
<!DOCTYPE html>
<html lang="zh-Hant">
<head><meta charset="utf-8"><title>linux.ksvs.edu</title></head>
<body style="font-family:sans-serif;text-align:center;margin-top:12%">
  <h1>linux.ksvs.edu</h1>
  <p>Fedora · Linux-01</p>
</body>
</html>
EOF
```

### 先備妥憑證再啟動 Apache

操作順序為：**先準備憑證 → 再建帳號 → 寫虛擬主機 → 最後啟動 httpd**。`SSLCertificateFile` 檔案不存在時，Apache 會報 `SSL Library Error: ... unable to load certificate` 而無法啟動。

#### 方式一：向 `KSVS-Root-CA` 申請（正式評分用，建議）

先於 Server-01 完成 `ADCS-Web-Enrollment` 安裝與 `Install-AdcsWebEnrollment -Force`（見 [AD CS 章](/guide/ad-cs#設定網頁註冊-certsrv)），即可直接在 Fedora 透過 `http://192.168.1.254/certsrv` 申請與下載。

**步驟 1：在 Linux 產生含 SAN 的私鑰與 CSR**

```bash
sudo openssl req -new -newkey rsa:2048 -nodes -keyout /etc/pki/tls/private/linux.key -out /tmp/linux.csr -subj "/C=TW/ST=Kaohsiung/O=KSVS/CN=linux.ksvs.edu" -addext "subjectAltName=DNS:linux.ksvs.edu"
```

```bash
cat /tmp/linux.csr
```

說明：複製整段（含 BEGIN/END）貼到 Windows 的 C:\linux.csr

實測：指令無輸出、`/tmp/linux.csr` 與 `/etc/pki/tls/private/linux.key` 產生成功。

**步驟 2A：透過 `/certsrv` 網頁申請（建議）**

在 Fedora 瀏覽器（Firefox）開啟 `http://192.168.1.254/certsrv`（僅支援 http，https 無法連線），用 `KSVS\Administrator` 登入。實測網頁標題為「Microsoft Active Directory 憑證服務 -- KSVS-Root-CA」，每一頁載入約 10 秒，請耐心等待。

1. 首頁點 **要求憑證**（不是「申請憑證」）→ **進階憑證要求**。
2. 憑證範本選 **Web 伺服器**，把 `/tmp/linux.csr` 的內容貼進「Base-64 編碼的憑證要求」欄位 → **提交**。
3. 出現「**憑證已發出**」後，預設選的是 DER，要改選 **Base 64 編碼**，再按 **下載憑證**（檔名 `certnew.cer`）。
4. 回首頁點 **下載 CA 憑證、憑證鏈結或 CRL** → 編碼選 **Base 64** → **下載 CA 憑證**。第二個下載檔名會是 `certnew(1).cer`。

::: tip 把 CSR 貼進 Firefox 的辦法
在虛擬機內用 `wl-copy` 複製再 Ctrl+V，實測貼不進去。可行的做法：Firefox 網址列輸入 `view-source:file:///tmp/linux.csr`，Ctrl+A、Ctrl+C，再回 certsrv 頁面貼上。
:::

Fedora 的下載資料夾叫 `~/Downloads`（英文介面安裝，不是 `~/下載`）；用 `xdg-user-dir DOWNLOAD` 可以確認。實測兩個檔案都是 `PEM certificate`（Base 64 編碼），所以不需要轉檔：

```bash
ls ~/Downloads
```

輸出會有兩個檔：`certnew.cer`、`certnew(1).cer`

```bash
file ~/Downloads/certnew.cer ~/Downloads/certnew\(1\).cer
```

轉成 PEM（需要時）與複製到正式路徑，都放在下面的步驟 3 一起做。

**步驟 2B（備案）：在 Server-01 以 certreq 簽發**

::: warning 未實測
2B 這條備案本指南**沒有整條跑過**（`certreq -submit` 的寫法在 `www` 憑證那一章實測過）。CSR 要從 Linux-01 帶到 Server-01：最簡單的是在 Server-01 用記事本開新檔，把 `cat /tmp/linux.csr` 印出的整段（含 `BEGIN`／`END` 兩行）打進去，存成 `C:\linux.csr`。簽好的 `C:\linux.cer`、`C:\ca.cer` 再用同樣的方式（或 VirtualBox 共用資料夾）帶回 Linux-01，放到 `/tmp/linux.cer`、`/tmp/ca.cer`。
:::

`C:\linux.csr` 內容就是上面那段 Base64：

```powershell
certreq -submit -config "Server-01\KSVS-Root-CA" -attrib "CertificateTemplate:WebServer" C:\linux.csr C:\linux.cer
```

匯出根 CA 憑證（用 `Export-Certificate`；先前測試曾記錄 `certutil -ca.cert` 只印出說明、沒有匯出，但沒有留下紀錄可查）：

```powershell
$ca = Get-ChildItem Cert:\LocalMachine\Root | Where-Object { $_.Subject -match 'KSVS-Root-CA' } | Select-Object -First 1
```

```powershell
Export-Certificate -Cert $ca -FilePath C:\ca.cer -Force
```

**步驟 3：將憑證統一放到固定路徑**

不論採用 2A 或 2B，請統一整理至 `/etc/pki/tls/certs/linux.crt`、`/etc/pki/tls/certs/ca.crt` 與 `/etc/pki/tls/private/linux.key`，避免在目前目錄下誤覆蓋檔案：

先把兩個檔案放到固定的 `/tmp` 名稱。走 2A 的話，下載的 `certnew.cer` 是伺服器憑證：

```bash
sudo mv "$(xdg-user-dir DOWNLOAD)/certnew.cer" /tmp/linux.cer
```

2A 下載的第二個檔 `certnew(1).cer` 是根 CA 憑證：

```bash
sudo mv "$(xdg-user-dir DOWNLOAD)/certnew(1).cer" /tmp/ca.cer
```

走 2B 的話，跳過上面兩條，把帶回來的檔案直接放成 `/tmp/linux.cer` 與 `/tmp/ca.cer`。確認兩個檔都在：

```bash
ls -l /tmp/linux.cer /tmp/ca.cer
```

看格式：

```bash
file /tmp/linux.cer /tmp/ca.cer
```

預期：兩個都是 `PEM certificate`，那就直接跳到下面的 `cp`。某一個顯示 `data` 才是 DER，要先轉成 PEM。`linux.cer` 是 DER 時：

```bash
sudo openssl x509 -inform der -in /tmp/linux.cer -out /tmp/linux.cer.pem
```

```bash
sudo mv /tmp/linux.cer.pem /tmp/linux.cer
```

`ca.cer` 是 DER 時：

```bash
sudo openssl x509 -inform der -in /tmp/ca.cer -out /tmp/ca.cer.pem
```

```bash
sudo mv /tmp/ca.cer.pem /tmp/ca.cer
```

複製到正式路徑：

```bash
sudo cp /tmp/linux.cer /etc/pki/tls/certs/linux.crt
```

```bash
sudo cp /tmp/ca.cer /etc/pki/tls/certs/ca.crt
```

確認是 PEM（看到 "data" 就是 DER，要轉）

```bash
sudo file /etc/pki/tls/certs/linux.crt
```

```bash
sudo openssl x509 -in /etc/pki/tls/certs/linux.crt -noout -subject
```

```bash
sudo chmod 600 /etc/pki/tls/private/linux.key
```

```bash
sudo restorecon -Rv /etc/pki/tls
```

實測（2A 流程）：`file` 顯示 `PEM certificate`，`openssl x509 -subject` 為 `subject=C=TW, ST=Kaohsiung, O=KSVS, CN=linux.ksvs.edu`，簽發者為 `DC=edu, DC=ksvs, CN=KSVS-Root-CA`；`restorecon` 沒有任何輸出（標籤本來就正確）。

#### 方式二：自簽憑證（僅供除錯，正式評分請用方式一）

```bash
sudo openssl req -x509 -nodes -days 825 -newkey rsa:2048 -keyout /etc/pki/tls/private/linux.key -out /etc/pki/tls/certs/linux.crt -subj "/C=TW/ST=Kaohsiung/O=KSVS/CN=linux.ksvs.edu" -addext "subjectAltName=DNS:linux.ksvs.edu"
```

### 建立瀏覽帳號

```bash
sudo htpasswd -c /etc/httpd/.htpasswd root
```

密碼輸入 Skills@2025

實測 `htpasswd -c` 會停在 `New password:` 等你輸入（接著通常還有一次確認密碼；後續的帳密驗證測試以 `Skills@2025` 通過，見下方「檢查設定、啟動、驗證」）。

### 虛擬主機：同時驗證帳密與來源 IP

```bash
sudo tee /etc/httpd/conf.d/linux.conf > /dev/null <<'EOF'
<VirtualHost *:443>
    ServerName linux.ksvs.edu
    DocumentRoot /var/www/linux

    SSLEngine on
    SSLCertificateFile      /etc/pki/tls/certs/linux.crt
    SSLCertificateKeyFile   /etc/pki/tls/private/linux.key
    SSLCertificateChainFile /etc/pki/tls/certs/ca.crt

    <Directory /var/www/linux>
        AuthType Basic
        AuthName "Restricted"
        AuthUserFile /etc/httpd/.htpasswd
        <RequireAll>
            Require user root
            Require ip 192.168.1.190
        </RequireAll>
    </Directory>
</VirtualHost>
EOF
```

兩個授權條件務必寫在同一個 `RequireAll` 區塊內；拆成兩個 `<Directory /var/www/linux>` 區塊時，Apache 預設 `AuthMerging` 為 `Off` 會讓後者覆蓋前者，導致帳密驗證失效。使用自簽憑證除錯時，先註解 `SSLCertificateChainFile`。

`SSLCertificateChainFile` 在 Apache 2.4.8 之後的官方文件中標為過時（建議改成把 CA 憑證接在 `SSLCertificateFile` 那個檔案的後面）。本指南的設定在實驗室（httpd 2.4.69）可以正常連線，用戶端信任的是根 CA 本身，所以照原樣保留；這一行實際上有沒有被套用，本指南沒有另外確認。

### 檢查設定、啟動、驗證

```bash
sudo httpd -t
```

說明：設定語法檢查，必須是 Syntax OK

```bash
sudo systemctl enable --now httpd
```

```bash
sudo systemctl restart httpd
```

說明：之後每次改設定都要 restart

```bash
sudo firewall-cmd --permanent --add-service=https
```

```bash
sudo firewall-cmd --reload
```

::: warning 實測：第一次 `httpd -t` 會失敗，啟動一次後才是 Syntax OK
`mod_ssl` 的預設設定 `/etc/httpd/conf.d/ssl.conf` 會讀 `/etc/pki/tls/certs/localhost.crt`，這個檔案是 `httpd-init.service` 在 **httpd 第一次啟動時**才產生的。所以還沒啟動過 httpd 就執行 `httpd -t`，實測輸出：

```text
AH00526: Syntax error on line 101 of /etc/httpd/conf.d/ssl.conf:
SSLCertificateFile: file '/etc/pki/tls/certs/localhost.crt' does not exist or is empty
```

這與我們寫的 `linux.conf` 無關。直接執行 `sudo systemctl enable --now httpd`，實測服務變成 `active`，`localhost.crt` 隨之出現；之後 `sudo httpd -t` 印 `Syntax OK`（前面會多一行 `AH00558: Could not reliably determine the server's fully qualified domain name` 警告，可忽略）。`ss -lnt` 看到 80 與 443 都在聽。
:::

在 WK-01 測試（請勿加 `-k`；Windows PowerShell 5.1 的 `curl` 是 `Invoke-WebRequest` 的別名，不支援 `-u`，須執行 `curl.exe`）：

```powershell
curl.exe -u root:Skills@2025 https://linux.ksvs.edu/ -o NUL -w "%{http_code}\n"
```

::: warning 本指南實測沒有用 WK-01 測到 200
實測環境一次只能開一台 VirtualBox 虛擬機，沒有開 WK-01，因此「WK-01 帳密正確回 200」**未實測**。實際跑過的結果：

| 從哪裡連 | 來源 IP | 結果 |
| --- | --- | --- |
| Linux-01 本機 `curl -u root:… https://linux.ksvs.edu/` | 120.118.1.100 | `403`（不在 `Require ip` 名單） |
| Linux-01 本機、不帶帳密 | 120.118.1.100 | `403`（`Require ip` 先擋掉，不會出現 401） |
| Server-01 `curl.exe https://linux.ksvs.edu/`（有帶、沒帶帳密都試） | 非 192.168.1.190 | `403`，且 **TLS 憑證驗證通過**（沒有加 `-k`），每次約 25 秒 |
| 暫時把 `Require ip` 改成 `120.118.1.100`，從 Linux-01 連 | 120.118.1.100 | 正確密碼 `200`、不帶帳密 `401`、錯誤密碼 `401`（測完已改回 `192.168.1.190`，再測又是 `403`） |

最後一列證明帳密驗證與 IP 限制都有作用。表中的 `403` 是**設計如此**，不是設定錯誤；評分時要從 WK-01（192.168.1.190）連才會是 200。
:::

檢查憑證 SAN：

```bash
openssl s_client -connect linux.ksvs.edu:443 -servername linux.ksvs.edu </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -ext subjectAltName
```

### 讓 Fedora 信任內部根 CA

```bash
sudo cp /etc/pki/tls/certs/ca.crt /etc/pki/ca-trust/source/anchors/ksvs-root-ca.crt
```

```bash
sudo update-ca-trust
```

驗證信任：在 Fedora 上抓 www 站台（不受 WK 的 IP 限制影響），不加 -k：

```bash
curl https://www.ksvs.edu/ -o /dev/null -w "%{http_code}\n"
```

預期：`200`，且無憑證警告

實測：`update-ca-trust` 沒有輸出、結束碼 0，之後 `curl https://www.ksvs.edu/` 回 `200`（沒加 `-k`）。尚未信任之前同一個指令會失敗（curl 錯誤碼 60）。

::: warning `update-ca-trust` 出現 Permission denied 的原因
測試中有一次 `update-ca-trust` 印 `rm: cannot remove '/etc/pki/tls/certs/*.0': Permission denied` 與 `p11-kit: couldn't create file … ca-bundle.trust.crt`，結束碼 1。推測是那次指令沒有用 root 執行（`sudo` 的密碼提示可能吃掉了後面打的字；當時沒有重現，**原因未證實**）；確實用 `sudo` 重跑後結束碼為 0。指令一定要有 `sudo`。
:::

### 離線安裝 `mod_ssl` 實測紀錄

實作環境當時是把預先下載的 RPM 檔複製到 `/tmp` 後離線安裝（建議改用 [離線章](/guide/linux-rpm-offline) 的做法）：

RPM 已放到 `/tmp` 時，直接安裝：

```bash
sudo dnf install -y --disablerepo='*' /tmp/mod_ssl-*.rpm
```

重新啟動 httpd：

```bash
sudo systemctl restart httpd
```

實測 `httpd` 監聽 80 與 443 埠。當時**還沒加上** `Require ip` 限制，Windows 端執行 `curl.exe https://linux.ksvs.edu/` 回傳 200；加上限制之後從 Server-01 連會是 `403`，這是正常的（見上方「本指南實測沒有用 WK-01 測到 200」的表格）。當時的憑證為 `subject=CN=linux.ksvs.edu`、`issuer=CN=KSVS-Root-CA`。

![httpd 狀態：enabled／active；下方 403 為尚未建立 index.html 所致，非憑證問題](/img/linux-194-httpd.png)

兩個常見誤判：

- **勿用 `sed -i 's/\r//'` 清憑證換行**：在部分 shell 中會將 Base64 內的字母 `r` 全部刪除，導致「Could not find certificate」；請改用 `tr -d '\r'`。
- **回傳 403 不一定是憑證錯誤**：TLS 交握成功但缺少 `index.html` 時，Apache 也會回傳 403。

## 5. 遠端桌面（5555 埠）

題目要求 Notebook-01 以 5555 埠遠端桌面操控 Linux-01（加密方式不拘）。

::: warning 實測範圍
- **方式 A（GNOME 內建 RDP）已實測**：在 Linux-01 設好後，從 Server-01 的 `mstsc` 連 `120.118.1.100:5555` 成功，並以 `Lab01` 登入桌面。
- **尚未實測**：從 Notebook-01 連入（沒有開這台）、方式 B（xrdp + XFCE，只測過套件下載／安裝）。
- 2026-12-08 補測：從 Server-01 以名稱連線 `mstsc /v:linux.ksvs.edu:5555` 成功，且沒有名稱不符警告（見第 5 節實測紀錄與 [Notebook-01 章](/guide/notebook) 第 11 節）。
- Fedora 43 Workstation 預設只有 Wayland 工作階段（無 X11），所以方式 B 需要另外裝 X11 桌面；「直接裝 `xrdp` 連線會黑畫面」只是推測，**未實測**。
:::

**方式 A：GNOME 內建 RDP（不需安裝 X11）**

先安裝（Fedora 43 Workstation 通常已預先安裝，見下方實測；已安裝時 dnf 會說已安裝並跳過）：

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms --setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64 gnome-remote-desktop
```

啟用 RDP：

```bash
sudo grdctl --system rdp enable
```

改成 5555 埠：

```bash
sudo grdctl --system rdp set-port 5555
```

設定登入帳密：

```bash
sudo grdctl --system rdp set-credentials labadmin 'Skills@2025'
```

GNOME 的 system RDP 需要 TLS 金鑰／憑證，否則連線會被拒絕。憑證請用 KSVS-Root-CA 簽發的那張（題目第 6 項要求由 CA 提供遠端服務憑證），**不要用自簽**；把之前簽好的 `linux.crt`／`linux.key` 複製過來即可。

目錄要先存在，套件裝好不一定會建立：

```bash
sudo mkdir -p /etc/gnome-remote-desktop
```

複製憑證：

```bash
sudo cp /etc/pki/tls/certs/linux.crt /etc/gnome-remote-desktop/rdp-tls.crt
```

複製私鑰：

```bash
sudo cp /etc/pki/tls/private/linux.key /etc/gnome-remote-desktop/rdp-tls.key
```

把擁有者改成服務帳號：

```bash
sudo chown gnome-remote-desktop: /etc/gnome-remote-desktop/rdp-tls.*
```

私鑰只留擁有者可讀寫：

```bash
sudo chmod 600 /etc/gnome-remote-desktop/rdp-tls.key
```

指定 TLS 金鑰：

```bash
sudo grdctl --system rdp set-tls-key /etc/gnome-remote-desktop/rdp-tls.key
```

指定 TLS 憑證：

```bash
sudo grdctl --system rdp set-tls-cert /etc/gnome-remote-desktop/rdp-tls.crt
```

設定完成後要重新啟動服務，新的帳密才會生效（原因見下方實測）：

```bash
sudo systemctl restart gnome-remote-desktop
```

驗證：5555 要在聽：

```bash
sudo ss -lntp | grep 5555
```

服務要是 active：

```bash
systemctl status gnome-remote-desktop --no-pager | head -5
```

設為開機啟動：

```bash
sudo systemctl enable --now gnome-remote-desktop
```

防火牆放行 5555（Fedora Workstation 預設區域已開 1025–65535，這行不一定需要，加了無害）：

```bash
sudo firewall-cmd --permanent --add-port=5555/tcp
```

重新載入防火牆規則：

```bash
sudo firewall-cmd --reload
```

::: details 實測紀錄（方式 A，Fedora 43，mstsc 從 Server-01 連入）
- `gnome-remote-desktop` 在我們這片 Fedora 43 Workstation 已預先安裝。執行 `grdctl --system rdp enable` 之後 `status` 顯示服務 active、RDP enabled、埠 3389、TLS 金鑰為 `(null)`（執行前的預設狀態沒有單獨確認）。
- `grdctl --system rdp enable`、`set-port 5555`、`set-credentials`、`set-tls-key`、`set-tls-cert` 都沒有報錯（結束碼 0）。每個指令會印 `Init TPM credentials failed because No TPM device found, using GKeyFile as fallback.`，虛擬機沒有 TPM 的正常訊息，可忽略。
- `grdctl` 必須用 `sudo`。沒有 `sudo` 時會跳出 polkit 視窗「Authentication is required to configure gnome-remote-desktop's system daemon settings」。
- `set-port 5555` 之後 `sudo ss -lntp | grep 5555` 看到 `LISTEN *:5555`（`gnome-remote-desktop`），3389 不再監聽。`firewall-cmd --add-port=5555/tcp` 印 `Warning: ALREADY_ENABLED: 5555:tcp`，因為 `FedoraWorkstation` 區域預設已開放 1025–65535，所以這行對 Fedora Workstation 其實不需要，不過加了也無害。
- 在 Server-01 用 `Test-NetConnection 120.118.1.100 -Port 5555` 為 `TcpTestSucceeded : True`。
- **第一次 `mstsc` 失敗**：`mstsc /v:120.118.1.100:5555` 跳「發生內部錯誤」，錯誤碼 `0x4`、延伸錯誤碼 `0x0`。`journalctl -u gnome-remote-desktop` 的紀錄是 `RDP TLS certificate and key not yet configured properly`（TLS 設定前），之後是 `[RDP] Credentials are not set, denying client`。執行 `sudo systemctl restart gnome-remote-desktop` 後再連，才出現 NLA 的帳密輸入視窗。結論：**`set-credentials` 之後要重啟服務**。單看這次實測無法分辨是「重新啟動」還是「重新設定帳密」其中一個起了作用。
- 在帳密視窗輸入 `.\labadmin` / `Skills@2025`，NLA 通過，接著跳安全性警告：「名稱不符：要求的 `120.118.1.100`，憑證名稱 `linux.ksvs.edu`」「憑證的伺服器名稱不正確」，這是**唯一列出的錯誤**（憑證鏈是受信任的）。以 IP 連線一定會有這個警告。2026-12-08 補測：改連 `linux.ksvs.edu:5555` **沒有**這個警告（帳密視窗預設帶出目前登入的網域帳號，要選「使用其他帳戶」輸入 `.\labadmin`）。選擇繼續連線。
- 連上後 mstsc 全螢幕顯示 Linux-01 的 GDM 登入畫面（`labadmin`、`Lab01`…），同時 GNOME 跳出「Continue With Insecure Connection?」（說明要啟用 RDSTLS 安全性、使用 `redirection server name:i:1`）。接受該提示後，在 GDM 以 `Lab01` / `Lab2025@` 登入，成功看到 GNOME 桌面（歡迎導覽；`Lab01` 不在 `wheel`，所以會跳「需要驗證才能更新 metadata」的 polkit 視窗，與遠端桌面無關）。
- 重新開機後 `gnome-remote-desktop` 自動 active，5555 仍在聽（見第 7 節）。
:::

**方式 B：安裝 X11 桌面搭配 xrdp**

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms --setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64 xrdp xorgxrdp xrdp-selinux
```

需要 X11 桌面時，用套件名稱安裝（不要用 `@xfce-desktop` 群組，原因見下方說明）：

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms --setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64 xfce4-session xfwm4 xfdesktop Thunar xfce4-panel xfce4-settings xfce4-terminal
```

啟動 xrdp 並設為開機啟動：

```bash
sudo systemctl enable --now xrdp
```

改監聽 5555 埠：

```bash
sudo sed -i 's/^port=3389/port=5555/' /etc/xrdp/xrdp.ini
```

重新啟動 xrdp 讓新埠生效：

```bash
sudo systemctl restart xrdp
```

::: warning 離線環境不要用 `@xfce-desktop` 群組安裝
`createrepo_c` **預設不產生群組（comps）中介資料**，所以 `dnf install --repofrompath=... @xfce-desktop` 會回 `No match for argument: xfce-desktop`。請改用套件名稱逐一安裝（僅在容器中測過）。下載指令見 [線上章 3.4 節](/guide/linux-rpm#_3-4-x11-桌面-xrdp-方式-b-才需要)。
:::

方式 B 的防火牆放行（安裝與埠設定在上面）：

防火牆放行 5555：

```bash
sudo firewall-cmd --permanent --add-port=5555/tcp
```

重新載入防火牆規則：

```bash
sudo firewall-cmd --reload
```

從 Notebook-01 開啟「遠端桌面連線」，連線至 `120.118.1.100:5555`（或 `linux.ksvs.edu:5555`）。

若 SELinux 封鎖 5555 埠導致 `xrdp` 無法啟動（除錯時可暫時執行 `sudo setenforce 0`，但不建議長期關閉）：

```bash
sudo semanage port -a -t xrdp_port_t -p tcp 5555
```

## 6. NTP 時間伺服器

![chrony 初始狀態：123/UDP 已監聽，Stratum 0、Not synchronised（尚未設定來源）](/img/linux-195-chrony.png)

Linux-01 是 `time.ksvs.edu` 的時間伺服器，負責提供內網與 WAN 網段校時：

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms --setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64 chrony
```

設定上游（考場若無網際網路，改成可達的 NTP，或用下面的 local stratum）：

```bash
sudo sed -i 's/^pool .*/pool time.windows.com iburst/' /etc/chrony.conf
```

開放內網網段來校時：

```bash
echo "allow 192.168.0.0/16" | sudo tee -a /etc/chrony.conf
```

開放 WAN 網段來校時：

```bash
echo "allow 120.118.0.0/16" | sudo tee -a /etc/chrony.conf
```

啟動並設為開機啟動：

```bash
sudo systemctl enable --now chronyd
```

剛改過設定，用 restart 才會重新載入：

```bash
sudo systemctl restart chronyd
```

防火牆放行 NTP：

```bash
sudo firewall-cmd --permanent --add-service=ntp
```

重新載入防火牆規則：

```bash
sudo firewall-cmd --reload
```

看這一台自己的時間狀態：

```bash
chronyc tracking
```

確認有在監聽 123/UDP：

```bash
sudo ss -lunp | grep 123
```

實測（沒有網際網路）：`chronyd` 啟動後 `chronyc tracking` 是 `Stratum 0`、`Leap status : Not synchronised`（沒有任何上游可用），`ss -lunp` 看到 `chronyd` 監聽 123/udp；`firewall-cmd --permanent --add-service=ntp` 印 `success`。

![離線 chronyc tracking：Stratum 10、Leap status Normal](/img/ntp-01-linux-tracking.png)

::: warning 無對外網路時的離線設定
考場通常沒有對外網路（本指南實作環境亦同）。將上游伺服器註解掉，並改用 `local stratum 10` 以本機時鐘提供校時，Windows 用戶端同樣能對 `time.ksvs.edu` 同步時間：

第 1 步：把 pool／server 註解掉（不要留著抓不到的上游）：

```bash
sudo sed -i 's/^pool /#pool /; s/^server /#server /' /etc/chrony.conf
```

第 2 步：讓這一台用自己的時鐘當來源：

```bash
echo "local stratum 10" | sudo tee -a /etc/chrony.conf
```

重新啟動 chronyd：

```bash
sudo systemctl restart chronyd
```

第 3 步：手動把時間設成正確值（考場會給你現在的標準時間）：

```bash
sudo date -s "2026-12-01 09:00:00"
```

第 4 步：確認 chronyd 接受這個時間：

```bash
sudo chronyc makestep
```

查看狀態：

```bash
chronyc tracking
```

實測做到第 2 步並重啟 `chronyd`（第 3 步的 `date -s` **沒有執行**；`chronyc makestep` 有跑、回 `200 OK`，但時間本來就沒有偏差，等於沒有驗證到校正效果）：`chrony.conf` 內容為 `#pool …`、兩行 `allow`、`local stratum 10`；`chronyc tracking` 變成 `Stratum : 10`、`Reference ID : 7F7F0101`（本機時鐘）、`Leap status : Normal`；`firewall-cmd --list-services` 含 `ntp`。
:::

在 Server-01 的 PowerShell 測 Linux-01 能不能當時間來源（Windows 用戶端的 `time.ksvs.edu` 設定見 [登入章](/guide/logon)）：

```powershell
w32tm /stripchart /computer:time.ksvs.edu /samples:3 /dataonly
```

實測輸出顯示 `Tracking time.ksvs.edu [120.118.1.100:123]`，三筆取樣的偏差約 −0.09 秒，證明 Server-01 能經 123/udp 向 Linux-01 取時間。Windows 用戶端（WK-01、Notebook-01）實際用 `w32tm /resync` 同步的結果**未實測**。

## 7. 驗證清單

![驗證總覽：主機名 Linux-01、Fedora Linux 43、LabGroup 70 帳號、sshd 與 chronyd 皆 active](/img/linux-190-verify.png)

![網路狀態：120.118.1.100/24、預設閘道 120.118.1.1（此圖介面仍是 enp0s3；照第 2 節把 `.link` 改成 `OriginalName=eth0` 後，重開機看到的名稱是 `Eth0`）](/img/linux-181-check.png)

![由 Linux ping Server LAN（192.168.1.254）：2 封包、0% 遺失](/img/linux-193-ping-lan.png)

- [ ] 虛擬機位於 `D:\VMachine\Linux-01`
- [ ] 磁碟 50 GB
- [ ] `Linux-01` 可解析、可 ping
- [ ] `Lab01`–`Lab70` 都存在，shell 為 `/bin/bash`
- [ ] `https://linux.ksvs.edu` 可正常開啟，且需輸入帳密
- [ ] 僅 WK-01 可存取
- [ ] Notebook-01 可透過 5555 埠遠端桌面連線
- [ ] Linux-01 已同步上游時間（`chronyc tracking` 顯示正常，或離線時 `local stratum 10` 生效）

### 實測結果對照（Fedora 43，Linux-01 單獨開機）

| 項目 | 結果 |
| --- | --- |
| Initial Setup、`labadmin`、主機名 `Linux-01`、`passwd root` | 已實測，重開機後主機名仍在 |
| `Eth0` 改名（`OriginalName=eth0`）、`nmcli` 靜態 IP 120.118.1.100 | 已實測；舊版指令（`OriginalName=enp0s3`）**無效** |
| Server-01 轉送未啟用時 ping / DNS | 已實測會失敗；執行 [系統基本設定](/guide/system-basics) 的轉送指令後正常 |
| `Lab01`–`Lab70`（70 個、shell `/bin/bash`） | 已實測 |
| 離線 `dnf install`（mod_ssl 等） | 已實測，需 `offline.gpgkey`；`--allowerasing` 只在套件庫比系統新（`conflicting requests`）時才需要 |
| 全站指令改成「一個區塊一條指令」 | 只改排版（續行改單行、說明文字移到區塊外），指令內容不變；改版後**沒有在實機重跑**。迴圈、here-doc 與整份腳本屬於單一指令，仍是多行 |
| 向 `KSVS-Root-CA` 申請憑證（/certsrv 網頁）、Apache HTTPS、`update-ca-trust` | 已實測；SAN、發行者正確，信任後 `www.ksvs.edu` 回 200 |
| 帳密 + `Require ip` 存取控制 | 已用 Linux-01、Server-01 實測（403／200／401），**WK-01 → 200 未實測** |
| GNOME 遠端桌面 5555（Server-01 `mstsc`） | 已實測可登入 `Lab01` |
| `linux.ksvs.edu:5555`（Server-01 `mstsc`，以名稱連線） | 已實測（2026-12-08），無憑證名稱警告，到 GDM 登入畫面 |
| Notebook-01 → 5555、方式 B（xrdp） | **未實測** |
| chrony 離線 `local stratum 10`、Server-01 `w32tm /stripchart` | 已實測 |
| `date -s` + `chronyc makestep` | **未實測** |
| 重新開機後：`Eth0`、httpd、chronyd、gnome-remote-desktop、firewalld 皆 active／enabled，443、5555 在聽 | 已實測 |
| 重新開機後共用資料夾掛載 | **不會保留**（`mount \| grep -c vboxsf` 為 `0`，需重新 `mount`） |

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| 帳號 shell 是 `/bin/sh` | `useradd` 未加 `-s` | 執行 `usermod -s /bin/bash Lab01` |
| HTTPS 連不上 | 防火牆未開啟 | 執行 `firewall-cmd --add-service=https` |
| 憑證警告 | 自簽憑證 | 匯入根 CA 或以內部 CA 簽發 |
| xrdp 無法啟動 | SELinux 封鎖 5555 埠 | 執行 `semanage port -a` 放行 |
| 無法解析 ksvs.edu | DNS 未指向 Server-01 | 以 `nmcli` 修改 DNS |
| ping 192.168.1.254 100% 遺失、`getent` 卡住 | Server-01 沒有開啟 IPv4 轉送 | 照 [系統基本設定](/guide/system-basics) 在 Server-01 啟用轉送 |
| 重開機後介面還是 `enp0s3` | `.link` 的 `OriginalName` 寫了 `enp0s3` | 改成 `OriginalName=eth0`、`dracut -f`、重開機 |
| `httpd -t` 報 `localhost.crt does not exist` | `httpd-init` 尚未在第一次啟動時建立它 | 先 `systemctl enable --now httpd`，再 `httpd -t` |
| `update-ca-trust` 印 `Permission denied` | 沒有以 root 執行 | 加 `sudo` 重跑 |
| `mstsc` 錯誤碼 `0x4`、日誌 `Credentials are not set` | 多半是 `set-credentials` 後服務未重啟（單次觀察，重啟後即可連線） | `sudo systemctl restart gnome-remote-desktop` |
| 本機 `curl` 自己的站台回 403 | `Require ip` 只允許 192.168.1.190 | 設計如此，要從 WK-01 測 |
| VirtualBox 開機很慢 | 未啟用 VT-x／巢狀虛擬化 | 於 BIOS 開啟 VT-x，或調降記憶體 |
