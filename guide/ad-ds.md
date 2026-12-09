# Active Directory 網域服務（第 5 項）

::: info 本章對應
第 5 項：建立 AD DS 服務，網域名稱為 `ksvs.edu`；以及第 4 項「所有虛擬機建置於 D:\VMachine」的前置作業（加入網域）。
:::

## 安裝順序：先 DC，後 CA

::: danger 不要先安裝 AD CS 角色
若先安裝 AD CS 再升級網域控制站，`Install-ADDSForest` 會失敗並出現以下錯誤：

```text
驗證網域控制站升級的先決條件失敗。已安裝憑證伺服器。
```

英文原文為 `Verification of prerequisites for Domain Controller promotion failed. Certificate Server is installed.`。正確順序：

```text
安裝角色（AD DS、DNS、DHCP、IIS）
        ↓
升級為網域控制站（ksvs.edu）並重開機
        ↓
才安裝並設定 AD CS（企業根 CA）
```

若已誤裝 AD CS，先移除再升級：

```powershell
Uninstall-WindowsFeature -Name ADCS-Cert-Authority -Restart:$false
```
:::

## 1. 安裝 AD DS 角色

### 圖形介面

1. **伺服器管理員** → **新增角色及功能**（或上方「管理」選單）。
2. 安裝類型維持 **角色型或功能型安裝** → 下一步。
3. 伺服器集區確認選取 `Server-01` → 下一步。
4. 伺服器角色勾選 **Active Directory 網域服務**，並一併勾選 **DHCP 伺服器**、**DNS 伺服器**、**網頁伺服器 (IIS)**。
5. 跳出提示時按 **新增功能**；「功能」頁不需額外勾選，直接按下一步。
6. 確認清單包含 AD DS、DHCP、DNS、IIS 後按 **安裝**。
7. 安裝完成後按 **關閉**（此階段不需重新開機）。

![新增角色及功能精靈：開始前頁，按紅框「下一步」](/img/ad-ds-01-wizard-start.png)

![安裝類型：維持紅框的「角色型或功能型安裝」](/img/ad-ds-02-install-type.png)

![伺服器集區：紅框確認為 Server-01](/img/ad-ds-03-server-select.png)

![伺服器角色：紅框勾選 Active Directory 網域服務（同頁一併勾選 DHCP、DNS、IIS）](/img/ad-ds-04-role-select.png)

![功能頁：不加選，按紅框「下一步」](/img/ad-ds-05-features.png)

![AD DS 說明頁：按紅框「下一步」](/img/ad-ds-06-ad-ds-info.png)

![確認安裝選項：清單含 AD DS、DHCP、DNS、網頁伺服器 (IIS)，按紅框「安裝」](/img/ad-ds-07-confirm-install.png)

![安裝完成：顯示安裝成功與四項角色，按紅框「關閉」](/img/ad-ds-08-install-done.png)

### PowerShell

與 GUI 勾選的一致：四個角色一起裝（只裝 AD DS 的話，後面 dns／dhcp／iis 章會缺角色）

```powershell
Install-WindowsFeature -Name AD-Domain-Services,DNS,DHCP,Web-Server -IncludeManagementTools
```

## 2. 升級為樹系根網域控制站

網域名稱固定為 `ksvs.edu`。

### 圖形介面

1. 點選伺服器管理員上方的 **旗幟圖示** → **將此伺服器升級為網域控制站**。
2. 選 **新增新樹系**，根網域名稱填 `ksvs.edu`。
3. 網域控制站選項：功能等級維持預設，勾選 **DNS 伺服器**、**通用類別目錄 (GC)**，DSRM 密碼填 `Skills@2025`。
4. DNS 選項出現找不到委派的警告時直接忽略，按 **下一步**。
5. NetBIOS 名稱自動帶出 `KSVS`。
6. 路徑維持預設（`C:\Windows\NTDS`、`C:\Windows\SYSVOL`）。
7. 檢閱選項並通過先決條件檢查後按 **安裝**，完成後系統會自動重新開機。

![部署設定：改選紅框的「新增樹系」](/img/ads-01-deployment.png)

![根網域名稱填 ksvs.edu，按紅框「下一步」](/img/ads-02-new-forest.png)

![網域控制站選項：紅框勾選 DNS 與 GC，下方兩欄填 DSRM 密碼 Skills@2025](/img/ads-04-dsrm.png)

![DNS 選項：找不到委派的警告可忽略，按紅框「下一步」](/img/ads-05-dns-options.png)

![路徑頁：紅框三個路徑維持預設](/img/ads-07-paths.png)

![檢閱選項：確認網域 ksvs.edu、NetBIOS KSVS 與路徑](/img/ads-08-review.png)

![先決條件檢查：紅框顯示通過所有先決條件檢查](/img/ads-09-prereq.png)

![安裝進度：加密演算法相容性警告可忽略](/img/ads-10-install.png)

