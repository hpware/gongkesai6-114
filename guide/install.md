# 安裝 Windows Server 2022（第 4 項，10 分）

::: info 本章對應
第 4 項「實體機名稱 Server-01 及硬碟容量」的前半段：安裝 Windows Server 2022、系統磁碟 150 GB、其餘容量給 D:。
:::

## 安裝前的決定

| 項目 | 選擇 | 理由 |
| --- | --- | --- |
| 版本 | Windows Server 2022 Standard（桌面體驗） | 需要圖形介面來安裝 VirtualBox、Edge 與 IIS 管理工具 |
| 語言 | 中文（繁體） | 試題為繁體中文環境 |
| 分割 | C: 150 GB、D: 其餘空間 | 試題規定 |
| 產品金鑰 | 可先略過 | 略過仍可完成安裝；現場有金鑰再輸入 |

::: danger 不要選「Server Core」
清單第一項「Windows Server 2022 Standard」（未標註「桌面體驗」）是僅有命令列的 Server Core，選錯只能重裝。
:::

## 步驟

### 1. 光碟開機

將安裝光碟（或 ISO）設為第一開機裝置（實體 PC 進 BIOS／UEFI 常見按鍵為 `F12`、`F11` 或 `Del`）。畫面出現 `Press any key to boot from CD or DVD...` 時立刻按任意鍵。

此提示只停留 3–5 秒，錯過就會直接進入舊系統；若一直跳回舊系統，可先將開機順序改為僅光碟機，重開後連按空白鍵。

### 2. 語言與輸入設定

![語言與輸入設定：維持繁體中文與微軟注音](/img/install-01-language.png)

維持預設值（語言：中文（繁體）、時間與貨幣格式：中文（繁體，台灣）、鍵盤或輸入法：微軟注音），按 **下一步(N)**。

### 3. 立即安裝

![安裝程式首頁：畫面中央為「立即安裝」](/img/install-02-install-now.png)

按 **立即安裝**（不要點選左下角的「修復您的電腦(R)」）。

### 4. 產品金鑰

![產品金鑰頁：左下角為「我沒有產品金鑰」](/img/install-03-product-key.png)

有金鑰直接輸入後按 **下一步**；沒有就按 **我沒有產品金鑰(I)**。

### 5. 選擇作業系統版本

![版本清單：紅框為第二列「Standard（桌面體驗）」](/img/install-04-edition.png)

選 **Windows Server 2022 Standard (桌面體驗)**，按 **下一步(N)**。

### 6. 授權條款

![授權條款頁：紅框為「我接受」勾選框](/img/install-05-license.png)

勾選 **我接受 Microsoft 軟體授權條款(A)**，再按 **下一步(N)**。

### 7. 安裝類型

![安裝類型：紅框為「自訂」](/img/install-06-install-type.png)

選 **自訂(C)：僅安裝 Microsoft 伺服器作業系統（進階）**，不要選「升級」。

### 8. 磁碟分割

::: danger 刪除分割會直接清空資料且無法復原
操作前先確認「磁碟機 0」的容量（例如 512 GB）就是要重裝的硬碟，避免誤動其他磁碟。全新重裝可整顆清空；若為 UEFI 機器且只需重裝系統，保留「EFI 系統分割」與「修復分割」，只刪除「主要」分割即可。
:::

![磁碟機 0 顯示 512 GB 未配置空間，紅框為「新增」](/img/install-07-disk-empty.png)

先建立 150 GB 作為 C:，再將剩餘空間建立為 D:。

::: warning 遠端主控台建議改用 diskpart
實測在 VNC／遠端主控台環境下，GUI 的「大小」欄位可能無法全選或退格（容易輸入成 `81536006` 等錯誤數值）。若遇到輸入異常，請直接用下方 `diskpart` 流程。
:::

::: warning diskpart 分割後，安裝程式的清單可能不會更新
實測（Server 2022，2026/11 版）：用 `diskpart` 切好分割並關閉命令提示字元後，
安裝程式的磁碟清單**仍會顯示 clean 前的舊分割與舊可用空間**，按 **重新整理** 也
不一定會更新。此時直接選取要安裝的分割按 **下一步**，會跳出「您選擇的磁碟分割
包含來自先前作業系統安裝的檔案」；按 **確定** 讓安裝程式把舊系統收進
`Windows.old` 即可繼續。若要確認磁碟狀態，可再開 `Shift + F10` → `diskpart` →
`list partition` / `list volume` 核對，實際分割是正確的（這個現象的原因未查明）。
:::

**建議流程：以 diskpart 一次分割（按 `Shift + F10` 開啟命令提示字元）**

::: warning 這段只在傳統 BIOS（MBR）開機的機器上實測過
下面的指令不會建立 UEFI 開機需要的 EFI／MSR 分割。考場機器若是 UEFI 開機（GPT），請改用上面的圖形介面流程，保留安裝程式自動建立的 EFI 分割。
:::

先輸入下面第一條進入 `diskpart`；進去之後，每一條都是在 `DISKPART>` 提示字元後面輸入，一次輸入一條、按 Enter。

```cmd
diskpart
```

```cmd
list disk
```

```cmd
select disk 0
```

再確認一次容量與型號，**選錯磁碟就沒救了**：

```cmd
detail disk
```

```cmd
clean
```

```cmd
create partition primary size=153600
```

