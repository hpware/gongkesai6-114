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
| 網路 | **橋接介面卡（Bridged）**，綁定接 WAN（`120.118.1.0/24`）的實體網卡（本機為 Proxmox `net0`／`testvnet`） |

### 確認要橋接哪張網卡

確認 IPv4 為 `120.118.1.1` 的網卡即為 WAN 網卡（切勿選成 `192.168.1.254` 的 Host-Only）：

- 圖形介面：按 `Win + R` 輸入 `ncpa.cpl`，查看哪張網卡的狀態顯示 `120.118.1.1`。
- 或用 `ipconfig`：

```powershell
ipconfig | Select-String -Pattern "adapter","IPv4"
```

- 列出 VirtualBox 偵測到的橋接介面名稱：

```powershell
& "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" list bridgedifs |
    Select-String "Name:|IPAddress:|Status:"
```

![list bridgedifs：紅框顯示實體網卡名稱與 120.118.1.1](/img/linux-10-bridged-wan.png)

::: warning 巢狀虛擬化下橋接清單可能為空
實測在 Proxmox 虛擬機內安裝 VirtualBox 時，橋接驅動程式 `VBoxNetLwf` 可能未註冊成功而導致 `list bridgedifs` 空白。切勿改用 Host-Only 或 Internal Network（會與附表 A 的 `120.118.1.100` 衝突），請以系統管理員身分嘗試重裝驅動程式：

```cmd
:: 以管理員身分執行（路徑依實際安裝位置）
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

& $vbm controlvm "Linux-01" acpipowerbutton       # 等 VMState 變成 poweroff
& $vbm modifyvm "Linux-01" --nic1 bridged `
        --bridgeadapter1 "Intel(R) 82574L Gigabit Network Connection"

& $vbm showvminfo "Linux-01" --machinereadable |
    Select-String 'nic1=|bridgeadapter1='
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

檢查為什麼失敗**未查明**（同一片媒體在較早的實作中可以安裝）。

**避開的做法：** 在選單上按 `↑` 選第一項 `Start Fedora-Workstation-Live` 再按 Enter，就不會執行媒體檢查。這一步在本章測試時**沒有成功走完**（測試在這之前中斷），所以「選第一項就能進到安裝程式」尚未證實。另一個做法是在選單上按 `e`，把 `rd.live.check` 刪掉後按 `Ctrl+X`，同樣沒有測試。
:::


![歡迎畫面：紅框「Install Fedora Linux…」](/img/linux-02-installer-welcome.png)

![Welcome 頁：語言選 English (United States)、鍵盤 us，按紅框「Next」](/img/linux-05-language.png)

![Installation method：紅框確認 53.7 GB 磁碟與 Use entire disk](/img/linux-06-method.png)

![Storage configuration：取消或不勾紅框的 Encrypt my data](/img/linux-07-storage.png)

![Review and install：確認 sda 53.7 GB、btrfs 後按「Erase data and install」](/img/linux-08-review.png)

![安裝進行中畫面](/img/linux-09-progress.png)

安裝完成並首次開機後，開啟終端機設定主機名稱並啟用 root 帳號（Fedora 預設鎖定 root）：

```bash
sudo hostnamectl set-hostname Linux-01
sudo passwd root          # 題目未規定 root 密碼，本指南用 Skills@2025
```

網路設定不需在安裝程式裡做，留到下一節用 `nmcli` 指定 `120.118.1.100/24`。

## 2. 網路設定

![首次開機精靈 About You：紅框填入 Full Name 與 Username](/img/linux-91-account.png)

![Linux-01 VM 設定：Fedora、D:\VMachine\Linux-01、nic1=bridged、記憶體 4096 MB](/img/linux-196-vminfo.png)

```bash
# 1. 先看現在的介面叫什麼（Fedora 預設是 enp0s3 / ens33 這類）
ip -br link
nmcli device status
```

附表 A 要求介面名稱為 `Eth0`。變更裝置名稱須建立 systemd `.link` 檔，僅修改 NetworkManager 連線名稱不夠：

```bash
# 2. 用 udev/systemd 把裝置改名（把 enp0s3 換成你實際的名稱）
sudo tee /etc/systemd/network/10-eth0.link > /dev/null <<'EOF'
[Match]
OriginalName=enp0s3

[Link]
Name=Eth0
EOF

sudo dracut -f
sudo reboot
```

重開後確認：

```bash
ip -br link          # 應該看到 Eth0
```

