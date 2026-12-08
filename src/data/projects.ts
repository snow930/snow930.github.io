import type { CategoryId } from '../config/site';

export interface CuratedProject {
  id: string;
  name: string;
  title: string;
  category: CategoryId;
  summary: string;
  highlights: string[];
  repo?: string; // GitHub 公开仓库名（如 X99-TF-Bilingual-Modded-BIOS），留空表示仅做图文展示/私有项目
  isPrivateShowcase?: boolean;
  docsUrl?: string;
  blogSlug?: string;
  status: '持续维护' | '稳定发布' | '探索中';
  featured?: boolean;
  fallbackLanguage?: string;
  tags: string[];
}

export const CURATED_PROJECTS: CuratedProject[] = [
  {
    id: 'snowmod-x99bios',
    name: 'SnowMod-X99BIOS',
    title: 'Snow X99 定制 BIOS 系列（10 品牌 / 38 款主板）',
    category: 'x99',
    summary:
      '面向 Intel LGA2011-3 X99 平台的开源定制固件系列，覆盖 10 个品牌、38 款主板与 39 套方案，整合中英对照与批注菜单、A134C001 全动态鸡血、IA/CLR/SA 调压、隐藏菜单与原生 PciBus ReBAR。',
    highlights: [
      '39 套方案均提供甜点默认版与 _DEF 原版默认版，兼顾纯 UEFI ReBAR 和老显卡兼容',
      '单路与双路专属 MpAll 调压驱动，配套隐藏超频及内存时序菜单',
      '提供 8MB BIOS_ONLY、16MB FULL、FPT、原厂 bak 备份与 Win11 微码开关',
    ],
    repo: 'SnowMod-X99BIOS',
    docsUrl: '/boards/',
    blogSlug: 'x99-tf-modded-bios-guide',
    status: '持续维护',
    featured: true,
    fallbackLanguage: 'Batchfile / UEFI',
    tags: ['X99-TF', 'BIOS Mod', 'Resizable BAR', '全动态鸡血'],
  },
  {
    id: 'tvboxng',
    name: 'TVBoxNG',
    title: 'TVBoxNG 影音播放折腾与实践',
    category: 'tvboxng',
    summary:
      '面向大屏 TV 与移动端场景的 TVBoxNG 定制探索项目，聚焦流畅解码体验、遥控器交互优化与个人化配置维护，欢迎同好在社区交流适配心得。',
    highlights: [
      '项目核心代码目前私有维护，门户持续沉淀使用指南与踩坑文档',
      '围绕解码兼容性、界面响应与多端体验持续迭代',
      '在「同好社区」设有 TVBoxNG 交流方向，欢迎分享实测反馈',
    ],
    isPrivateShowcase: true,
    blogSlug: 'tvboxng-guide',
    status: '持续维护',
    featured: true,
    fallbackLanguage: 'Kotlin / Android TV',
    tags: ['TVBoxNG', 'Android TV', '影音折腾'],
  },
];