```cmd
format quick fs=ntfs label=System
```

```cmd
assign letter=C
```

```cmd
create partition primary
```

```cmd
format quick fs=ntfs label=VMachine
```

```cmd
assign letter=D
```

```cmd
exit
```

`clean` 會清空整顆磁碟，執行前務必確認 `detail disk` 輸出；若硬碟內仍有要保留的資料，請改用下方 GUI 流程。分割完成後關閉命令提示字元視窗，**再按下一步即可**（見下方說明）。（以 `diskpart` 手動分割不會產生 100 MB 的「系統保留」分割，不影響開機與評分。）

**GUI 流程（鍵盤操作正常時）**

1. 選取「磁碟機 0 未配置的空間」，按 **新增(E)**。
2. 在「大小(S)」輸入 `153600`（MB），按 **套用(E)**。
3. 跳出「Windows 可能為系統磁碟建立其他的磁碟分割」時按 **確定**。
4. 點選剩下的「未配置的空間」，按 **新增(E)**。
5. 大小維持預設（全部剩餘），按 **套用(E)**。

![新增磁碟區：紅框為「大小」欄位](/img/install-08-size-dialog.png)

![大小欄填入 153600 MB，右側紅框為「套用」](/img/install-09-size-150gb.png)

![C: 建立完成，紅框為剩餘的「未配置的空間」](/img/install-10-c-created.png)

![分割完成：紅框為 362 GB 資料分割，安裝時改選上方 149.9 GB 分割](/img/install-11-partitions-done.png)

- 單位為 MB，150 GB = `153600`（若填 `150000` 會少約 3 GB）；安裝完成後在 Windows 中顯示約 149.9 GB 屬正常的 GiB 換算差異。
- 若為 UEFI／GPT 機器，安裝程式會自動建立修復分割、EFI 系統分割與 MSR。請勿刪除 EFI 分割，照樣先切 150 GB 給 C:、剩餘空間給 D: 即可。

### 9. 開始安裝

::: warning 分割編號看流程，不要背數字
`diskpart` 流程建立的 150 GB 系統分割是 **磁碟分割 1**；只有 GUI 流程會多出
100 MB 的「系統保留」而成 **磁碟分割 2**。畫面上直接看「大小 150.0 GB」那一列
選取即可，不要依賴編號。
:::

選取 **大小 150.0 GB 的分割**（diskpart 流程為「磁碟分割 1」，GUI 流程為
「磁碟分割 2」），按 **下一步**。

![安裝進度：複製檔案與安裝功能](/img/install-12-installing.png)

安裝期間會自動複製檔案、安裝功能並重新開機數次。使用網路儲存或傳統硬碟時，「複製 Windows 檔案」階段可能停留十幾分鐘，切勿中斷或強制重開機。

### 10. 設定 Administrator 密碼

進入「自訂設定」後，在「密碼」與「重新輸入密碼」兩欄輸入 `Skills@2025`（注意 S 大寫與 `@`），按 **完成(F)**。

```text
Skills@2025
```

![自訂設定：紅框為 Administrator 密碼欄](/img/install-13-admin-password.png)

![兩欄密碼輸入完成後按右下角「完成」](/img/install-14-admin-password-filled.png)

### 11. 登入

按 `Ctrl + Alt + Delete`（虛擬機中可能為 `Ctrl + Alt + Insert`），以 `Skills@2025` 登入。初次登入後伺服器管理員會自動開啟（實測桌面先出現約 30–60 秒後才跳出，屬正常）。

![鎖定畫面：紅框提示按 Ctrl + Alt + Delete 解鎖](/img/install-15-ctrl-alt-del.jpg)

![登入畫面：確認為 Administrator，紅框輸入密碼](/img/install-16-logon.jpg)

![初次登入桌面，右下角可確認日期與時間](/img/install-17-desktop.jpg)

## 安裝完成後先做三件事

1. 確認版本：執行 `winver`，應為 Windows Server 2022。
2. 確認磁碟：開啟「本機」，C: 約 150 GB、D: 約 362 GB。
3. 改電腦名稱：前往下一章 [主機命名、磁碟與網路](/guide/system-basics)，務必在升級網域控制站前完成。

## 疑難排解

| 現象 | 原因與處理 |
| --- | --- |
| 找不到任何磁碟機 | 缺少儲存控制器驅動程式（例如 VirtIO、RAID 卡）。按 **載入驅動程式(L)** 載入廠商驅動程式；實體機多為 Intel RST 或 RAID 驅動程式 |
| 安裝到一半出現藍白畫面 | 記憶體或磁碟異常；先重開機再試一次，仍失敗請更換硬碟 |
| 重開機後又回到安裝畫面 | 光碟未取出且開機順序仍為光碟優先；取出光碟或調整開機順序 |
| 一直進入舊系統 | 錯過「Press any key」提示時間；暫時將開機裝置改為僅光碟機再試 |
| 鍵盤輸入變成注音 | 按 `Shift` 切換中／英文，或至設定將預設輸入法改為英文 |
| 密碼一直不正確 | 確認大小寫與 `@`（未按住 `Shift` 會輸入成 `2`） |

## 對應評分

> **第 4 項｜實體機名稱 Server-01 及硬碟容量｜10 分**
> 安裝完成、容量正確、標籤正確，並完成虛擬機建置。