```bash
# 3. 用新的介面名建立連線並設靜態 IP
sudo nmcli connection add type ethernet ifname Eth0 con-name Eth0 \
  ipv4.method manual \
  ipv4.addresses 120.118.1.100/24 \
  ipv4.gateway 120.118.1.1 \
  ipv4.dns 192.168.1.254
sudo nmcli connection up Eth0

ip -br addr show Eth0     # 確認位址掛在 Eth0 上
ip route                  # 確認 default via 120.118.1.1
```

::: warning 實測 `.link` 改名可能不生效
實作機套用 `.link` 並執行 `dracut -f` 後，重開機執行 `ip -br link` 仍顯示 `enp0s3`。重開機後務必以 `ip -br link` 確認；若裝置名稱未變更，至少先將 NetworkManager 連線名稱改為 `Eth0`（先以 `nmcli connection show` 查詢連線名稱，再執行 `nmcli connection modify <連線名> connection.id Eth0`），並確認 IP 位址設於該介面。評分會同時檢查介面名稱與位址。
:::

Linux-01 位於 WAN 網段（`120.118.1.0/24`），DNS 須指向 Server-01 的 LAN 位址（`192.168.1.254`）才能解析 `ksvs.edu`；若無法連線，請檢查 Server-01 的 IPv4 轉送設定。

## 3. 建立 Lab01–Lab70

建立 70 個帳號、群組 `LabGroup`、密碼 `Lab2025@`，並以 `-s /bin/bash` 指定 Login Shell（未加 `-s` 時預設可能為 `/bin/sh` 或 `/sbin/nologin`，會直接扣分）：

```bash
sudo groupadd LabGroup

for i in $(seq 1 70); do
  n=$(printf "%02d" $i)
  sudo useradd -m -g LabGroup -s /bin/bash "Lab$n"
  echo "Lab$n:Lab2025@" | sudo chpasswd
done
```

驗證：

```bash
# 用「主要群組」計數才對（useradd -g 設的是 primary group，不會出現在 getent group 的附加成員欄）
getent passwd | awk -F: '$4=='"$(getent group LabGroup | cut -d: -f3)"' {print $1}' | wc -l   # 70
getent passwd Lab01                                     # shell 應為 /bin/bash
```

## 4. HTTPS 站台（linux.ksvs.edu）

### 安裝 Apache 與 mod_ssl

考場沒有對外網路時，`dnf install` 連不到映像站會直接失敗。請先照 [準備離線 RPM 套件](/guide/linux-rpm) 在自己的筆電上備妥含相依套件的本地套件庫，再回到本節安裝。

::: tip 套件從哪裡來
`httpd`（含 `httpd-core`、`httpd-tools`）、`mod_ssl`、`mod_http2`、`fedora-logos-httpd`、`apr-util`、`mailcap` 等都已列在離線套件清單中，不需要在這裡另外下載。
:::

```bash
# 共用資料夾掛在 /mnt/rpms（見「準備離線 RPM 套件」第 5 節）
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms \
  httpd mod_ssl mod_http2 fedora-logos-httpd apr-util mailcap httpd-tools

sudo systemctl enable httpd     # 只設開機啟動，先不要 start（憑證還沒好）
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

### 建立網站內容

```bash
sudo mkdir -p /var/www/linux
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
sudo openssl req -new -newkey rsa:2048 -nodes \
  -keyout /etc/pki/tls/private/linux.key \
  -out /tmp/linux.csr \
  -subj "/C=TW/ST=Kaohsiung/O=KSVS/CN=linux.ksvs.edu" \
  -addext "subjectAltName=DNS:linux.ksvs.edu"

cat /tmp/linux.csr        # 複製整段（含 BEGIN/END）貼到 Windows 的 C:\linux.csr
```

**步驟 2A：透過 `/certsrv` 網頁申請（建議）**

在 Fedora 瀏覽器開啟 `http://192.168.1.254/certsrv`（僅支援 http，https 無法連線）→ **申請憑證** → **進階憑證申請** → 憑證範本選 **Web Server** → 貼入 `/tmp/linux.csr` → **提交** → 選 **Base 64 編碼** → **下載憑證**（`certnew.cer`），再回首頁 **下載 CA 憑證**。

```bash
# 下載回來的檔名通常是 certnew.cer / certnew.p7b
sudo cp ~/下載/certnew.cer /etc/pki/tls/certs/linux.crt
```

從 Windows CA 下載的 `.cer` 可能是 DER 格式（Apache 與 `update-ca-trust` 皆須使用 PEM 格式），先以 `file` 確認，若顯示 `data` 則需轉換格式：

