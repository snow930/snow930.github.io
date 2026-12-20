export type CategoryId = 'x99' | 'tvboxng' | 'local-llm' | 'plugins' | 'notes';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  accent: 'amber' | 'cyan' | 'emerald' | 'sky' | 'slate';
  discussionHint: string;
}

export const SITE = {
  brand: 'snow930',
  title: 'snow930 · Snow X99 BIOS 门户与个人技术站',
  description:
    'SnowMod-X99BIOS 官方教程、多品牌 X99 主板固件库、更新公告与社区实测，同时分享 X99 硬件、本地大模型、TVBoxNG 与效率工具。',
  url: 'https://snow930.github.io',
  githubUser: 'snow930',
  portalRepo: 'snow930/snow930.github.io',
  snowmodRepo: 'snow930/SnowMod-X99BIOS',
  snowmodUrl: 'https://github.com/snow930/SnowMod-X99BIOS',
  snowmodReleasesUrl: 'https://github.com/snow930/SnowMod-X99BIOS/releases',
  safeFlasherRepo: 'snow930/SnowMod-X99-Safe-Flasher',
  safeFlasherUrl: 'https://github.com/snow930/SnowMod-X99-Safe-Flasher',
  safeFlasherReleasesUrl: 'https://github.com/snow930/SnowMod-X99-Safe-Flasher/releases',
  afdianUrl: 'https://afdian.com/a/snow930',
  githubProfileUrl: 'https://github.com/snow930',
  discussionsUrl: 'https://github.com/snow930/snow930.github.io/discussions',
  newDiscussionUrl: 'https://github.com/snow930/snow930.github.io/discussions/new?category=general',
  snowmodDiscussionsUrl: 'https://github.com/snow930/SnowMod-X99BIOS/discussions',
  snowmodCheckInDiscussionUrl:
    'https://github.com/snow930/SnowMod-X99BIOS/discussions/new?category=%E5%AE%9E%E6%B5%8B%E6%89%93%E5%8D%A1-board-check-in',
  snowmodRequestDiscussionUrl:
    'https://github.com/snow930/SnowMod-X99BIOS/discussions/new?category=%E9%80%82%E9%85%8D%E9%9C%80%E6%B1%82-board-requests',
  snowmodGeneralDiscussionUrl:
    'https://github.com/snow930/SnowMod-X99BIOS/discussions/new?category=%E7%BB%BC%E5%90%88-general',
  /** Snow X99 / SnowMod 玩家 QQ 交流群 */
  qqGroupNumber: '1137521727',
  /**
   * 填入部署好的 Waline 服务端地址（例如 https://waline.your-domain.com），
   * 或在 GitHub Repository Variables 中设置 PUBLIC_WALINE_SERVER_URL 即可自动启用免登录图文评论。
   */
  walineServerUrl: import.meta.env.PUBLIC_WALINE_SERVER_URL ?? '',
} as const;

export interface NavItem {
  label: string;
  href: string;
  external?: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { label: '首页', href: '/' },
  { label: '固件库', href: '/boards/' },
  { label: '教程中心', href: '/guides/' },
  { label: '更新公告', href: '/changelog/' },
  { label: '社区实测', href: '/community/' },
  { label: '专栏', href: '/blog/' },
  { label: '项目', href: '/projects/' },
  { label: '支持项目', href: '/support/' },
];

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  x99: {
    id: 'x99',
    name: 'X99 硬件与 BIOS',
    shortName: 'X99 / BIOS',
    description: '华南金牌 X99-TF 中英对照与批注定制 BIOS、全动态鸡血、IA/CLR 调压与原生 ReBAR 跨代移植实测分享。',
    accent: 'amber',
    discussionHint: '晒机配置、跑分截图、刷机经验、BIOS 备份与日志压缩包交流',
  },
  tvboxng: {
    id: 'tvboxng',
    name: 'TVBoxNG',
    shortName: 'TVBoxNG',
    description: 'TVBoxNG 影音播放折腾记录、端侧适配经验、使用教程与同好反馈交流专区。',
    accent: 'cyan',
    discussionHint: '设备适配反馈、界面与播放器参数调优、使用心得交流',
  },
  'local-llm': {
    id: 'local-llm',
    name: '本地部署交流',
    shortName: '本地部署交流',
    description: '本地大模型部署与实测交流：X99 + AMD ROCm 异构双卡推理评测、Strata / llama-server 调优与推理性能观测工具。',
    accent: 'emerald',
    discussionHint: '本地大模型部署经验、X99 / ROCm / Strata / llama.cpp 实测数据、参数与日志交流',
  },
  plugins: {
    id: 'plugins',
    name: '效率与影音插件',
    shortName: '效率插件',
    description: '面向日常桌面与影音生态的轻量扩展插件，专注解决真实痛点与提升操作体验。',
    accent: 'sky',
    discussionHint: 'MoeKoeMusic 插件功能建议、问题反馈与使用技巧分享',
  },
  notes: {
    id: 'notes',
    name: '折腾日志与杂谈',
    shortName: '折腾日志',
    description: '十年技术折腾碎碎念、开发环境搭建笔记、排坑复盘与工具选型记录。',
    accent: 'slate',
    discussionHint: '日常硬核折腾、软件工具推荐与开放话题交流',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export function getCategory(id: string): CategoryMeta {
  return CATEGORIES[id as CategoryId] ?? CATEGORIES.notes;
}
