# 企業根 CA 與憑證（第 6 項，10 分）

::: info 本章對應
第 6 項：建立 CA 並提供網頁憑證，網頁伺服器透過 HTTPS 正常連線；所有加入 `ksvs.edu` 的電腦都自動信任該根憑證。
:::

## 前提

- 伺服器已完成網域控制站升級（見 [AD DS](/guide/ad-ds)；切勿在升級 DC 前安裝 AD CS，否則須先移除才能升級）。
- 以 `KSVS\Administrator` 登入。

## 1. 安裝憑證服務

![安裝 AD CS 角色回報 Success](/img/ca-01-role-installed.png)

### 圖形介面

1. **伺服器管理員** → **新增角色及功能**。
2. 勾選 **Active Directory 憑證服務**，跳出提示時按 **新增功能**。
3. 到「角色服務」頁勾選兩項：
   - **憑證授權單位**（CA 本體）
   - **憑證授權單位網頁註冊**（`/certsrv`，供 IIS 與 Fedora 申請憑證）
4. 一路下一步至 **安裝**。

### PowerShell

```powershell
Install-WindowsFeature -Name ADCS-Cert-Authority,ADCS-Web-Enrollment -IncludeManagementTools
```

::: warning 這裡只安裝角色；`/certsrv` 要等 CA 設定好之後再設定
`Install-AdcsWebEnrollment` 必須在 **CA 已經設定完成之後**（下一節）才能執行。完成 CA 之前就執行，會回報 `0x8007139F`（`ERROR_INVALID_STATE`），而且之後再執行會一直回報「已安裝憑證授權單位網頁註冊角色」，`/certsrv` 卻是 HTTP 404。做法與補救見下一節的「設定網頁註冊」。
:::

設定好之後，`/certsrv` 會在 Default Web Site 下（`http://Server-01/certsrv`），而非獨立站台。因 Default Web Site 僅開啟 http:80、`www` 站台則以 SNI 綁定 443，連線時須使用 `http`（`https://192.168.1.254/certsrv` 無法連線）。

## 2. 設定企業根 CA

安裝完成後，點伺服器管理員上方旗幟的 **設定此伺服器上的 Active Directory 憑證服務**，依下表完成精靈（完成後 CA 會自動啟動）：

| 精靈步驟 | 選擇 |
| --- | --- |
| 角色服務 | 勾選 **憑證授權單位** |
| 設定類型 | **企業**（已在網域中） |
| CA 類型 | **根 CA** |
| 私密金鑰 | **建立新的私密金鑰** |
| 密碼編譯 | RSA #Microsoft Software Key Storage Provider、金鑰長度 2048、SHA256 |
| CA 名稱 | `KSVS-Root-CA`（或 `ksvs-SERVER-01-CA`） |
| 有效期 | 預設 5 年 |
| 資料庫位置 | 維持預設 |

![設定精靈認證頁：確認以 KSVS\\Administrator 執行](/img/ca-02-wizard-start.png)

![角色服務：勾選紅框的「憑證授權單位」](/img/ca-03-role-services.png)

![安裝類型：選紅框的「企業 CA」](/img/ca-04-setup-type.png)

![CA 類型：選紅框的「根 CA」](/img/ca-05-ca-type.png)

![私密金鑰：選紅框的「建立新的私密金鑰」](/img/ca-06-private-key.png)