```bash
file /etc/pki/tls/certs/linux.crt          # 看到 "data" 就是 DER
sudo openssl x509 -inform der -in /etc/pki/tls/certs/linux.crt \
  -out /etc/pki/tls/certs/linux.crt.pem
sudo mv /etc/pki/tls/certs/linux.crt.pem /etc/pki/tls/certs/linux.crt
sudo openssl x509 -in /etc/pki/tls/certs/linux.crt -noout -subject   # 能印出 CN 就是 PEM
```

**步驟 2B（備案）：在 Server-01 以 certreq 簽發**

```powershell
# C:\linux.csr 內容就是上面那段 Base64
certreq -submit -config "Server-01\KSVS-Root-CA" `
        -attrib "CertificateTemplate:WebServer" `
        C:\linux.csr C:\linux.cer

# 匯出根 CA 憑證（實測 certutil -ca.cert 會印出說明而不是匯出，改用這個）
$ca = Get-ChildItem Cert:\LocalMachine\Root | Where-Object { $_.Subject -match 'KSVS-Root-CA' } | Select-Object -First 1
Export-Certificate -Cert $ca -FilePath C:\ca.cer -Force
```

**步驟 3：將憑證統一放到固定路徑**

不論採用 2A 或 2B，請統一整理至 `/etc/pki/tls/certs/linux.crt`、`/etc/pki/tls/certs/ca.crt` 與 `/etc/pki/tls/private/linux.key`，避免在目前目錄下誤覆蓋檔案：

```bash
# 不論走 2A（網頁下載）或 2B（certreq），最後都放到這兩個絕對路徑
# 先把兩個檔案放到固定的 /tmp 名稱（網頁下載的 certnew.cer 也要先改名）
sudo mv "$(xdg-user-dir DOWNLOAD)/certnew.cer" /tmp/linux.cer 2>/dev/null || true
# ca 憑證同理：下載的檔案改名為 /tmp/ca.cer
sudo test -f /tmp/linux.cer && echo "server cert OK"
sudo test -f /tmp/ca.cer    && echo "root cert OK"

# 若是 DER，先轉成 PEM（看到 "data" 就是 DER）
sudo file /tmp/linux.cer | grep -q data && sudo openssl x509 -inform der -in /tmp/linux.cer -out /tmp/linux.cer.pem && sudo mv /tmp/linux.cer.pem /tmp/linux.cer
sudo file /tmp/ca.cer    | grep -q data && sudo openssl x509 -inform der -in /tmp/ca.cer    -out /tmp/ca.cer.pem    && sudo mv /tmp/ca.cer.pem    /tmp/ca.cer

sudo cp /tmp/linux.cer /etc/pki/tls/certs/linux.crt
sudo cp /tmp/ca.cer    /etc/pki/tls/certs/ca.crt

# 確認是 PEM（看到 "data" 就是 DER，要轉）
sudo file /etc/pki/tls/certs/linux.crt
sudo openssl x509 -in /etc/pki/tls/certs/linux.crt -noout -subject

sudo chmod 600 /etc/pki/tls/private/linux.key
sudo restorecon -Rv /etc/pki/tls
```

#### 方式二：自簽憑證（僅供除錯，正式評分請用方式一）

```bash
sudo openssl req -x509 -nodes -days 825 -newkey rsa:2048 \
  -keyout /etc/pki/tls/private/linux.key \
  -out /etc/pki/tls/certs/linux.crt \
  -subj "/C=TW/ST=Kaohsiung/O=KSVS/CN=linux.ksvs.edu" \
  -addext "subjectAltName=DNS:linux.ksvs.edu"
```

### 建立瀏覽帳號

```bash
sudo htpasswd -c /etc/httpd/.htpasswd root
# 密碼輸入 Skills@2025
```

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

### 檢查設定、啟動、驗證

