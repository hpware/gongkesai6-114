# 材料、環境與變數對照

這一頁彙整所有名稱、位址與帳號。開始前先替換成自己的崗位號碼，後續章節直接對照這張表即可。

## 先把 01 換成你的號碼

本站以崗位號碼 01 為例，若號碼不是 01，依下表替換：

| 本站範例（01） | 你的號碼是 07 時 |
| --- | --- |
| `Server-01` | `Server-07` |
| `192.168.1.254` | `192.168.7.254` |
| `120.118.1.1` | `120.118.7.1` |
| `120.118.1.100` | `120.118.7.100` |
| `120.118.1.200` | `120.118.7.200` |
| `192.168.1.160–200` | `192.168.7.160–200` |

::: warning 位址不能自己改
注意事項第五條規定，未依指定 IP 設定、新增或誤用 IP 者以零分計算。切勿自行改用 `192.168.0.x` 等其他網段。
:::

## 附表 A：電腦名稱與參數

| Computer Name | Management User | Password | Interface | IP Address |
| --- | --- | --- | --- | --- |
| Server-01 | Administrator | – | LAN | 192.168.1.254/24 |
| Server-01 | Administrator | – | WAN | 120.118.1.1/24 |
| Linux-01 | root | – | Eth0 | 120.118.1.100/24 |
| WK-01 | Administrator | – | LAN | via DHCP |
| Notebook-01 | Administrator | – | WAN | 120.118.1.200/24 |

- Server-01 有兩張網卡：WAN 為實體網卡（`120.118.1.0/24`，Linux-01 橋接此側）；LAN 為 VirtualBox Host-Only 網卡（`192.168.1.0/24`，WK-01 接此側）。
- WK-01 不手動設 IP，由 DHCP 保留發放 `.190`（見 [DHCP 伺服器](/guide/dhcp)）。
- Notebook-01 走 WAN 網段，固定使用 `.200`。

## 附表 B：使用者帳號與密碼

| Device | User | Group | Password | Login Shell |
| --- | --- | --- | --- | --- |
| Linux-01 | Lab01–70 | LabGroup | `Lab2025@` | `/bin/bash` |
| Notebook-01 | NBUser | Users | `Skills2025@` | – |
| Server-01 | Teacher01–60 | TeacherGroup | `Teacher2025@` | – |
| Server-01 | Student01–100 | StudentGroup | `Student2025@` | – |

::: danger 最容易漏掉的細節
- 帳號一律補零為兩位數：`Teacher01`、`Student01`、`Lab01`，不是 `Teacher1`。
- Linux 的 70 個帳號登入 shell 必須是 `/bin/bash`；`useradd` 預設可能是 `/bin/sh` 或 `/sbin/nologin`，錯了會直接扣分。
- 群組名稱大小寫須完全一致：`TeacherGroup`、`StudentGroup`、`LabGroup`。
:::

## 附表 C：網頁相關設定

| Site Name | Physical Path | Protocol | Operation System |
| --- | --- | --- | --- |
| Default Web Site | `C:\inetpub\wwwroot` | – | Windows Server |
| www | `C:\web\www` | HTTPS | Windows Server |
| linux | `/var/www/linux` | HTTPS | Fedora |

`www` 必須另開新站台，不要改動 Default Web Site（保留於 `C:\inetpub\wwwroot`），評分時兩個站台都要存在。

## 競賽機與本指南實作環境的差異

| 項目 | 競賽機（試題） | 本指南的實作環境 | 影響 |
| --- | --- | --- | --- |
| 網卡來源 | 2 張實體網卡（LAN + WAN） | WAN＝實體網卡、LAN＝VirtualBox Host-Only 網卡 | 名稱、IP 與操作方式相同，僅 LAN 為虛擬網卡 |
| 開機模式 | 可能 UEFI（GPT） | BIOS（MBR） | 分割畫面會多出 EFI／MSR |
| 磁碟 | 本機 SSD／HDD | 網路儲存（NAS） | 安裝與格式化明顯較慢 |
| 顯示 | 實體螢幕 | VNC 1024×768 | 解析度較低 |
| 鍵盤 | 實體鍵盤 | VNC 模擬 | 注音 IME 會影響輸入 |

截圖裡的位址是示範值（本環境用 `192.168.1.x` 與 `120.118.1.x`），試題要用 `192.168.XX.x` 與 `120.118.XX.x`（`XX` 為崗位號碼）。LAN 網卡在「網路連線」中預設名為 `VirtualBox Host-Only Ethernet Adapter`，改名成 `LAN` 後即與競賽機一致。

## 硬體與軟體清單

| 項目 | 規格／版本 |
| --- | --- |
| 伺服器作業系統 | Windows Server 2022（桌面體驗） |
| 系統磁碟 | C: 150 GB |
| 資料磁碟 | D: 其餘容量，標籤 `VMachine` |
| 虛擬化 | VirtualBox，VM 全部放在 `D:\`（VMachine）內 |
| Linux 虛擬機 | Fedora，磁碟 50 GB |
| Windows 虛擬機 | Windows 11，磁碟 100 GB（C: 70 GB、D: 30 GB） |
| 筆電作業系統 | Windows 10 專業版（含）以上 |
| 文書軟體 | OpenOffice，只裝 Write 與 Impress |
| 網域 | `ksvs.edu` |
| 網站 | `https://www.ksvs.edu`、`linux.ksvs.edu` |
| NTP（Linux-01 提供） | `time.ksvs.edu` |

## 三個網域名的關係

```text
ksvs.edu                  ← AD 網域（也是 DNS 區域名稱）
├── www.ksvs.edu          ← IIS 站台（HTTPS，C:\web\www）
├── linux.ksvs.edu        ← Fedora 上的 HTTPS 站台
└── time.ksvs.edu         ← NTP 服務指向（Linux-01，120.118.1.100）
```

`www`、`linux`、`time` 皆為 `ksvs.edu` DNS 區域內的 A 記錄，在 DNS 管理員中新增即可。

## 命名慣例一次看

| 角色 | 電腦名稱 | 說明 |
| --- | --- | --- |
| 實體伺服器 | `Server-01` | 同時為網域控制站與 CA |
| Linux 虛擬機 | `Linux-01` | Fedora，裝在 VirtualBox |
| Windows 虛擬機 | `WK-01` | Windows 11，加入網域 |
| 筆記型電腦 | `Notebook-01` | 實體機，加入網域 |

`Server-01` 務必在升級網域控制站前改好名稱；升級後再改須執行 `netdom renamecomputer`，風險高且耗時。
