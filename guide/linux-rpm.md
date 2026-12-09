# 準備離線 RPM 套件

::: info 本章對應
第 4、6、8、9 項的**前置作業**：考場沒有對外網路，`dnf` 連不到映像站就直接失敗，必須先把 RPM 與相依套件備妥。本章在自己的 Windows 筆電上完成準備，再透過 VirtualBox 共用資料夾把檔案交給 Linux-01。

**這一章要在考前、在自己的筆電上做**，不要等到考場才下載。
:::

::: tip 有網際網路時
Linux-01 連得上網際網路（在家練習、或主辦單位允許）時，可以直接線上安裝，不必做本地套件庫，見 [線上安裝套件](/guide/linux-online)。本章是離線版。
:::

::: tip 一次只打一個指令
本章每個指令都單獨一個區塊：打完、按 Enter、看完輸出再打下一個，不要整段貼進終端機。
:::

::: warning 先確認競賽是否允許自備套件
各競賽對「可否攜帶預先下載的套件」規定不同，本章不預設哪一種答案。請在賽前向主辦單位確認；練習時也完整走一次，確認自己的做法在現場不會違規。
:::

## 0. 整體流程

| 步驟 | 在哪台機器 | 做什麼 | 本章驗證狀態 |
| --- | --- | --- | --- |
| 1 | 自己的 Windows 筆電（有網際網路） | 安裝 VirtualBox，建立同版本 Fedora 虛擬機 | 未實測 |
| 2 | 同上 | 建立指向 Windows「下載」資料夾的共用資料夾 | 未實測 |
| 3 | 上述 Fedora 虛擬機的終端機 | 下載含相依的 RPM，並建立本地套件庫 | 指令已實測 |
| 4 | Windows 筆電 | 把整個資料夾複製到 USB 隨身碟 | 未實測 |
| 5 | 考場 Server-01（Windows Server） | USB → 硬碟 → 掛成 Linux-01 的共用資料夾 | 共用資料夾部分已實測（USB 未實測） |
| 6 | Linux-01 的終端機 | 用本地套件庫離線安裝 | 已在 Fedora 43 實機實測（需 `offline.gpgkey`；套件庫比系統新時另需 `--allowerasing`，見第 6 節） |

::: tip 為什麼要「同版本、同架構」
RPM 綁定發行版與架構。本指南的 Linux-01 是 **Fedora 43 Workstation x86_64**，所以準備用的虛擬機也必須是 Fedora 43 x86_64。用 Fedora 42、aarch64 或 RHEL 系下載的套件，到了 Linux-01 會出現相依衝突或根本無法安裝。
:::

## 1. 在筆電安裝 VirtualBox 並建立 Fedora 虛擬機

::: warning 本節未實測
本節的 VirtualBox 操作尚未實機驗證，請以自己看到的畫面為準。
:::

這台虛擬機只是「下載與打包用的工作機」，規格不用比照考試：

