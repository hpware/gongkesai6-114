---
layout: home

hero:
  name: 電腦修護 · 第一站
  text: Windows Server 2022 與用戶端實作指南
  tagline: 114 學年度全國高級中等學校工業類科學生技藝競賽 06 電腦修護職種。涵蓋 Windows Server 2022 安裝、AD 網域、憑證、網站、帳號與用戶端虛擬機設定。
  actions:
    - theme: brand
      text: 開始安裝
      link: /guide/install
    - theme: alt
      text: GitHub 原始碼
      link: https://github.com/hpware/gongkesai6-114

features:
  - title: 安裝 Windows Server 2022
    details: 從安裝媒體開機、版本選擇、150 GB 系統分割到 Administrator 密碼，附逐步截圖與常見問題說明。
    link: /guide/install
    linkText: 開始安裝
  - title: AD 網域與企業根 CA
    details: 建置 ksvs.edu 網域、設定企業根 CA 並簽發含 SAN 的伺服器憑證，透過 GPO 讓網域電腦自動信任。
    link: /guide/ad-ds
    linkText: 建置網域
  - title: 網站與網路服務
    details: 以 IIS 架設 HTTPS 站台 www.ksvs.edu，設定 DNS 記錄與 DHCP 位址池（192.168.1.160–200）及 WK-01 保留位址。
    link: /guide/iis
    linkText: 設定 IIS
  - title: 帳號批次建立
    details: 批次建立 Teacher01–60、Student01–100 與 Lab01–70，並提供評分時刪除單數學生帳號的 RemoveID.ps1。
    link: /guide/users
    linkText: 建立帳號
  - title: 用戶端與虛擬機
    details: 在 VirtualBox 建置 Linux-01（Fedora）與 WK-01（Windows 11），並完成 Notebook-01 的桌面文字與 OpenOffice 設定。
    link: /guide/linux
    linkText: 設定用戶端
---

<div class="station-grid">
  <div class="station-card">
    <h4>第一站 · 系統、伺服器與用戶端</h4>
    <p>210 分鐘。本站涵蓋第一站的系統與軟體設定：Windows Server 2022、AD DS／DNS／DHCP／AD CS／IIS、帳號、虛擬機與用戶端。<strong>不含硬體拆裝與網路佈線（評分表第 1、2 項，共 20 分，請另外練習）。</strong></p>
  </div>
</div>

## 這份指南怎麼用

各章皆會標註對應的試題評分項目，方便練習時對照進度。

| 你的狀況 | 建議起點 |
| --- | --- |
| 第一次接觸這個職種 | [安裝作業系統](/guide/install) |
| 要在家練習，但不想考場才發現缺套件 | [RPM 套件（一）線上：下載](/guide/linux-rpm)，再看 [（二）離線：安裝](/guide/linux-rpm-offline) |
| 已會安裝，想補網域與憑證 | [Active Directory 網域服務](/guide/ad-ds) |

::: tip 指令區塊怎麼讀
每個程式碼區塊只有**一條指令**：打完、按 Enter、看完輸出，再做下一個區塊。區塊上方的文字是這一條的說明，區塊下方的「預期」是正常會看到的結果。

只有迴圈、`if` 判斷、`<<EOF` 檔案內容與整份腳本這幾種「本身就是一條指令」的才會是多行。
:::

::: tip 關於崗位號碼「01」
試題中的 `XX` 代表兩位數崗位號碼，本站一律以 01 示範（`Server-01`、`192.168.1.254`、`120.118.1.1`）。

實際操作時，只需將機器名稱與網段換成自己的崗位號碼：`Server-01`、`Linux-01`、`WK-01`、`Notebook-01`、`192.168.1.x`、`120.118.1.x`。帳號編號（`Teacher01`、`Student01`、`Lab01`）是固定的，不要跟著改。
:::

::: danger 試題［注意事項］：違反任一項以零分計算（評分表第 11 項 −100）
試題第 6 頁列出五項，整理如下：

1. 通電檢驗若發生短路，應立即關閉電源停止工作。
2. 競賽期間行動電話及智慧型穿戴裝置一律關機。
3. 舉手確定評分後，不得再修改任何設定。
4. 各作業系統**禁止用鏡像或其他備份還原方式安裝**（本站在 Proxmox 上用的快照只是練習用，考場不能這樣做）。
5. **必須依指定 IP 設定，不得新增或誤用 IP**。本站中途為了測試而暫時改動的位址或設定，考場上都不要照做。
:::

::: warning 練習環境與競賽環境不同
本站截圖取自 Proxmox VE 虛擬機，使用網路儲存與模擬網卡；實際競賽為實體 PC，開機模式可能是 UEFI（GPT 分割），磁碟與網卡型號也不同。介面略有差異時，依相同步驟對照即可。
:::
