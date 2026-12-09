import { defineConfig } from 'vitepress'
import { searchOptions, tokenize } from './search.mts'

// GitHub Pages 掛在子路徑下，由部署流程以 SITE_BASE 指定
const base = process.env.SITE_BASE || '/'

export default defineConfig({
  base,
  lang: 'zh-Hant',
  title: '工科賽 114 · 電腦修護 第一站',
  description:
    '114 學年度全國高級中等學校工業類科學生技藝競賽 06 電腦修護職種第一站實作指南，涵蓋 Windows Server 2022、AD DS、DNS、DHCP、AD CS、IIS、帳號與虛擬機／用戶端設定。',
  cleanUrls: false,
  lastUpdated: false,
  srcExclude: ['README.md'],
  // 結尾的斜線不可省略，否則子路徑會被丟掉
  sitemap: { hostname: 'https://github.yuanhau.com/gongkesai6-114/' },
  head: [
    ['meta', { name: 'theme-color', content: '#0f766e' }],
    ['link', { rel: 'icon', href: `${base}favicon.svg`, type: 'image/svg+xml' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:title', content: '工科賽 114 · 電腦修護 第一站' }],
    [
      'meta',
      {
        property: 'og:description',
        content: 'Windows Server 2022、AD DS、DNS、DHCP、AD CS、IIS、帳號與虛擬機／用戶端實作流程。'
      }
    ]
  ],
  themeConfig: {
    logo: '/logo.svg',
    siteTitle: '電腦修護 第一站',
    outline: { level: [2, 3], label: '本頁目錄' },
    nav: [
      { text: '首頁', link: '/' },
      { text: '開始閱讀', link: '/guide/install' }
    ],
    sidebar: [
      {
        text: 'Windows Server 2022',
        items: [
          { text: '安裝作業系統', link: '/guide/install' },
          { text: '主機命名、磁碟與網路', link: '/guide/system-basics' },
          { text: 'Active Directory 網域服務', link: '/guide/ad-ds' },
          { text: 'DNS 伺服器', link: '/guide/dns' },
          { text: 'DHCP 伺服器', link: '/guide/dhcp' },
          { text: '企業根 CA 與憑證', link: '/guide/ad-cs' },
          { text: 'IIS 與 HTTPS 網站', link: '/guide/iis' },
          { text: '使用者、群組與 RemoveID.ps1', link: '/guide/users' },
          { text: '登入設定、自動啟動與 NTP', link: '/guide/logon' }
        ]
      },
      {
        text: '用戶端與虛擬機',
        items: [
          { text: 'VirtualBox 建置虛擬機', link: '/guide/virtualbox' },
          { text: 'RPM 套件（一）線上：下載', link: '/guide/linux-rpm' },
          { text: 'RPM 套件（二）離線：安裝', link: '/guide/linux-rpm-offline' },
          { text: 'Linux-01（Fedora）', link: '/guide/linux' },
          { text: 'WK-01（Windows 11）', link: '/guide/wk' },
          { text: 'Notebook-01 與 OpenOffice', link: '/guide/notebook' }
        ]
      },
      {
        text: '有問題歡迎問我',
        items: [
          { text: 'edu@yuanhau.com', link: 'mailto:edu@yuanhau.com', target: '_self' }
        ]
      }
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/hpware/gongkesai6-114' }],
    footer: {
      message: '本指南依 114 學年度公告試題整理，僅供教學與練習參考。',
      copyright: '試題內容與評分標準以主辦單位公告為準'
    },
    docFooter: { prev: '上一章', next: '下一章' },
    darkModeSwitchLabel: '外觀',
    lightModeSwitchTitle: '切換為淺色模式',
    darkModeSwitchTitle: '切換為深色模式',
    sidebarMenuLabel: '選單',
    returnToTopLabel: '回到頂端',
    langMenuLabel: '語言',
    search: {
      provider: 'local',
      options: {
        miniSearch: { options: { tokenize }, searchOptions },
        translations: {
          button: { buttonText: '搜尋', buttonAriaLabel: '搜尋' },
          modal: {
            noResultsText: '找不到結果',
            resetButtonTitle: '清除',
            footer: { selectText: '選擇', navigateText: '切換', closeText: '關閉' }
          }
        }
      }
    }
  }
})
