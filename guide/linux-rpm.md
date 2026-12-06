# 準備離線 RPM 套件

::: info 本章對應
第 4、6、8、9 項的**前置作業**：考場沒有對外網路，`dnf` 連不到映像站就直接失敗，必須先把 RPM 與相依套件備妥。本章在自己的 Windows 筆電上完成準備，再透過 VirtualBox 共用資料夾把檔案交給 Linux-01。

**這一章要在考前、在自己的筆電上做**，不要等到考場才下載。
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
| 5 | 考場 Server-01（Windows Server） | USB → 硬碟 → 掛成 Linux-01 的共用資料夾 | 未實測 |
| 6 | Linux-01 的終端機 | 用本地套件庫離線安裝 | 指令已實測 |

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

```bash
cat /etc/fedora-release      # 應為 Fedora release 43
uname -m                     # 應為 x86_64
```

::: danger 這台不是 Linux-01
`RPM-Prep` 只是下載用的工作機：網路用 NAT、名稱隨意、不需要改名為 `Eth0`，也不用設靜態 IP。考場的 Linux-01 仍照 Linux 章建立與設定。
:::

## 2. 建立 VirtualBox 共用資料夾

::: warning 本節未實測
共用資料夾的圖形介面與實際掛載結果本章未實機驗證。以下步驟已依 Fedora 43 套件庫核對過 `vboxsf` 的來源與群組，但**掛載是否成功請以自己機器為準**。

本節的共用資料夾掛載尚未驗證：測試時 Fedora 客體沒有開機到桌面（見 [Linux-01 章](/guide/linux) 的媒體檢查說明），`mount -t vboxsf` 沒有機會執行。「Fedora Workstation 預設已含 `virtualbox-guest-additions`」也只是依套件庫核對，請先跑 `rpm -q virtualbox-guest-additions`；沒裝就用上一行的 `sudo dnf install` 補裝。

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

Fedora 43 Workstation 預設套件群組是否已包含 `virtualbox-guest-additions` **未在虛擬機上確認**（僅依 Fedora 套件庫核對）。請先自己確認，不要假設它已安裝：

```bash
rpm -q virtualbox-guest-additions    # 若顯示未安裝：sudo dnf install -y virtualbox-guest-additions
sudo mkdir -p /mnt/rpms
sudo mount -t vboxsf rpms /mnt/rpms
ls /mnt/rpms
```

重開機後需要再執行一次 `mount`。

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

```bash
sudo dnf download --destdir /mnt/rpms \
  --resolve --alldeps --arch=x86_64 --arch=noarch \
  httpd mod_ssl mod_http2 fedora-logos-httpd apr-util mailcap httpd-tools \
  chrony policycoreutils-python-utils gnome-remote-desktop \
  xrdp xorgxrdp xrdp-selinux virtualbox-guest-additions
```

各參數的意義（**Fedora 43 是 dnf5，選項名稱與舊版 dnf 不同，以下皆實測過**）：

| 參數 | 作用 |
| --- | --- |
| `--destdir` | 下載目的資料夾（預設是當前目錄） |
| `--resolve` | 一併下載相依套件 |
| `--alldeps` | 連「下載機已安裝」的相依也一起下載；不加時會略過，換到別台機器可能缺件 |
| `--arch=x86_64 --arch=noarch` | 只要這兩種架構。**`--arch` 要重複寫，不能用逗號串成 `x86_64,noarch`**（會回 `Unsupported architecture`） |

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

```bash
ls /mnt/rpms/*.rpm | wc -l       # 套件數量
ls /mnt/rpms/repodata            # 應有 repomd.xml 與 primary／filelists 等檔案
du -sh /mnt/rpms                 # 占用空間
```

::: tip 需要多大空間
上面的清單約 517 個 RPM、666 MB（在 Fedora 43 容器中下載所得）。USB 隨身碟請留 1 GB 以上。
:::

::: tip 直接寫入共用資料夾失敗時
先下載到虛擬機內，再把**內容**複製到共用資料夾：

```bash
sudo dnf download --destdir ~/rpm-repo --resolve --alldeps --arch=x86_64 --arch=noarch ...
sudo createrepo_c --database ~/rpm-repo
sudo cp -r ~/rpm-repo/. /mnt/rpms/
```
:::

### 3.4 X11 桌面／xrdp（方式 B 才需要）

離線套件庫沒有群組資料，`@xfce-desktop` 無法使用，請直接列出套件名稱：

```bash
sudo dnf download --destdir /mnt/rpms \
  --resolve --alldeps --arch=x86_64 --arch=noarch \
  xfce4-session xfwm4 xfdesktop Thunar xfce4-panel xfce4-settings xfce4-terminal \
  xrdp xorgxrdp xrdp-selinux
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
sudo mount -t vboxsf rpms /mnt/rpms
ls /mnt/rpms | head
```

## 6. 離線安裝

在 Linux-01 的終端機，讓 `dnf` 只使用這個資料夾：

```bash
sudo dnf install -y --disablerepo='*' --repofrompath=offline,/mnt/rpms \
  httpd mod_ssl mod_http2 fedora-logos-httpd apr-util mailcap httpd-tools \
  chrony policycoreutils-python-utils gnome-remote-desktop \
  xrdp xorgxrdp xrdp-selinux
```

::: warning 要用 `--repofrompath`，不要用 `*.rpm`
- 若改用 `/etc/yum.repos.d/` 內啟用中的本地套件庫，`--disablerepo='*'` 會連它一起停用，出現 `No match for argument: httpd`。
- `dnf install /mnt/rpms/*.rpm` 會把互相衝突的套件一起安裝而失敗。
:::

安裝後驗證：

```bash
rpm -q httpd mod_ssl chrony xrdp virtualbox-guest-additions
/usr/sbin/httpd -v
chronyd --version
command -v semanage htpasswd
```

後續設定（憑證、`htpasswd`、虛擬主機、`chrony.conf`）請接回 [Linux-01 章](/guide/linux)。

::: tip 安裝後 `httpd -t` 報錯是正常的
憑證還沒放好時，`httpd -t` 會出現 `SSLCertificateFile: file '/etc/pki/tls/certs/localhost.crt' does not exist or is empty`。這是 `mod_ssl` 預設 `ssl.conf` 去找 `localhost.crt` 造成的，不是套件損壞；等 Linux 章的憑證步驟完成後再測即可。
:::

## 7. 哪些測過、哪些沒測

- **在 Fedora 43 容器中測過**：下載、建立套件庫、斷網離線安裝（含 3.4 的 X11 套件）。
- **未實測**：VirtualBox 操作、共用資料夾掛載、USB 搬移，以及安裝後服務實際運作與遠端桌面連線。容器不是 Fedora Workstation，不能代替實機。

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
