# 線上安裝套件（有網際網路時）

::: info 本章對應
Linux 章第 4、5、6 節（HTTPS、遠端桌面、NTP）所需的套件。本章是 [準備離線 RPM 套件](/guide/linux-rpm) 的**線上版**：Linux-01 能直接連到 Fedora 映像站時，套件一行一行裝就好，不用先做本地套件庫。
:::

::: warning 什麼時候用哪一章
- **Linux-01 連得上網際網路**（在家練習、或主辦單位允許）：用本章。
- **考場沒有對外網路**：用 [準備離線 RPM 套件](/guide/linux-rpm)，而且要在考前備妥。

不確定考場有沒有網路時，兩章都走一遍；離線那章才是保險。
:::

::: warning 實測範圍
- **已實測**：在 Fedora 43 容器中，本章每一個套件名稱都能解析（`dnf install --assumeno`，只預覽、不安裝）。並用「`httpd` 2.4.64 加 `pcre2-utf16` 10.46」模擬安裝光碟的狀態，預覽 `mod_ssl`：線上套件庫會把 `httpd`、`pcre2` 等**一起升級**，沒有 `conflicting requests`，也不需要 `--allowerasing` 或 `offline.gpgkey`。
- **未實測**：在我們的實機 Linux-01 上線上安裝。實驗環境的 WAN 沒有連到網際網路（見 [Linux 章](/guide/linux) 的實測範圍），所以本章指令沒有在實機上跑過；下面的輸出描述以 dnf 一般行為為準，**以你自己看到的畫面為準**。
:::

## 0. 一次只打一個指令

本章每個指令都**單獨**一個區塊：打完、按 Enter、看完輸出再打下一個。不要把幾行一起貼進終端機：

- 前一個指令失敗時，後面的指令會在錯誤的狀態下繼續執行，之後很難回頭找原因。
- 套件安裝會問 `y/N` 或需要輸入 `sudo` 密碼，一次貼多行時，後面的字可能被這些提示吃掉（我們在 [Linux 章](/guide/linux) 的 `update-ca-trust` 遇過類似情形，但原因未證實）。

## 1. 確認網路通到外面

Linux-01 要先連得上外網，才談得到線上安裝。先確認版本：

```bash
cat /etc/fedora-release
```

應顯示 `Fedora release 43`。再測試名稱解析加連線：

```bash
ping -c 3 fedoraproject.org
```

三個封包都有回應才往下。接著讓 `dnf` 試著抓取套件庫資料：

```bash
sudo dnf makecache
```

結束且沒有 `Curl error` 就代表映像站連得到。

::: details 這幾步失敗時怎麼判斷
先分清楚是「路由」還是「名稱解析」：

```bash
ping -c 3 1.1.1.1
```

- **`1.1.1.1` 通、`fedoraproject.org` 不通**：問題在 DNS。Linux 章把 Linux-01 的 DNS 設成 `192.168.1.254`（Server-01），所以 Server-01 的 DNS 必須能轉送到外面；或在 Linux-01 暫時改用其他 DNS：`nmcli connection modify Eth0 ipv4.dns 1.1.1.1`，再 `nmcli connection up Eth0`。
- **兩個都不通**：問題在路由或閘道。確認 `ip route` 有預設路由，且閘道 `120.118.1.1`（Server-01 的 WAN 側）本身連得到網際網路。
- `dnf` 出現 `Curl error (6)`＝找不到主機（DNS）、`Curl error (7)`＝連不上、`Curl error (28)`＝逾時。

這段判斷是依 dnf 與網路的一般行為整理，**沒有在我們的實驗環境重現**。
:::

## 2. 安裝套件

Fedora 43 Workstation 安裝完成時已經有大部分套件（見 [準備離線 RPM 套件](/guide/linux-rpm) 第 6 節的說明）；已安裝的套件，`dnf` 會說已安裝並跳過，不會出錯。為了不依賴安裝光碟的內容，下面仍然**逐一**列出。

`-y` 是自動回答 yes。想先看 dnf 要做什麼，就把 `-y` 拿掉，看過清單再按 `y`。

### 2.1 HTTPS 站台（Linux 章第 4 節）

Apache：

```bash
sudo dnf install -y httpd
```

HTTPS 模組：

```bash
sudo dnf install -y mod_ssl
```

