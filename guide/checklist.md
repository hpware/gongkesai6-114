# 評分項目逐項自檢

評審到場前逐項核對，所有項目須在重開機後依然成立。

## 第 1 項｜硬體拆裝（10 分）

- [ ] CPU、DRAM、硬碟、光碟機、電源、主機板、網卡、鍵鼠都已依圖 1 排列
- [ ] 排列整齊，沒有線材纏繞
- [ ] 組裝完成，通電可正常開機
- [ ] BIOS 抓得到硬碟與記憶體容量正確

## 第 2 項｜網路架構與佈線（10 分）

- [ ] 依圖 2 連接，Server-01 的 LAN／WAN 沒有接反
- [ ] 跳線兩端線序符合 568A 或 568B
- [ ] 測試器 1–8 腳全通
- [ ] 所有設備燈號正常

## 第 3 項｜Notebook 與 OpenOffice（10 分）

- [ ] 電腦名稱 `Notebook-01`
- [ ] 桌面四行文字：藍色、新細明體、72 號
- [ ] 內容含學校、科別、崗位號碼、選手姓名
- [ ] OpenOffice 只有 Writer 與 Impress
- [ ] 開機後 Write 在背景執行

## 第 4 項｜主機名稱與磁碟（10 分）

- [ ] 電腦名稱 `Server-01`
- [ ] C: 150 GB，標籤 `System`
- [ ] D: 標籤 `VMachine`，容量為其餘全部
- [ ] VirtualBox 已安裝
- [ ] `Linux-01` 虛擬機存在，磁碟 50 GB，位於 `D:\VMachine`
- [ ] `WK-01` 虛擬機存在，磁碟 100 GB（C 70／D 30），位於 `D:\VMachine`

```powershell
hostname
Get-Volume | Format-Table DriveLetter, FileSystemLabel, FileSystem, Size
```

## 第 5 項｜帳號、IP、腳本（10 分）

- [ ] Server-01：LAN `192.168.1.254/24`、WAN `120.118.1.1/24`
- [ ] 網路介面已命名（LAN／WAN）
- [ ] `Teacher01`–`Teacher60` 存在，屬 `TeacherGroup`
- [ ] `Student01`–`Student100` 存在，屬 `StudentGroup`
- [ ] `RemoveID.ps1` 存在且可執行
- [ ] **尚未執行**移除（等評分時再跑）
- [ ] Notebook-01 已加入網域，可用 AD 登入
- [ ] 登入自動啟動 Edge 與小算盤
- [ ] 初次登入動畫已關閉

```powershell
(Get-ADUser -Filter "SamAccountName -like 'Teacher*'").Count
(Get-ADUser -Filter "SamAccountName -like 'Student*'").Count
Get-ADGroupMember TeacherGroup | Measure-Object
Get-ADGroupMember StudentGroup | Measure-Object
```

## 第 6 項｜CA 與 HTTPS（10 分）

- [ ] `KSVS-Root-CA` 企業根 CA 已建立並執行中
- [ ] `certutil -ping` 成功
- [ ] `https://www.ksvs.edu` 可開，憑證由自家 CA 簽發
- [ ] `https://linux.ksvs.edu` 可開，需帳密，僅 WK-01 可存取
- [ ] 網域電腦已信任根憑證
- [ ] 網域瀏覽器首頁設為 `https://www.ksvs.edu`

```powershell
Get-Service CertSvc
certutil -ping
Invoke-WebRequest https://www.ksvs.edu -UseBasicParsing
```

## 第 7 項｜DHCP（10 分）

- [ ] DHCP 伺服器已授權
- [ ] 範圍 `192.168.1.160`–`192.168.1.200`
- [ ] 排除／保留 `192.168.1.190`–`192.168.1.200`
- [ ] 保留區 `192.168.1.190` → WK-01
- [ ] WK-01 實際取得 `.190`

```powershell
Get-DhcpServerv4Scope
Get-DhcpServerv4ExclusionRange -ScopeId 192.168.1.0
Get-DhcpServerv4Reservation -ScopeId 192.168.1.0
```

## 第 8 項｜NTP（10 分）

- [ ] `time.ksvs.edu` 可解析，指向 Linux-01（`120.118.1.100`）
- [ ] Linux-01 監聽 123/UDP（`sudo ss -lunp | grep 123`）
- [ ] Linux-01 時間正常（`chronyc tracking` 正常，離線時 `local stratum 10` 生效）
- [ ] Server-01 `w32tm /query /status` 來源為 `time.ksvs.edu`
- [ ] WK-01 `w32tm /query /status` 來源為 `time.ksvs.edu`
- [ ] Notebook-01 同上

## 第 9 項｜遠端桌面 5555（10 分）

- [ ] Linux-01 的 xrdp 在 5555 埠監聽
- [ ] Notebook-01 可連 `120.118.1.100:5555`
- [ ] 連線後可正常操作桌面

```bash
sudo ss -lntp | grep 5555
```

## 第 10 項｜時間分數（10 分）

- [ ] 上述 1–9 項全部正常
- [ ] 已完成所有設備重開機驗證
- [ ] 舉手請評審計分

## 最後五分鐘

```text
1. 每台機器重新開機一次，確認設定都還在
2. 確認 RemoveID.ps1 還沒跑（等評審來）
3. 所有視窗關掉，桌面乾淨
4. 口頭確認：網域 ksvs.edu、CA、www、DHCP、NTP、5555
```

::: danger 舉手前確認完畢
「選手經評分後，就不得再修改功能，否則以零分計算。」最後一次重開機驗證務必在舉手前完成。
:::
