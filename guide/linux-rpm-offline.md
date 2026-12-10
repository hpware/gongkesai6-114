# RPM 套件（二）離線：在考場安裝

::: info 本章對應
第 4、6、8、9 項：考場**沒有對外網路**，`dnf` 連不到映像站。本章用 [RPM 套件（一）線上：下載並建立套件庫](/guide/linux-rpm) 備好的本地套件庫，經 USB → Server-01 → VirtualBox 共用資料夾交給 Linux-01，**完全離線**安裝套件。

**套件庫要在考前、有網際網路時備好**，到考場才發現沒下載就來不及了。
:::

::: tip 一次只打一個指令
本章每個指令都單獨一個區塊：打完、按 Enter、看完輸出再打下一個，不要整段貼進終端機。
:::

## 1. 把資料夾複製到 Server-01

::: warning 本節未實測
檔案搬移是一般 Windows 操作，本章未實機驗證。
:::

1. 把 `rpm-repo` 從 USB 隨身碟複製到 Server-01 本機硬碟，例如 `C:\rpm-repo`。
2. 複製完再用檔案總管確認 `repodata` 資料夾與其中的 `repomd.xml` 都在。

::: warning `repodata` 檔名不能被截短
複製時長檔名若被截短，`dnf` 會讀不到套件庫（見第 5 節的 `Curl error (37)`）。用 USB 隨身碟（FAT32／exFAT／NTFS）一般會保留長檔名，**這點未用 USB 實測**；詳見 [線上章](/guide/linux-rpm) 3.3 節的警告。
:::

## 2. 在 Server-01 把資料夾掛給 Linux-01

::: warning 本節未實測
共用資料夾的圖形介面操作本章未實機驗證。
:::

::: tip 共用資料夾需要 Guest Additions
`vboxsf` 共用資料夾靠的是 Linux-01 裡的 VirtualBox Guest Additions。本指南用的 Fedora 43 Workstation Live ISO 已經內建（`virtualbox-guest-additions`），掛載可以直接用。若你的 Fedora 版本沒有內建，共用資料夾會掛不上，而離線套件庫又要靠它才進得來；這時改用 VirtualBox **裝置 → 插入 Guest Additions CD 映像**，或把套件庫做成 ISO 掛成虛擬光碟。這兩種替代做法本指南**都沒有實測**。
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
截圖當時套件庫經由 ISO 搬運，檔名只剩雜湊值與副檔名；正常應像 `<雜湊值>-primary.xml.zst`。這會讓第 3 節出現 `Curl error (37)`，處理方式見第 5 節。
:::

## 3. 離線安裝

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

## 4. 哪些測過、哪些沒測

- **在 Fedora 43 Workstation 實機（VirtualBox 客體，Server-01 上）測過**：`virtualbox-guest-additions` 已安裝、`vboxsf` 掛載、唯讀行為、重開機後掛載消失、關網路後用本地套件庫離線安裝第 3 節的指令（需要 `offline.gpgkey`；我們的環境另需 `--allowerasing`，實測 33 個套件），以及安裝後 httpd／chrony／gnome-remote-desktop 實際運作（見 [Linux-01 章](/guide/linux)）。
- **在 Fedora 43 容器中測過**：斷網離線安裝（含 X11 套件）。
- **排版變更**：把多行指令改成逐條、把 `\` 續行改成單行，指令內容完全沒變；改版後沒有在實機重跑。
- **未實測**：USB 搬移（第 1 節）、共用資料夾的圖形介面（第 2 節）、從 Notebook-01／WK-01 連入的部分、xrdp 方式 B（xrdp 套件裝好，服務沒有啟動測過）。

## 5. 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| `No match for argument: httpd` | `--disablerepo='*'` 把本地 `file://` 套件庫也停用了 | 改用 `--repofrompath=offline,/mnt/rpms`，或 `.repo` 設 `enabled=0` 再用 `--enablerepo` |
| `No match for argument: xfce-desktop` | `createrepo_c` 預設不產生 comps 群組中介資料 | 改用套件名稱逐一安裝（下載見 [線上章 3.4 節](/guide/linux-rpm#_3-4-x11-桌面-xrdp-方式-b-才需要)） |
| `mount: unknown filesystem type 'vboxsf'` | 客體沒載入模組 | `sudo modprobe vboxsf` 後再掛載 |
| 看不到共用資料夾內容 | 重開機後尚未掛載 | 重新執行 `sudo mount -t vboxsf rpms /mnt/rpms` |
| 安裝時 `nothing provides ...` | 下載時沒帶 `--resolve`，或漏了 `--alldeps` | 回 [線上章](/guide/linux-rpm) 重新下載並補這兩個參數 |
| `Curl error (37): Could not read a file:// file for file:///mnt/rpms/repodata/…`，接著 `No match for argument` | `repodata` 檔名被截短（實測是用 ISO 搬運，長檔名被截成 64 字元），與 `repomd.xml` 的 `href` 對不上 | 把 `repodata` 裡的檔案改回 `repomd.xml` 裡寫的完整名稱，或重新複製（用會保留長檔名的方式），再執行安裝 |
| `Problem: conflicting requests … pcre2-syntax` | 套件庫比 Linux-01 已安裝的版本新（`pcre2` 10.47 vs 10.46） | 指令加 `--allowerasing` |
| `Signature verification failed … does not have any OpenPGP keys configured` | `--repofrompath` 建立的臨時套件庫沒有金鑰設定 | 加 `--setopt=offline.gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-fedora-43-x86_64` |
| 寫入 `/mnt/rpms` 出現 `Read-only file system` | 共用資料夾設成唯讀 | 預期行為（考場端只需讀取） |
