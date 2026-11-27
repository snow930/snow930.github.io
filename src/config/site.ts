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
  title: 'snow930 · 个人技术门户',
  description:
    'snow930 的个人技术门户与同好交流平台：聚焦 X99 硬件与 BIOS 定制、TVBoxNG、本地大模型实测与效率插件开发。',
  url: 'https://snow930.github.io',
  githubUser: 'snow930',
  portalRepo: 'snow930/snow930.github.io',
  githubProfileUrl: 'https://github.com/snow930',
  discussionsUrl: 'https://github.com/snow930/snow930.github.io/discussions',
  newDiscussionUrl: 'https://github.com/snow930/snow930.github.io/discussions/new?category=general',
  /**
   * 填入部署好的 Waline 服务端地址（例如 https://waline.your-domain.com），
   * 或在 GitHub Repository Variables 中设置 PUBLIC_WALINE_SERVER_URL 即可自动启用免登录图文评论。
   */
  walineServerUrl: import.meta.env.PUBLIC_WALINE_SERVER_URL ?? '',
} as const;

export const NAV_ITEMS = [
  { label: '首页', href: '/' },
  { label: '项目', href: '/projects/' },
  { label: '专栏', href: '/blog/' },
  { label: '同好社区', href: '/community/' },
  { label: '关于', href: '/about/' },
] as const;

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  x99: {
    id: 'x99',
    name: 'X99 硬件与 BIOS',
    shortName: 'X99 / BIOS',
    description: '华南金牌 X99-TF 双语定制 BIOS、全动态鸡血、IA/CLR 调压与原生 ReBAR 跨代移植实测分享。',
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
