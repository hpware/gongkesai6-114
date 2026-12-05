# 工科賽 114 · 電腦修護 第一站

114 學年度全國高級中等學校工業類科學生技藝競賽 **06 電腦修護**職種，第一站「PC 各組件、週邊設備、電腦網路等軟硬體安裝及設定」的實作指南。以 Windows Server 2022 為主軸，涵蓋 AD DS、DNS、DHCP、AD CS、IIS、使用者帳號與 Linux／Windows 用戶端。

線上閱讀：<https://github.yuanhau.com/gongkesai-114/>

> 本網站（包含全部內容）由 AI 代理生成。非 AI 生成的版本請看舊版（Windows Server 2019）：<https://gs06.edu.yhw.tw>

## 本站範圍

- ✅ 第一站：硬體拆裝、網路佈線、Windows Server 2022、AD DS、DNS、DHCP、AD CS、IIS、帳號與 RemoveID.ps1、NTP、遠端桌面、Linux-XX、WK-XX、Notebook-XX
- ❌ 第二站：個人電腦 USB、藍牙介面卡製作及控制（ATmega328P 韌體與電腦端程式，屬另一範圍）

## 本機開發

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 產出到 .vitepress/dist
npm run preview
```

## 部署

推送到 `main` 後，GitHub Actions（`.github/workflows/deploy.yml`）會以 `SITE_BASE=/gongkesai-114/` 建置並發布到 GitHub Pages。

## 授權與聲明

本指南依 114 學年度公告試題整理，供教學與練習參考。試題內容與評分標準以主辦單位公告為準。
