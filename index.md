---
layout: home

hero:
  name: 電腦修護 · 第一站
  text: Windows Server 2022 伺服器實作全流程
  tagline: 114 學年度全國高級中等學校工業類科學生技藝競賽 06 電腦修護職種。從拆裝、配線到網域、憑證、網站與虛擬機，一站一站照著做。
  actions:
    - theme: brand
      text: 從賽制開始
      link: /guide/overview
    - theme: alt
      text: 直接看安裝步驟
      link: /guide/install
    - theme: alt
      text: 評分對照表
      link: /guide/checklist

features:
  - title: 安裝不再卡關
    details: 從 ISO 開機、版本選擇、150 GB 系統分割到 Administrator 密碼，逐步截圖說明，避開常見的驅動與分割陷阱。
    link: /guide/install
    linkText: 開始安裝
  - title: 網域與憑證一次到位
    details: AD DS 建立 ksvs.edu、AD CS 企業根 CA、GPO 自動派送根憑證，讓所有加入網域的電腦自動信任。
    link: /guide/ad-ds
    linkText: 建置網域
  - title: 網站與服務
    details: IIS 以 HTTPS 提供 www.ksvs.edu，DHCP 發放 192.168.1.160–200 並保留位址給 WK-01。
    link: /guide/iis
    linkText: 設定 IIS
  - title: 帳號批次建立
    details: Teacher01–60、Student01–100、Lab01–70 一次建立完成，並以 RemoveID.ps1 於評分時刪除單數帳號。
    link: /guide/users
    linkText: 建立帳號
  - title: 用戶端與虛擬機
    details: VirtualBox 上的 Fedora 與 Windows 11、Notebook 的 OpenOffice 與桌面設定，含網路與遠端桌面。
    link: /guide/linux
    linkText: 設定用戶端
  - title: 交卷前自檢
    details: 依評分項目逐條核對，附上常見錯誤的成因與修正方式，把握最後十分鐘。
    link: /guide/checklist
    linkText: 開始自檢
---

<div class="station-grid">
  <div class="station-card">
    <h4>第一站 · 軟硬體安裝與設定</h4>
    <p>210 分鐘。桌上型電腦拆裝、網路佈線、Windows Server 2022、AD DS／AD CS／IIS／DHCP、Linux 與用戶端。<strong>本指南的主體。</strong></p>
  </div>
  <div class="station-card">
    <h4>第二站 · USB 與藍牙介面卡</h4>
    <p>210 分鐘。以 ATmega328P 製作介面卡、TFT 選單、Secure Key 與電腦端程式。<strong>屬韌體與程式設計範圍，不在本站。</strong></p>
  </div>
</div>

## 這份指南怎麼用

每一章都對應試題的評分項目，並在章末標註配分，方便練習時核對進度。

| 你的狀況 | 建議起點 |
| --- | --- |
| 第一次接觸這個職種 | [賽制與評分總覽](/guide/overview) → [安裝作業系統](/guide/install) |
| 已會安裝，想補網域與憑證 | [Active Directory 網域服務](/guide/ad-ds) |
| 練習時某項一直拿不到分 | [常見錯誤與排解](/guide/troubleshooting) |
| 考前最後複習 | [評分項目逐項自檢](/guide/checklist) |

::: tip 關於「01」
試題中的 `XX` 代表兩位數崗位號碼，本站一律以 01 示範（`Server-01`、`192.168.1.254`、`120.118.1.1`）。

實際操作時只需替換機器名稱與網段：`Server-01`、`Linux-01`、`WK-01`、`Notebook-01`、`192.168.1.x`、`120.118.1.x`。帳號編號（`Teacher01`、`Student01`、`Lab01`）是固定的，不要跟著改。
:::

::: warning 練習環境與競賽環境不同
本站截圖取自 Proxmox VE 虛擬機，使用網路儲存與模擬網卡；實際競賽為實體 PC，開機模式可能是 UEFI（GPT 分割），磁碟與網卡型號也不同。介面略有差異時，依相同步驟對照即可。
:::
