# 工科賽 114 · 電腦修護 第一站

114 學年度全國高級中等學校工業類科學生技藝競賽 **06 電腦修護**職種第一站的系統與伺服器實作指南，以 Windows Server 2022 為主軸，涵蓋 AD DS、DNS、DHCP、AD CS、IIS、使用者帳號、NTP 校時與虛擬機／用戶端設定。

線上閱讀：<https://github.yuanhau.com/gongkesai6-114/>

> **AI 生成聲明**：本網站與全部內容皆由 AI 代理（AI Agent）生成；如需非 AI 生成的版本，請參考舊版（Windows Server 2019）：<https://gs06.edu.yhw.tw>

## 本站範圍

- ✅ 第一站（系統與伺服器設定）：Windows Server 2022、AD DS、DNS、DHCP、AD CS、IIS、帳號與 RemoveID.ps1、NTP、遠端桌面、Linux-XX、WK-XX、Notebook-XX
- ❌ 不在本站範圍：第一站的硬體拆裝與網路佈線

## 本機開發

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 產出到 .vitepress/dist
npm run preview
```

## 部署

推送到 `main` 後，GitHub Actions（`.github/workflows/deploy.yml`）會以 `SITE_BASE=/gongkesai6-114/` 建置並發布到 GitHub Pages。

## 授權與聲明

本指南依 114 學年度公告試題整理，供教學與練習參考。試題內容與評分標準以主辦單位公告為準。