```bash
sudo httpd -t              # 設定語法檢查，必須是 Syntax OK
sudo systemctl enable --now httpd
sudo systemctl restart httpd   # 之後每次改設定都要 restart

sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

在 WK-01 測試（請勿加 `-k`；Windows PowerShell 5.1 的 `curl` 是 `Invoke-WebRequest` 的別名，不支援 `-u`，須執行 `curl.exe`）：

```powershell
curl.exe -u root:Skills@2025 https://linux.ksvs.edu/ -o NUL -w "%{http_code}\n"
```

檢查憑證 SAN：

```bash
openssl s_client -connect linux.ksvs.edu:443 -servername linux.ksvs.edu </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -issuer -ext subjectAltName
```

### 讓 Fedora 信任內部根 CA

```bash
sudo cp /etc/pki/tls/certs/ca.crt /etc/pki/ca-trust/source/anchors/ksvs-root-ca.crt
sudo update-ca-trust
# 驗證信任：在 Fedora 上抓 www 站台（不受 WK 的 IP 限制影響），不加 -k
curl https://www.ksvs.edu/ -o /dev/null -w "%{http_code}\n"    # 200 且無憑證警告
```

### 離線安裝 `mod_ssl` 實測紀錄

實作環境當時是把預先下載的 RPM 檔複製到 `/tmp` 後離線安裝（建議改用 [準備離線 RPM 套件](/guide/linux-rpm) 的做法）：

```bash
# 在 Linux 上（RPM 已放到 /tmp）
sudo dnf install -y --disablerepo='*' /tmp/mod_ssl-*.rpm
sudo systemctl restart httpd
```

實測 `httpd` 監聽 80 與 443 埠，Windows 端執行 `curl.exe https://linux.ksvs.edu/` 回傳 200，憑證為 `subject=CN=linux.ksvs.edu`、`issuer=CN=KSVS-Root-CA`。

![httpd 狀態：enabled／active；下方 403 為尚未建立 index.html 所致，非憑證問題](/img/linux-194-httpd.png)

兩個常見誤判：

- **勿用 `sed -i 's/\r//'` 清憑證換行**：在部分 shell 中會將 Base64 內的字母 `r` 全部刪除，導致「Could not find certificate」；請改用 `tr -d '\r'`。
- **回傳 403 不一定是憑證錯誤**：TLS 交握成功但缺少 `index.html` 時，Apache 也會回傳 403。

## 5. 遠端桌面（5555 埠）

題目要求 Notebook-01 以 5555 埠遠端桌面操控 Linux-01（加密方式不拘）。

::: warning 本節尚未實機驗證
5555 埠遠端桌面目前尚未完成實機連線測試（套件僅在容器中測過下載與安裝，未實際從 Notebook-01 連入）。Fedora 43 Workstation 預設僅有 Wayland（無 X11），直接安裝 `xrdp` 連線會黑畫面，請依需求擇一採用下方兩種方式。
:::

**方式 A：GNOME 內建 RDP（不需安裝 X11）**

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms gnome-remote-desktop
sudo grdctl --system rdp enable
sudo grdctl --system rdp set-port 5555
sudo grdctl --system rdp set-credentials labadmin 'Skills@2025'

# GNOME 的 system RDP 需要 TLS 金鑰／憑證，否則連線會被拒絕
# 目錄要先存在，套件裝好不一定會建立
sudo mkdir -p /etc/gnome-remote-desktop

# 憑證請用 KSVS-Root-CA 簽發的那張（題目第 6 項要求由 CA 提供遠端服務憑證），
# 不要用自簽；把之前簽好的 linux.crt／linux.key 複製過來即可
sudo cp /etc/pki/tls/certs/linux.crt /etc/gnome-remote-desktop/rdp-tls.crt
sudo cp /etc/pki/tls/private/linux.key /etc/gnome-remote-desktop/rdp-tls.key
sudo chown gnome-remote-desktop: /etc/gnome-remote-desktop/rdp-tls.*
sudo chmod 600 /etc/gnome-remote-desktop/rdp-tls.key
sudo grdctl --system rdp set-tls-key /etc/gnome-remote-desktop/rdp-tls.key
sudo grdctl --system rdp set-tls-cert /etc/gnome-remote-desktop/rdp-tls.crt

# 驗證：5555 要在聽、服務要是 active
sudo ss -lntp | grep 5555
systemctl status gnome-remote-desktop --no-pager | head -5
sudo systemctl enable --now gnome-remote-desktop
sudo firewall-cmd --permanent --add-port=5555/tcp && sudo firewall-cmd --reload
```

**方式 B：安裝 X11 桌面搭配 xrdp**

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms \
  xrdp xorgxrdp xrdp-selinux
# 需要 X11 桌面時，用套件名稱逐一安裝（不要用 @xfce-desktop 群組，原因見下方說明）
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms \
  xfce4-session xfwm4 xfdesktop Thunar xfce4-panel xfce4-settings xfce4-terminal
sudo systemctl enable --now xrdp
sudo sed -i 's/^port=3389/port=5555/' /etc/xrdp/xrdp.ini
sudo systemctl restart xrdp
```

