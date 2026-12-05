import { defineConfig } from 'vitepress'

// GitHub Pages 掛在子路徑下，由部署流程以 SITE_BASE 指定
const base = process.env.SITE_BASE || '/'

export default defineConfig({
  base,
  lang: 'zh-Hant',
  title: '工科賽 114 · 電腦修護 第一站',
  description:
    '114 學年度全國高級中等學校工業類科學生技藝競賽 06 電腦修護職種 第一站：PC 各組件、週邊設備、電腦網路等軟硬體安裝及設定，以 Windows Server 2022 為主軸的完整實作指南。',
  cleanUrls: false,
  lastUpdated: false,
  srcExclude: ['README.md'],
  head: [
    ['meta', { name: 'theme-color', content: '#0f766e' }],
    ['link', { rel: 'icon', href: `${base}favicon.svg`, type: 'image/svg+xml' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:title', content: '工科賽 114 · 電腦修護 第一站' }],
    [
      'meta',
      {
        property: 'og:description',
        content: 'Windows Server 2022、AD DS、AD CS、IIS、DHCP、Linux 與用戶端的完整實作流程。'
      }
    ]
  ],
  themeConfig: {
    logo: '/logo.svg',
    siteTitle: '電腦修護 第一站',
    outline: { level: [2, 3], label: '本頁章節' },
    nav: [
      { text: '首頁', link: '/' },
      { text: '開始閱讀', link: '/guide/overview' },
      { text: '評分對照', link: '/guide/checklist' },
      { text: '疑難排解', link: '/guide/troubleshooting' },
      { text: '問題回報', link: '/guide/contact' }
    ],
    sidebar: [
      {
        text: '賽前準備',
        items: [
          { text: '賽制與評分總覽', link: '/guide/overview' },
          { text: '驗證現況與證據範圍', link: '/guide/status' },
          { text: '材料、環境與變數對照', link: '/guide/environment' },
          { text: '硬體拆裝與桌面排列', link: '/guide/hardware' },
          { text: '網路架構與跳線製作', link: '/guide/network' }
        ]
      },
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
          { text: '登入體驗與開機自動啟動', link: '/guide/logon' }
        ]
      },
      {
        text: '用戶端與虛擬機',
        items: [
          { text: 'VirtualBox 建置虛擬機', link: '/guide/virtualbox' },
          { text: 'Linux-01（Fedora）', link: '/guide/linux' },
          { text: 'WK-01（Windows 11）', link: '/guide/wk' },
          { text: 'Notebook-01 與 OpenOffice', link: '/guide/notebook' }
        ]
      },
      {
        text: '交卷前',
        items: [
          { text: '評分項目逐項自檢', link: '/guide/checklist' },
          { text: '常見錯誤與排解', link: '/guide/troubleshooting' },
          { text: '時間分配建議', link: '/guide/timeline' }
        ]
      },
      {
        text: '其他',
        items: [
          { text: 'edu@yuanhau.com', link: 'mailto:edu@yuanhau.com', target: '_self' }
        ]
      }
    ],
    socialLinks: [],
    footer: {
      message: '本指南依 114 學年度公告試題整理，僅供教學與練習參考。',
      copyright: '內容以官方試題為準'
    },
    docFooter: { prev: '上一章', next: '下一章' },
    darkModeSwitchLabel: '外觀',
    lightModeSwitchTitle: '切換為亮色',
    darkModeSwitchTitle: '切換為暗色',
    sidebarMenuLabel: '選單',
    returnToTopLabel: '回到頂端',
    langMenuLabel: '語言',
    search: {
      provider: 'local',
      options: {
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
