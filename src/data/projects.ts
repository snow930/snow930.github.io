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
      '面向 Intel LGA2011-3 X99 平台的开源定制固件系列，覆盖 10 个品牌、38 款主板与 39 套方案，整合全量双语、A134C001 全动态鸡血、IA/CLR/SA 调压、隐藏菜单与原生 PciBus ReBAR。',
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
    id: 'qwen38-x99-benchmark',
    name: 'qwen3.8-flash-next-test',
    title: 'X99 + AMD 异构双卡本地大模型评测与动效实测',
    category: 'local-llm',
    summary:
      '在华南 X99-TF + E5-2666 v3 + DDR3 四通道平台上，基于 ROCm 10.1.0 + Strata 引擎实测 RX 7900 XT + RX 6800 XT 异构双卡运行 Qwen3.8-Flash-Next (IQ3_XXS)，40k Tokens 长文生成实测突破 80.2 tok/s。',
    highlights: [
      '完整记录单卡 vs 双卡、DDR3 1867 vs 1600 MT/s 与硬件级功耗实测对比',
      '两卡锁定 16,712 个 MoE 专家常驻显存，专家命中率最高达 98.0%',
      '附带模型单次生成 40k/59k Tokens 的《鹈鹕骑自行车》原生 SVG 动画在线体验',
    ],
    repo: 'qwen3.8-flash-next-test',
    docsUrl: 'https://snow930.github.io/qwen3.8-flash-next-test/dual-gpu-pelican.html',
    blogSlug: 'x99-dual-gpu-rocm10-llm-benchmark',
    status: '持续维护',
    featured: true,
    fallbackLanguage: 'Python / ROCm',
    tags: ['本地大模型', 'X99', 'ROCm 10', 'RX 7900 XT'],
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
  {
    id: 'moekoe-music-download',
    name: 'MoeKoeMusic-music-download-plugin',
    title: 'MoeKoeMusic 一键无损音乐下载插件',
    category: 'plugins',
    summary:
      '为开源音乐客户端 MoeKoeMusic 打造的播放栏一键下载插件，支持多档音质选择、流式进度条展示，并同步保存同名歌词与高清封面。',
    highlights: [
      '自动列出当前曲目全部可用音质（标准 / FLAC / Hi-Res / 母带等）',
      '支持无 Content-Length 分块流式下载与实时速率提示',
      '一键同步保存 .lrc 歌词与封面图，开箱即用',
    ],
    repo: 'MoeKoeMusic-music-download-plugin',
    blogSlug: 'moekoe-music-plugin-notes',
    status: '稳定发布',
    featured: true,
    fallbackLanguage: 'JavaScript',
    tags: ['MoeKoeMusic', 'Electron', '音乐插件'],
  },
  {
    id: 'dsh-turn-metrics',
    name: 'dsh-turn-metrics',
    title: 'DSH / ZCode 会话性能指标插件套件',
    category: 'local-llm',
    summary:
      '在每轮 AI 会话底部实时统计 TTFT（首字延迟）、Prefill 与 Decode 吞吐，并能自动关联本地 llama-server 硬件级日志与推测解码接受率。',
    highlights: [
      '同时覆盖 DeepSeek Harness (dsh-turn-metrics) 与 ZCode (zcode-turn-metrics)',
      '完整呈现单步与多步 Agent 工具调用耗时拆解表',
      '原生匹配本地 llama-server 真实增量 eval 与 MTP/DFlash 草稿接受率',
    ],
    repo: 'dsh-turn-metrics',
    status: '持续维护',
    featured: false,
    fallbackLanguage: 'JavaScript',
    tags: ['本地大模型', 'TTFT', 'llama.cpp', 'DSH'],
  },
  {
    id: 'reasonix-vision-multi',
    name: 'reasonix-vision-multi',
    title: 'Vision-Multi 多后端视觉 MCP Server',
    category: 'local-llm',
    summary:
      '支持多模型与多 API 供应商的视觉识图 MCP 服务器：单工具 analyze_image 支持手动指定或故障自动回退切换，并持久化可用状态。',
    highlights: [
      '兼容 Reasonix、Claude Code 等标准 stdio MCP 客户端',
      '主后端遇 401/403/429 自动故障切换并持久化后端选择',
      '严格环境变量密钥管理与只读声明，可直接用于 Plan 模式',
    ],
    repo: 'reasonix-vision-multi',
    blogSlug: 'reasonix-vision-multi-mcp',
    status: '稳定发布',
    featured: false,
    fallbackLanguage: 'JavaScript',
    tags: ['MCP', 'Vision', 'Node.js', '高可用'],
  },
  {
    id: 'dsh-team-auto-router',
    name: 'dsh-team-auto-router',
    title: 'DSH Agent Teams 复杂任务自动路由插件',
    category: 'local-llm',
    summary:
      'DeepSeek Harness 宿主端伴生插件，通过六道轻量启发式门控自动评估任务复杂度，按需提示或自动触发多 Agent 协作建队。',
    highlights: [
      '零额外 LLM 成本启发式评分，默认关闭、对常规会话零侵入',
      '严格区分真实用户消息与工具/系统注入，避免误触发',
      '配套 dsh-self-upgrade 等生态插件完善 DSH 工作流体验',
    ],
    repo: 'dsh-team-auto-router',
    status: '持续维护',
    featured: false,
    fallbackLanguage: 'JavaScript',
    tags: ['DSH', 'Agent Teams', '插件开发'],
  },
  {
    id: 'dsh-self-upgrade',
    name: 'dsh-self-upgrade',
    title: 'DSH Web GUI 一键自升级插件',
    category: 'local-llm',
    summary:
      '在 DeepSeek Harness Web 设置页集成系统更新模块，支持版本检测、SSE 实时安装日志流、自动重启与失败无损回滚。',
    highlights: [
      '自动对比运行版本与 npm registry 最新版本',
      'SSE 实时流式推送升级日志，安装完自动释放端口并拉起新实例',
      'npm 异常时旧进程不受影响，具备天然回滚安全性',
    ],
    repo: 'dsh-self-upgrade',
    status: '稳定发布',
    featured: false,
    fallbackLanguage: 'JavaScript',
    tags: ['DSH', 'SSE', 'DevOps'],
  },
  {
    id: 'snow930-portal',
    name: 'snow930.github.io',
    title: 'snow930 个人技术门户与同好社区',
    category: 'notes',
    summary:
      '本站开源源码：采用 Astro 5 + Tailwind CSS + MDX + Pagefind + Waline + GitHub Discussions 打造的零服务器成本技术门户。',
    highlights: [
      '构建期自动拉取 GitHub 仓库元数据与 Discussions 最新讨论',
      '支持暗黑/浅色主题无缝切换、Ctrl+K 全文中文搜索与 RSS 订阅',
      '原生兼容 GitHub Pages 与 Cloudflare Pages 双通道部署',
    ],
    repo: 'snow930.github.io',
    status: '持续维护',
    featured: false,
    fallbackLanguage: 'Astro / TypeScript',
    tags: ['Astro', 'GitHub Pages', 'Pagefind', 'Waline'],
  },
];