![密碼編譯：RSA#Microsoft Software Key Storage Provider、2048、SHA256](/img/ca-07-crypto.png)

![CA 名稱：紅框填入 KSVS-Root-CA](/img/ca-08-ca-name.png)

![有效期間：維持預設 5 年](/img/ca-09-validity.png)

![資料庫位置：維持預設 CertLog 路徑](/img/ca-10-db.png)

![確認頁：企業根 CA、SHA256、2048、DN 為 CN=KSVS-Root-CA, DC=ksvs, DC=edu](/img/ca-11-confirm.png)

![設定成功：綠勾代表 CA 已建立並啟動](/img/ca-12-result.png)

![certutil -ping 驗證：顯示 CertSvc 執行中與成功訊息](/img/ca-13-certutil-ping.png)

### PowerShell

```powershell
Install-AdcsCertificationAuthority -CAType EnterpriseRootCA -CryptoProviderName "RSA#Microsoft Software Key Storage Provider" -KeyLength 2048 -HashAlgorithmName SHA256 -CACommonName "KSVS-Root-CA" -ValidityPeriod Years -ValidityPeriodUnits 5 -Force
```

驗證（`certutil -ping` 應回應 `ICertRequest2::Ping` 成功）：

```powershell
Get-Service CertSvc
```

```powershell
Get-CACrlDistributionPoint
```

```powershell
certutil -ping
```

### 設定網頁註冊（`/certsrv`）

CA 設定完成後再執行：

```powershell
Install-AdcsWebEnrollment -Force
```

驗證：未登入時 `/certsrv` 應回應 **401**（需要 Windows 驗證，代表頁面存在）；回應 404 代表沒建立起來。

```powershell
curl.exe -s -I http://localhost/certsrv/ | select -first 1
```

::: danger 如果之前在 CA 設定好之前就執行過，要先解除再重來
這樣做過之後，直接再執行 `Install-AdcsWebEnrollment` 不會有效（回報已安裝），`/certsrv` 維持 404。實測的補救方式：

```powershell
Uninstall-AdcsWebEnrollment -Force
```

```powershell
Install-AdcsWebEnrollment -Force
```

兩個指令都回傳 `ErrorId 0` 後，`/certsrv` 由 404 變成 401。

這個補救在 Server-01 上實測成功；「CA 設定完成後第一次就執行」的順序也已於 2026-12-12 從頭實測：`Install-AdcsWebEnrollment -Force` 回傳 `ErrorId 0`，`/certsrv` 直接回應 401，與補救兩條路都能用，照本章順序（先 CA 後網頁註冊）執行即可。
:::

## 3. 讓網域電腦自動信任根憑證

企業根 CA 會透過 GPO（Default Domain Policy）自動派送根憑證到所有網域成員。確認方式：

1. **群組原則管理** → 展開網域 → **Default Domain Policy** → 右鍵 **編輯**。
2. **電腦設定** → **原則** → **Windows 設定** → **安全性設定** → **公開金鑰原則** → **信任的根憑證授權單位**，應看得到 `KSVS-Root-CA`。

若未自動出現，手動匯出並派送：

匯出根憑證：

```powershell
$ca = Get-ChildItem Cert:\LocalMachine\Root | Where-Object { $_.Subject -like "*KSVS-Root-CA*" } | Select-Object -First 1
```

::: warning 根憑證存放區可能有兩張相同憑證，務必取第一張
實測（2026-12-12）`LocalMachine\Root` 裡同一張根 CA 憑證出現兩筆（thumbprint 相同），不加 `Select-Object -First 1` 時 `$ca` 是陣列，`Export-Certificate` 會報「無法將 'System.Object[]' 轉換為 'Cert'」。
:::

```powershell
Export-Certificate -Cert $ca -FilePath C:\KSVS-Root-CA.cer
```

下面這條要在**用戶端**（例如 WK-01）以系統管理員身分執行，不是在 Server-01：先把 `C:\KSVS-Root-CA.cer` 複製到用戶端的 `C:\`，再匯入（這條本指南沒有實測，因為企業根 CA 已自動派送到 WK-01）：

```powershell
Import-Certificate -FilePath C:\KSVS-Root-CA.cer -CertStoreLocation Cert:\LocalMachine\Root
```

在 WK-01 開啟 `certlm.msc` → **信任的根憑證授權單位** → **憑證**，看到 `KSVS-Root-CA` 即代表生效；若無則執行 `gpupdate /force` 後重開機。

## 4. 申請網頁伺服器憑證

### 建議做法：直接使用 `certreq`

建議直接採用下方已實測的 [用 certreq 申請含 SAN 的憑證](#用-certreq-申請含-san-的憑證-已實測) 流程，不要使用 IIS 的「建立網域憑證」精靈。該精靈產生的請求預設不含主體別名（SAN），現代瀏覽器（Chrome／Edge）只檢查 SAN，缺少 SAN 會回報 `ERR_CERT_COMMON_NAME_INVALID`。

### 若改用 IIS 圖形精靈

IIS「伺服器憑證」內有兩套獨立流程，不可混用：

| 動作 | 按鈕 |
| --- | --- |
| 產生請求檔交給 CA 簽發 | **建立憑證要求…**（非「建立網域憑證」） |
| 匯入 CA 簽回的憑證 | **完成憑證要求…** |

「建立網域憑證」是自動送件並完成的合併流程，無法接續「完成憑證要求」。

::: warning 自簽憑證僅供測試
`New-SelfSignedCertificate` 的簽發者不是 `KSVS-Root-CA`，正式評分用憑證請一律向企業根 CA 申請。
:::

## 5. 憑證要包含哪些名稱

憑證的**主體別名（SAN）**須包含：

- `www.ksvs.edu`
- `ksvs.edu`（建議一併加入）

只填通用名稱（CN）不會自動產生 SAN，請在下方 [certreq 流程](#用-certreq-申請含-san-的憑證-已實測) 中以 `2.5.29.17` 明確指定。

## 用 certreq 申請含 SAN 的憑證（已實測）

以下流程已在 `Server-01`／`ksvs.edu` 實測通過。

### 1. 建立請求檔

```ini
[NewRequest]
Subject = "CN=www.ksvs.edu"
KeySpec = 1
KeyLength = 2048
Exportable = TRUE
MachineKeySet = TRUE
ProviderName = "Microsoft RSA SChannel Cryptographic Provider"
ProviderType = 12
RequestType = PKCS10
KeyUsage = 0xa0

[EnhancedKeyUsageExtension]
OID = 1.3.6.1.5.5.7.3.1

[Extensions]
2.5.29.17 = "{text}"
_continue_ = "dns=www.ksvs.edu&dns=ksvs.edu"
```

| 欄位 | 作用 |
| --- | --- |
| `MachineKeySet = TRUE` | 私鑰存到電腦帳戶，IIS 才讀得到 |
| `OID 1.3.6.1.5.5.7.3.1` | 伺服器驗證（TLS server auth）EKU |
| `2.5.29.17` + `_continue_` | 主體別名（SAN），缺少會報 `NET::ERR_CERT_COMMON_NAME_INVALID` |

### 2. 產生、送出與接受憑證

```powershell
certreq -new  C:\req.inf C:\req.req
```

```powershell
certreq -submit -config "Server-01\KSVS-Root-CA" -attrib "CertificateTemplate:WebServer" C:\req.req C:\req.cer
```

```powershell
certreq -accept C:\req.cer
```

`-config` 格式為 `<CA 主機>\<CA 名稱>`；不確定時執行 `certutil -ping`，輸出中的 `伺服器 "KSVS-Root-CA" 介面執行中` 即為名稱。

### 3. 繫結至 IIS

本章只負責簽發憑證。`www` 站台的建立、HTTPS 繫結與憑證綁定請統一在 [IIS 與 HTTPS 網站](/guide/iis#_3-建立-https-站台) 進行（`New-Website` 沒有 `-CertificateThumbprint` 參數，繫結與綁定須分開做）。

### 4. 驗證信任鏈

![簽發結果：Subject 為 CN=www.ksvs.edu、SAN 含兩個名稱、Issuer 為 KSVS-Root-CA](/img/ca-14-certreq-san.png)

以預設憑證驗證模式測試（請勿加 `-SkipCertificateCheck`）：

```powershell
$c = Get-ChildItem Cert:\LocalMachine\My | Where-Object { $_.Subject -match 'www' } | Select-Object -First 1
```

```powershell
$c.Subject
```

```powershell
($c.Extensions | Where-Object { $_.Oid.Value -eq '2.5.29.17' }).Format($false)
```

```powershell
$c.Issuer
```

```powershell
(Invoke-WebRequest https://www.ksvs.edu -UseBasicParsing).StatusCode
```

```powershell
[bool](Get-ChildItem Cert:\LocalMachine\Root | Where-Object { $_.Subject -match 'KSVS' })
```

![實測輸出：憑證 SAN、簽發者、HTTPS 200 與根 CA 受信任狀態](/img/proof-ca-san.png)

| 檢查 | 預期值 | 意義 |
| --- | --- | --- |
| Subject | `CN=www.ksvs.edu` | 主體正確 |
| SAN | `DNS Name=www.ksvs.edu, DNS Name=ksvs.edu` | 符合瀏覽器驗證需求 |
| Issuer | `CN=KSVS-Root-CA, DC=ksvs, DC=edu` | 由企業根 CA 簽發，非自簽 |
| HTTPS status | `200` | 憑證驗證通過 |
| RootTrusted | `True` | 根 CA 已在受信任存放區（若某用戶端為 `False`，執行 `gpupdate /force` 後重開機） |

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| 設定精靈找不到「企業」選項 | 伺服器尚未加入網域或升級為 DC | 先完成 AD DS 升級 |
| `Install-ADDSForest` 失敗：已安裝憑證伺服器 | 先裝了 AD CS | 移除 AD CS 角色後重新升級 |
| 瀏覽 HTTPS 出現憑證警告 | 用戶端不信任根 CA | 透過 GPO 派送或手動匯入根憑證 |
| 完成憑證要求失敗 | CA 服務未啟動 | 執行 `Start-Service CertSvc` |
| 憑證名稱不符 | SAN 未包含 `www.ksvs.edu` | 重新申請，確認 SAN 設定正確 |

## 對應評分

> **第 6 項｜建立 CA 並提供網頁憑證，網頁伺服器透過 https 正常連線｜10 分**
> 需提供 https 網站（www、linux），並檢查網頁憑證資訊正確；Linux 站台基本驗證功能，僅 root 帳戶可登入瀏覽。
