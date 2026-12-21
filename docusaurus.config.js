// @ts-check
// `@type` JSDoc annotations allow editor autocompletion and type checking
// (when paired with `@ts-check`).
// There are various equivalent ways to declare your Docusaurus config.
// See: https://docusaurus.io/docs/api/docusaurus-config

import {themes as prismThemes} from 'prism-react-renderer';
import productVisibility from './scripts/product-visibility.cjs';

const {getHiddenDocExcludePatterns} = productVisibility;

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'SENSING WIKI',
  tagline: 'Provide High-Quality Images for AI',
  favicon: 'img/SENSING_logo_icon2.png',

  // Set the production url of your site here
  url: 'https://wiki.sensing-world.com',
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often '/<projectName>/'
  baseUrl: '/',

  trailingSlash: false,
  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese,
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'zh-Hans'],
    localeConfigs: {
      en: {
        label: 'English',
      },
      'zh-Hans': {
        label: '中文',
      },
    },
  },

  scripts: [
    {
      src: '//cdn.busuanzi.cc/busuanzi/3.6.9/busuanzi.min.js',
      defer: true,
    },
  ],

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          exclude: getHiddenDocExcludePatterns(),
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themes: [
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        language: ['en', 'zh'],
        indexDocs: true,
        indexBlog: false,
        indexPages: false,
        docsRouteBasePath: 'docs',
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
        searchResultLimits: 8,
        searchBarPosition: 'right',
      },
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      // Replace with your project's social card
      image: 'img/SENSING_WIKI.png',
      navbar: {
        title: 'WIKI',
        logo: {
          alt: 'My Site Logo',
          src: 'img/SENSING_logo_en2.png',
        },
        items: [
          {
            to: '/docs/ai',
            activeBaseRegex: '^/(zh-Hans/)?docs/ai/?$',
            position: 'left',
            label: 'Wiki AI',
            className: 'nav-btn nav-icon nav-icon-ai',
          },
          {
            label: 'Product Resources',
            position: 'left',
            to: '/docs/4_0_Resources',
            activeBaseRegex: '^/(zh-Hans/)?docs/4_0_Resources/?$',
            className: 'nav-btn nav-icon nav-icon-resources',
          },
          {
            label: 'Certifications',
            position: 'left',
            to: '/docs/4_1_Product_Certifications',
            activeBaseRegex: '^/(zh-Hans/)?docs/4_1_Product_Certifications/?$',
            className: 'nav-btn nav-icon nav-icon-certifications',
          },
          {
            href: 'https://github.com/SENSING-Technology',
            label: 'GitHub',
            position: 'right',
            className: 'nav-btn',
          },
          {
            type: 'localeDropdown',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Docs',
            items: [
              {
                label: 'Tutorial',
                to: '/docs/1_0_Camera',
              },
            ],
          },
          {
            title: 'Company',
            items: [
              {
                label: 'SENSING',
                href: 'https://sensing-world.com/en/',
              },
            ],
          },
          {
            title: 'More',
            items: [
              {
                label: 'GitHub',
                href: 'https://github.com/SENSING-Technology',
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} SZ SENSING TECH CO.,LTD.<br/>
        Total Views: <span id="busuanzi_site_pv">...</span>
        <span style="margin: 0 10px;">|</span>
        Total Visitors: <span id="busuanzi_site_uv">...</span>
        <span style="margin: 0 10px;">|</span>
        Today Views: <span id="busuanzi_today_pv">...</span>`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
      },
    }),
};

export default config;