![安裝完成自動重開機畫面](/img/ads-11-install-progress.png)

![重開機後的鎖定畫面](/img/ads-11-applying-settings.png)

![登入畫面：帳號已改為 KSVS\Administrator，紅框輸入密碼](/img/ads-12-logon.png)

![升級完成後的伺服器管理員：左側顯示 AD DS、DHCP、DNS、IIS，紅框角色數為 5](/img/ads-13-desktop.png)

::: tip 剛重開機時可能顯示「角色: 0」
實測升級完成、登入後的頭 1–2 分鐘，儀表板可能還顯示「角色: 0」且左側沒有
AD DS／DHCP／DNS／IIS，稍後會自己恢復成「角色總計 5」。這是 AD DS 服務
正在啟動，不是升級失敗；等一會兒或重新整理即可。
:::

### PowerShell

```powershell
Install-ADDSForest -DomainName "ksvs.edu" -DomainNetbiosName "KSVS" -InstallDns -SafeModeAdministratorPassword (ConvertTo-SecureString "Skills@2025" -AsPlainText -Force) -Force
```

DSRM（目錄服務還原模式）密碼不可空白；試題未指定，本指南使用 `Skills@2025`。重開機後以 `KSVS\Administrator` 登入，並確認網域為 `ksvs.edu`：

```powershell
Get-ADDomain | Format-List Name, DNSRoot, NetBIOSName
```

```powershell
Get-ADForest | Format-List Name, RootDomain
```

::: tip 主機名會顯示成全大寫 `SERVER-01`
`Rename-Computer -NewName "Server-01"` 寫入後，AD 與伺服器管理員一律顯示
`SERVER-01`（NetBIOS 會轉大寫），只有 `hostname` 指令可能仍印出你輸入的大小寫。
兩者是同一個名稱，不必改名。`Get-ADDomain.Name` 則是全小寫 `ksvs`，屬正常。
:::

## 3. 確認 DNS 與 SRV 記錄

AD DS 升級會自動建立 `_msdcs.ksvs.edu`、`_sites`、`_tcp` 等 SRV 記錄，驗證解析：

```powershell
Get-DnsServerResourceRecord -ZoneName "ksvs.edu" -RRType A
```

```powershell
nslookup ksvs.edu 127.0.0.1
```

## 4. 建立組織單位（建議）

建立 OU 方便集中管理帳號與套用 GPO（題目未強制要求 OU，趕時間也可直接把帳號建在 `Users` 容器）：

```powershell
New-ADOrganizationalUnit -Name "KSVS" -Path "DC=ksvs,DC=edu"
```

```powershell
New-ADOrganizationalUnit -Name "Teachers"  -Path "OU=KSVS,DC=ksvs,DC=edu"
```

```powershell
New-ADOrganizationalUnit -Name "Students"  -Path "OU=KSVS,DC=ksvs,DC=edu"
```

```powershell
New-ADOrganizationalUnit -Name "Computers" -Path "OU=KSVS,DC=ksvs,DC=edu"
```

## 5. 加入網域的電腦

| 電腦 | 加入方式 |
| --- | --- |
| WK-01（VirtualBox 內的 Windows 11） | 加入 `ksvs.edu` |
| Notebook-01 | 加入 `ksvs.edu` |

加入前請先確認用戶端 DNS 已指向 Server-01（`192.168.1.254`，WK-01 由 DHCP 選項 006 派送），否則會出現「找不到網域」。

在用戶端執行：

```powershell
Add-Computer -DomainName "ksvs.edu" -Credential (Get-Credential) -Restart
```

或由圖形介面操作：**系統** → **變更設定** → **變更** → 選「網域」，輸入 `ksvs.edu` 與 `KSVS\Administrator` 帳密。

## 6. 常見問題

| 錯誤訊息 | 原因 | 處理 |
| --- | --- | --- |
| 已安裝憑證伺服器 | 先裝了 AD CS | 移除 AD CS 角色後再升級 |
| 找不到網路路徑 | DNS 未指向本機 | 將 LAN 網卡 DNS 設為 `127.0.0.1` |
| 此電腦的名稱已存在 | 之前升級失敗留下記錄 | **不要**手動刪除 `NTDS`／`SYSVOL`，也**不要**改成其他名稱（試題要求 `Server-01`）。先以 `Get-ADDomainController -Filter *` 與 ADUC 的 Computers 容器確認是否已有同名物件或已成為 DC：若已是 DC 請走正常降級或修復流程，若是殘留物件則刪除該電腦物件後重試 |
| 升級後無法登入本機帳號 | 網域控制站沒有本機帳號 | 改用 `KSVS\Administrator` 登入 |
| 加入網域失敗：找不到網域 | 用戶端 DNS 未指向 Server-01 | 修正用戶端 DNS 設定 |

## 對應評分

> **第 5 項**：建立 AD DS 服務，Domain Name 為 `ksvs.edu`，所有加入網域的電腦都能登入。