::: warning 離線環境不要用 `@xfce-desktop` 群組安裝
`createrepo_c` **預設不產生群組（comps）中介資料**，所以 `dnf install --repofrompath=... @xfce-desktop` 會回 `No match for argument: xfce-desktop`。請改用套件名稱逐一安裝（僅在容器中測過）。下載指令見 [準備離線 RPM 套件](/guide/linux-rpm#_3-4-x11-桌面-xrdp-方式-b-才需要)。
:::

傳統 xrdp 設定與防火牆放行（方式 B 參考）：

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms xrdp xorgxrdp
sudo systemctl enable --now xrdp

# 改監聽埠 5555
sudo sed -i 's/^port=3389/port=5555/' /etc/xrdp/xrdp.ini
sudo systemctl restart xrdp

sudo firewall-cmd --permanent --add-port=5555/tcp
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
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms chrony

# 上游：考場若無網際網路，改成可達的 NTP 或下面改用 local stratum
sudo sed -i 's/^pool .*/pool time.windows.com iburst/' /etc/chrony.conf

# 開放內網與 WAN 網段來校時
echo "allow 192.168.0.0/16" | sudo tee -a /etc/chrony.conf
echo "allow 120.118.0.0/16" | sudo tee -a /etc/chrony.conf

sudo systemctl enable --now chronyd
# 若剛改過設定，用 restart 才會重新載入
sudo systemctl restart chronyd

sudo firewall-cmd --permanent --add-service=ntp
sudo firewall-cmd --reload

chronyc tracking      # 看這一台自己的時間狀態
sudo ss -lunp | grep 123   # 確認有在監聽 123/UDP
```

![離線 chronyc tracking：Stratum 10、Leap status Normal](/img/ntp-01-linux-tracking.png)

::: warning 無對外網路時的離線設定
考場通常沒有對外網路（本指南實作環境亦同）。將上游伺服器註解掉，並改用 `local stratum 10` 以本機時鐘提供校時，Windows 用戶端同樣能對 `time.ksvs.edu` 同步時間：

```bash
# 1. 把 pool/server 註解掉（不要留著抓不到的上游）
sudo sed -i 's/^pool /#pool /; s/^server /#server /' /etc/chrony.conf

# 2. 讓這一台用自己的時鐘當來源
echo "local stratum 10" | sudo tee -a /etc/chrony.conf

sudo systemctl restart chronyd

# 3. 手動把時間設成正確值（考場會給你現在的標準時間）
sudo date -s "2026-12-01 09:00:00"

# 4. 確認 chronyd 接受這個時間
sudo chronyc makestep
chronyc tracking
```
:::

## 7. 驗證清單

![驗證總覽：主機名 Linux-01、Fedora Linux 43、LabGroup 70 帳號、sshd 與 chronyd 皆 active](/img/linux-190-verify.png)

![網路狀態：120.118.1.100/24（enp0s3）、預設閘道 120.118.1.1](/img/linux-181-check.png)

![由 Linux ping Server LAN（192.168.1.254）：2 封包、0% 遺失](/img/linux-193-ping-lan.png)

- [ ] 虛擬機位於 `D:\VMachine\Linux-01`
- [ ] 磁碟 50 GB
- [ ] `Linux-01` 可解析、可 ping
- [ ] `Lab01`–`Lab70` 都存在，shell 為 `/bin/bash`
- [ ] `https://linux.ksvs.edu` 可正常開啟，且需輸入帳密
- [ ] 僅 WK-01 可存取
- [ ] Notebook-01 可透過 5555 埠遠端桌面連線
- [ ] Linux-01 已同步上游時間（`chronyc tracking` 顯示正常，或離線時 `local stratum 10` 生效）

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| 帳號 shell 是 `/bin/sh` | `useradd` 未加 `-s` | 執行 `usermod -s /bin/bash Lab01` |
| HTTPS 連不上 | 防火牆未開啟 | 執行 `firewall-cmd --add-service=https` |
| 憑證警告 | 自簽憑證 | 匯入根 CA 或以內部 CA 簽發 |
| xrdp 無法啟動 | SELinux 封鎖 5555 埠 | 執行 `semanage port -a` 放行 |
| 無法解析 ksvs.edu | DNS 未指向 Server-01 | 以 `nmcli` 修改 DNS |
| VirtualBox 開機很慢 | 未啟用 VT-x／巢狀虛擬化 | 於 BIOS 開啟 VT-x，或調降記憶體 |