1. 安裝 VirtualBox 7.x，安裝注意事項見 [VirtualBox 建置虛擬機](/guide/virtualbox#_1-安裝-virtualbox)。
2. **機器 → 新增**：

   | 欄位 | 值 |
   | --- | --- |
   | 名稱 | `RPM-Prep`（名稱自取，不影響計分） |
   | 類型／版本 | Linux / Fedora (64-bit) |
   | 記憶體 | 2048 MB 以上 |
   | 硬碟 | 20 GB 以上（套件庫本身約 0.7 GB，但要留安裝空間） |
   | 網路 | **NAT**（預設值即可；這台要能上網，與 Linux-01 的橋接設定無關） |

3. 掛上 **Fedora 43 Workstation Live ISO** 開機安裝，流程與 [Linux-01 章](/guide/linux#_1-建立虛擬機)相同（Storage 頁不要勾選加密）。
4. 安裝完成先關機，至 **設定 → 儲存裝置** 移除 ISO，再從硬碟開機。
5. 首次開機完成 Initial Setup（建立使用者）後，開啟終端機確認版本與架構：

確認版本，應為 `Fedora release 43`：

```bash
cat /etc/fedora-release
```

確認架構，應為 `x86_64`：

```bash
uname -m
```

::: danger 這台不是 Linux-01
`RPM-Prep` 只是下載用的工作機：網路用 NAT、名稱隨意、不需要改名為 `Eth0`，也不用設靜態 IP。考場的 Linux-01 仍照 Linux 章建立與設定。
:::

## 2. 建立 VirtualBox 共用資料夾

::: warning 實測範圍
- **已實測（在安裝好的 Fedora 43 Workstation 上）**：`rpm -q virtualbox-guest-additions` 為 `virtualbox-guest-additions-7.1.8-2.fc43.x86_64`（我們這片 Live ISO 已預先安裝，其他光碟未確認；沒有就補裝）；`sudo mount -t vboxsf rpms /mnt/rpms` 結束碼 0，`ls` 看得到套件；共用資料夾設成唯讀時，在裡面寫檔會得到 `Read-only file system`；重開機後掛載**不會保留**（`mount | grep -c vboxsf` 為 `0`）。共用資料夾是在 Windows 端預先建好的（`rpms` → `D:\rpm-repo`，唯讀），不是照本章 2.2 的圖形介面建立。
- **未實測**：「RPM-Prep 筆電」那一側的 VirtualBox 圖形介面操作（上面的 2.1、2.2）、在共用資料夾**可寫入**時 `dnf download --destdir /mnt/rpms` 直接寫入的效果。

做法是讓 Fedora 客體直接看到 Windows 上的一個資料夾。套件下載後就落在 Windows 磁碟裡，關機也不會消失。

### 2.1 Windows 端：先建好資料夾

在筆電上建立（或直接用既有的下載資料夾）：

```text
C:\Users\<你的使用者>\Downloads\rpm-repo
```

### 2.2 VirtualBox 端：掛成共用資料夾

1. 把 `RPM-Prep` **完全關機**（不是暫停，也不是存檔離開）。
2. **設定 → 共用資料夾 → 新增共用資料夾**（右側帶 `+` 的圖示）。
3. 填寫：

   | 欄位 | 值 |
   | --- | --- |
   | 資料夾路徑 | `C:\Users\<你的使用者>\Downloads\rpm-repo` |
   | 資料夾名稱 | `rpms` ← **這個名稱就是客體看到的分享名稱** |
   | 自動掛載 | 不勾選（下面手動掛到固定位置） |
   | 設為永久 | 勾選 |
   | 唯讀 | **不要勾**（第 3 步要寫入檔案） |

4. 按 **確定** 後開機。

### 2.3 Fedora 客體：掛載共用資料夾

實測我們這片 Live ISO 安裝完成後已經有 `virtualbox-guest-additions`，不過仍建議先確認，沒有再補裝：

先確認客體工具已安裝：

```bash
rpm -q virtualbox-guest-additions
```

若顯示未安裝，補裝（需要網際網路，或改用離線套件庫）：

```bash
sudo dnf install -y virtualbox-guest-additions
```

建立掛載點：

```bash
sudo mkdir -p /mnt/rpms
```

掛載共用資料夾：

```bash
sudo mount -t vboxsf rpms /mnt/rpms
```

確認看得到檔案：

```bash
ls /mnt/rpms
```

重開機後需要再執行一次 `mount`。實測該資料夾有 517 個 RPM、共 664M，掛載後 `ls /mnt/rpms/*.rpm | wc -l` 與 `du -sh` 都能正常讀取。

::: warning 掛載失敗時檢查
1. 共用資料夾是否在虛擬機**關機時**新增。
2. `mount -t vboxsf` 後面要接**資料夾名稱**（`rpms`），不是 Windows 路徑。
:::

## 3. 在 Fedora 終端機下載套件並建立本地套件庫

以下全部在 `RPM-Prep` 的終端機裡執行。

### 3.1 安裝 `createrepo_c`

```bash
sudo dnf install -y createrepo_c
```

### 3.2 下載本章需要的套件（含相依）

這是**一個**指令（只是很長，請整行複製，不要自己斷行）：

```bash
sudo dnf download --destdir /mnt/rpms --resolve --alldeps --arch=x86_64 --arch=noarch httpd mod_ssl mod_http2 fedora-logos-httpd apr-util mailcap httpd-tools chrony policycoreutils-python-utils gnome-remote-desktop xrdp xorgxrdp xrdp-selinux virtualbox-guest-additions
```

各參數的意義（**Fedora 43 是 dnf5，選項名稱與舊版 dnf 不同；以下在 Fedora 43 容器中實測過，本輪實機沒有重跑**）：

| 參數 | 作用 |
| --- | --- |
| `--destdir` | 下載目的資料夾（預設是當前目錄） |
| `--resolve` | 一併下載相依套件 |
| `--alldeps` | 連「下載機已安裝」的相依也一起下載；不加時會略過，換到別台機器可能缺件 |
| `--arch=x86_64 --arch=noarch` | 只要這兩種架構。**`--arch` 要重複寫，不能用逗號串成 `x86_64,noarch`**（會回 `Unsupported architecture`） |

::: warning 下載機比安裝光碟新時，Linux-01 會出現相依衝突
實測：套件庫是在比安裝光碟新的 Fedora 43 上下載的，裡面的 `httpd-core`／`mod_ssl` 為 2.4.69，需要 `pcre2` 10.47；但 Linux-01 是用安裝光碟裝的，已安裝的 `pcre2-utf16` 是 10.46，離線安裝時就會 `conflicting requests`。處理方式見第 6 節的 `--allowerasing`。若想避免，可讓 `RPM-Prep` 的版本與考場安裝光碟一致（**先不要 `dnf upgrade`**），但這個做法**未實測**。
:::

清單即 Linux 章會安裝的套件：HTTPS 站台、時間伺服器（`chrony`）、`semanage`、遠端桌面，以及共用資料夾工具。要加裝其他套件，把名稱補在同一行後面。

### 3.3 建立本地套件庫

只是把 RPM 檔丟在一起，`dnf` 不知道裡面有哪些套件、也不保證解得出相依；必須產生中介資料：

```bash
sudo createrepo_c --database /mnt/rpms
```

完成後資料夾應該長這樣：

```text
/mnt/rpms/
├── httpd-2.4.69-1.fc43.x86_64.rpm
├── mod_ssl-2.4.69-1.fc43.x86_64.rpm
├── chrony-4.8-3.fc43.x86_64.rpm
├── ...
└── repodata/            ← createrepo_c 產生，複製時不可漏掉
```

確認：

套件數量：

```bash
ls /mnt/rpms/*.rpm | wc -l
```

`repodata` 內容，應有 `repomd.xml` 與 primary／filelists 等檔案：

```bash
ls /mnt/rpms/repodata
```

占用空間：

```bash
du -sh /mnt/rpms
```

::: tip 需要多大空間
上面的清單約 517 個 RPM、666 MB（在 Fedora 43 容器中下載所得）。USB 隨身碟請留 1 GB 以上。
:::

::: tip 直接寫入共用資料夾失敗時
先下載到虛擬機內，再把**內容**複製到共用資料夾：

```bash
sudo dnf download --destdir ~/rpm-repo --resolve --alldeps --arch=x86_64 --arch=noarch httpd mod_ssl mod_http2 fedora-logos-httpd apr-util mailcap httpd-tools chrony policycoreutils-python-utils gnome-remote-desktop xrdp xorgxrdp xrdp-selinux virtualbox-guest-additions
```

```bash
sudo createrepo_c --database ~/rpm-repo
```

```bash
sudo cp -r ~/rpm-repo/. /mnt/rpms/
```
:::

::: warning `repodata` 檔名不能被截短
`repodata` 裡的檔案名稱很長（`<64 位 SHA>-primary.xml.zst`），`repomd.xml` 用完整檔名指向它們。實測我們用光碟映像（ISO）搬運套件庫時，長檔名被截成 64 字元（只剩 SHA 加副檔名片段），`dnf` 讀取時就失敗（見第 8 節 `Curl error (37)`）。用 USB 隨身碟（FAT32／exFAT／NTFS）一般會保留長檔名，**這點未用 USB 實測**；複製完請務必用 `ls /mnt/rpms/repodata` 對照 `repomd.xml` 裡的 `href`。
:::

### 3.4 X11 桌面／xrdp（方式 B 才需要）

離線套件庫沒有群組資料，`@xfce-desktop` 無法使用，請直接列出套件名稱：

```bash
sudo dnf download --destdir /mnt/rpms --resolve --alldeps --arch=x86_64 --arch=noarch xfce4-session xfwm4 xfdesktop Thunar xfce4-panel xfce4-settings xfce4-terminal xrdp xorgxrdp xrdp-selinux
```

加了套件之後，要重新產生中介資料：

```bash
sudo createrepo_c --database /mnt/rpms
```

## 4. 把資料夾複製到考場伺服器

::: warning 本節未實測
檔案搬移是一般 Windows 操作，本章未實機驗證。
:::

1. 將 USB 隨身碟接到筆電，把整個 `rpm-repo` 資料夾複製進去（**要包含 `repodata`**）。
2. 到考場後，把 `rpm-repo` 從 USB 複製到 Server-01 本機硬碟，例如 `C:\rpm-repo`。
3. 複製完成再用檔案總管確認 `repodata` 資料夾與其中的 `repomd.xml` 都在。

::: tip 為什麼不直接把 USB 直通給虛擬機
VirtualBox 要把 USB 裝置直通給客體需要 Extension Pack，而試題未要求、考場也不一定提供。本章改用「USB 複製到硬碟 → 硬碟資料夾掛成共用資料夾」，只用到 VirtualBox 內建功能。
:::

## 5. 在 Server-01 把資料夾掛給 Linux-01

::: warning 本節未實測
共用資料夾的圖形介面操作本章未實機驗證。
:::

1. 先在 Server-01 將 Linux-01 **關機**。
2. **VirtualBox 管理員 → Linux-01 → 設定 → 共用資料夾 → 新增**：

   | 欄位 | 值 |
   | --- | --- |
   | 資料夾路徑 | `C:\rpm-repo` |
   | 資料夾名稱 | `rpms` |
   | 自動掛載 | 不勾選 |
   | 設為永久 | 勾選 |
   | 唯讀 | 可勾選（伺服器上只需讀取） |

3. 開機進入 Linux-01，在**Fedora 終端機**掛載並確認看得到檔案：

```bash
sudo mkdir -p /mnt/rpms
```

```bash
sudo mount -t vboxsf rpms /mnt/rpms
```

```bash
ls /mnt/rpms | head
```

實測：`mount` 無輸出、結束碼 0；`ls` 看到 `*.rpm` 與 `repodata`；`mount | grep vboxsf` 顯示類型 `vboxsf`；唯讀共用資料夾寫入會得到 `Read-only file system`。（圖形介面新增共用資料夾的操作本章仍未走過。）

![Linux-01 終端機：virtualbox-guest-additions 已安裝、掛載結束碼 0，列出前幾個 RPM 檔](/img/rpm-01-mount.png)

![Linux-01 終端機：517 個 RPM、repodata 清單、664M，寫入得到 Read-only file system](/img/rpm-02-share-content.png)

::: warning 上圖的 `repodata` 檔名是**被截短的錯誤狀態**
截圖當時套件庫經由 ISO 搬運，檔名只剩雜湊值與副檔名；正常應像 `<雜湊值>-primary.xml.zst`。這會讓第 6 節出現 `Curl error (37)`，處理方式見第 8 節。
:::

## 6. 離線安裝

在 Linux-01 的終端機，讓 `dnf` 只使用這個資料夾。下圖是我們安裝前的狀態：`mod_ssl`、`xrdp` 尚未安裝，網路不通。

![安裝前：mod_ssl 與 xrdp 未安裝，ping 回應 Network is unreachable](/img/rpm-03-before-offline.png)

這同樣是**一個**指令，整行複製：

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms --setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64 httpd mod_ssl mod_http2 fedora-logos-httpd apr-util mailcap httpd-tools chrony policycoreutils-python-utils gnome-remote-desktop xrdp xorgxrdp xrdp-selinux
```

若出現 `Problem: conflicting requests`（套件庫比已安裝的系統新），才在指令中加 `--allowerasing` 重跑；它會讓 dnf 自行移除或替換已安裝套件，建議拿掉 `-y`、看過清單再按 `y`。我們這次的環境就遇到了，詳見下面的說明。

::: details 實測：不加 `--allowerasing`／`gpgkey` 會發生什麼（Fedora 43 實機，網路關閉）
1. 套件庫檔名完整後，直接照舊指令安裝會 `Problem: conflicting requests`：`mod_ssl`／`httpd-core` 2.4.69 需要 `pcre2` 10.47，已安裝的 `pcre2-utf16` 10.46 又要求 `pcre2-syntax = 10.46`。這是我們這次「套件庫比安裝光碟新」造成的，不一定每個人都會遇到。加 `--allowerasing` 後，dnf 移除 `pcre2-utf16` 並升級 pcre2，下載 33 個套件完成；同一次交易畫面共 72 筆 `Removing`（含 httpd、dbus、selinux-policy-targeted、qt 等舊版被替換）。

   ![dnf 回報 conflicting requests：pcre2-syntax 10.46 與 10.47 衝突](/img/rpm-04-conflict.png)

2. 下載完成後 `Transaction failed: Signature verification failed. OpenPGP check for package mod_ssl … from repo offline has failed: The repository does not have any OpenPGP keys configured.`。加上 `--setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64` 後出現 `Complete!`。**不要用 `--nogpgcheck` 跳過驗證**。

   ![33 個套件讀取完畢後 Signature verification failed：offline 套件庫沒有 OpenPGP 金鑰](/img/rpm-05-gpg-fail.png)

   ![加上 offline.gpgkey 後交易結束並顯示 Complete!](/img/rpm-06-complete.png)

3. 結束時有 libselinux 的 `Regex version mismatch` 警告（pcre2 在同一次交易中升級），不影響安裝結果。

另外，我們這片 Live ISO（`Fedora-Workstation-Live-43-1.6`；其他來源的光碟未確認）裝好後本來就有 `httpd`、`httpd-tools`、`mod_http2`、`apr-util`、`mailcap`、`fedora-logos-httpd`、`chrony`、`gnome-remote-desktop`、`policycoreutils-python-utils`；實際新裝的只有 `mod_ssl`、`xrdp`、`xorgxrdp`、`xrdp-selinux`，加上因相依而升級的套件。
:::

::: warning 要用 `--repofrompath`，不要用 `*.rpm`
- 若改用 `/etc/yum.repos.d/` 內啟用中的本地套件庫，`--disablerepo='*'` 會連它一起停用，出現 `No match for argument: httpd`。
- `dnf install /mnt/rpms/*.rpm` 會把互相衝突的套件一起安裝而失敗。
:::

安裝後驗證：

套件版本：

```bash
rpm -q httpd mod_ssl chrony xrdp virtualbox-guest-additions
```

Apache 版本：

```bash
/usr/sbin/httpd -v
```

chrony 版本：

```bash
chronyd --version
```

確認 `semanage` 與 `htpasswd` 找得到：

```bash
command -v semanage htpasswd
```

![安裝後驗證：各套件版本、Apache 2.4.69、chrony 4.8、semanage 與 htpasswd 路徑](/img/rpm-07-verify.png)

實測 `rpm -q` 的輸出是 `httpd-2.4.69-1.fc43`、`mod_ssl-2.4.69-1.fc43`、`chrony-4.8-1.fc43`、`xrdp-0.10.6.1-3.fc43`、`virtualbox-guest-additions-7.1.8-2.fc43`（版本以你下載到的為準）；`semanage` 與 `htpasswd` 都找得到；`pcre2-utf16` 已被移除。

後續設定（憑證、`htpasswd`、虛擬主機、`chrony.conf`）請接回 [Linux-01 章](/guide/linux)。

::: tip 安裝後第一次 `httpd -t` 報錯是正常的
實測（`mod_ssl` 剛裝好、httpd 還沒啟動過時），`httpd -t` 輸出 `AH00526: Syntax error on line 101 of /etc/httpd/conf.d/ssl.conf: SSLCertificateFile: file '/etc/pki/tls/certs/localhost.crt' does not exist or is empty`。這是 `mod_ssl` 預設 `ssl.conf` 去找 `localhost.crt`，而這個檔案由 `httpd-init.service` 在 **httpd 第一次啟動時**才產生，不是套件損壞。

**憑證步驟做完並不會讓它消失**；要先 `sudo systemctl enable --now httpd` 啟動過一次，之後 `httpd -t` 才會印 `Syntax OK`（外加一行可忽略的 `AH00558` 主機名稱警告）。詳見 [Linux-01 章](/guide/linux) 的「檢查設定、啟動、驗證」。
:::

## 7. 哪些測過、哪些沒測

- **在 Fedora 43 容器中測過**：下載、建立套件庫、斷網離線安裝（含 3.4 的 X11 套件）。
- **在 Fedora 43 Workstation 實機（VirtualBox 客體，Server-01 上）測過**：`virtualbox-guest-additions` 已安裝、`vboxsf` 掛載、唯讀行為、重開機後掛載消失、關網路後用本地套件庫離線安裝第 6 節的指令（需要 `offline.gpgkey`；我們的環境另需 `--allowerasing`，實測 33 個套件），以及安裝後 httpd／chrony／gnome-remote-desktop 實際運作（見 [Linux-01 章](/guide/linux)）。
- **排版變更**：本章把多行指令改成逐條、把 `\` 續行改成單行，指令內容完全沒變；改版後沒有在實機重跑。
- **未實測**：第 1 節（建立 `RPM-Prep` 並在它上面 `dnf download`／`createrepo_c` 的整個流程在實機上沒跑過）、第 2.1–2.2 節的圖形介面、USB 搬移（第 4 節）、從 Notebook-01／WK-01 連入的部分、xrdp 方式 B（xrdp 套件裝好，服務沒有啟動測過）。

## 8. 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| `No match for argument: httpd` | `--disablerepo='*'` 把本地 `file://` 套件庫也停用了 | 改用 `--repofrompath=offline,/mnt/rpms`，或 `.repo` 設 `enabled=0` 再用 `--enablerepo` |
| `Unsupported architecture "x86_64,noarch"` | `--arch` 不接受逗號串接 | 改寫成 `--arch=x86_64 --arch=noarch` |
| 下載因 `No package ... available` 中止 | Fedora 43 沒有這個套件名稱 | 加 `--skip-unavailable` 或修正名稱 |
| `No match for argument: xfce-desktop` | `createrepo_c` 預設不產生 comps 群組中介資料 | 改用套件名稱逐一安裝（見 §3.4） |
| 安裝時 `nothing provides ...` | 下載時沒帶 `--resolve`，或漏了 `--alldeps` | 重新下載並補這兩個參數 |
| `mount: unknown filesystem type 'vboxsf'` | 客體沒載入模組 | `sudo modprobe vboxsf` 後再掛載 |
| 看不到共用資料夾內容 | 重開機後尚未掛載 | 重新執行 `sudo mount -t vboxsf rpms /mnt/rpms` |
| 下載的套件在 Linux-01 上相依衝突 | 準備機與考場機器版本或架構不同 | 準備機改用同版本 Fedora 43 x86_64 重新下載 |
| `Curl error (37): Could not read a file:// file for file:///mnt/rpms/repodata/…`，接著 `No match for argument` | `repodata` 檔名被截短（實測是用 ISO 搬運，長檔名被截成 64 字元），與 `repomd.xml` 的 `href` 對不上 | 把 `repodata` 裡的檔案改回 `repomd.xml` 裡寫的完整名稱，或重新複製（用會保留長檔名的方式），再執行安裝 |
| `Problem: conflicting requests … pcre2-syntax` | 套件庫比 Linux-01 已安裝的版本新（`pcre2` 10.47 vs 10.46） | 指令加 `--allowerasing` |
| `Signature verification failed … does not have any OpenPGP keys configured` | `--repofrompath` 建立的臨時套件庫沒有金鑰設定 | 加 `--setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64` |
| 寫入 `/mnt/rpms` 出現 `Read-only file system` | 共用資料夾設成唯讀 | 預期行為；要寫入就用可寫入的共用資料夾（準備機那一側不要勾唯讀） |