::: tip 裝 mod_ssl 時 httpd 也會一起升級
線上套件庫的 `mod_ssl` 比光碟內的新，需要同版本的 `httpd-core`，所以 dnf 會把 `httpd`、`httpd-tools`、`pcre2` 等一起升級（我們在容器模擬中看到 8 個套件升級，**實機未驗證**）。這是正常的，不需要加 `--allowerasing`。
:::

### 2.2 時間伺服器（Linux 章第 6 節）

```bash
sudo dnf install -y chrony
```

### 2.3 `semanage`（SELinux 設定用）

```bash
sudo dnf install -y policycoreutils-python-utils
```

### 2.4 遠端桌面方式 A：GNOME 內建 RDP

```bash
sudo dnf install -y gnome-remote-desktop
```

### 2.5 遠端桌面方式 B：xrdp 加 X11 桌面（用得到才裝）

xrdp 本體：

```bash
sudo dnf install -y xrdp
```

```bash
sudo dnf install -y xorgxrdp
```

```bash
sudo dnf install -y xrdp-selinux
```

X11 桌面（XFCE）。不用 `@xfce-desktop` 群組，改用套件名稱，與離線章的做法一致：

```bash
sudo dnf install -y xfce4-session xfwm4 xfdesktop Thunar xfce4-panel xfce4-settings xfce4-terminal
```

::: warning 方式 B 會裝很多東西
我們在容器中預覽，XFCE 這一行需要新增 300 多個套件。時間與流量都比方式 A 多很多；方式 A 能完成題目就不要裝。
:::

### 2.6 VirtualBox 共用資料夾工具（只有要掛共用資料夾才需要）

```bash
sudo dnf install -y virtualbox-guest-additions
```

## 3. 確認安裝結果

每個指令單獨執行：

```bash
rpm -q httpd
```

```bash
rpm -q mod_ssl
```

```bash
rpm -q chrony
```

```bash
/usr/sbin/httpd -v
```

```bash
chronyd --version
```

```bash
command -v semanage
```

```bash
command -v htpasswd
```

`rpm -q` 應各印出一行套件名稱與版本；`command -v` 應印出路徑。`rpm -q` 說 `package ... is not installed` 的，回到第 2 節補裝。

安裝完成後，回到 [Linux-01 章](/guide/linux) 繼續設定憑證、虛擬主機與服務。**先不要啟動 httpd**，憑證備妥才啟動。

## 4. 線上與離線的差別

| 項目 | 線上（本章） | 離線（[準備離線 RPM 套件](/guide/linux-rpm)） |
| --- | --- | --- |
| 需要網際網路 | 需要 | 不需要，但**考前**要備妥套件庫 |
| 簽章金鑰 | 套件庫已設定金鑰，不用多做 | 臨時套件庫沒有金鑰，要加 `--setopt=offline.gpgkey=…` |
| 版本衝突 | 一般不會；dnf 會自動升級相依套件 | 套件庫比系統新時會 `conflicting requests`，要加 `--allowerasing` |
| 指令 | `sudo dnf install -y <套件>` | `sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms … <套件>` |
| 套件版本 | 當天最新 | 準備那天的版本 |
| 事前準備 | 無 | 建立 Fedora 43 虛擬機、下載、`createrepo_c`、共用資料夾 |

## 5. 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| `Curl error (6): Could not resolve host` | DNS 解析失敗 | 見第 1 節的判斷；先確認 `ping 1.1.1.1` |
| `Curl error (7)` 或 `(28)` | 沒有路由或逾時 | 確認 `ip route` 的預設路由與閘道 |
| `No match for argument: xxx` | 套件名稱打錯，或映像站資料還沒抓到 | 檢查拼字；`sudo dnf makecache` 後重試 |
| 安裝很慢或中途斷線 | 映像站或頻寬 | 重新執行同一個指令，已下載的部分會沿用 |
| 想確認有沒有裝過 | – | `rpm -q <套件>` |

上表的症狀與處理是 dnf 的一般行為，**未在我們的實驗環境重現**。

## 6. 哪些測過、哪些沒測

- **在 Fedora 43 容器中測過**：第 2 節所有套件名稱都能解析（預覽，未實際安裝）；以「`httpd` 2.4.64 加 `pcre2-utf16` 10.46」模擬光碟狀態後，`mod_ssl` 的線上預覽為純升級，沒有衝突。
- **未實測**：在實機 Linux-01 上實際執行線上安裝；第 1 節的網路判斷；安裝後 `httpd`／`chrony` 等服務的行為（這部分的實機結果見 [Linux-01 章](/guide/linux)，那是用離線套件庫裝出來的，套件版本與線上安裝相同的前提**未確認**）。
