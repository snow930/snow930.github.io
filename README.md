# snow930.github.io — 个人技术门户与同好交流站

基于 **Astro + Tailwind CSS v4 + MDX + Pagefind + Waline + GitHub Discussions** 构建的纯中文个人技术门户，部署于 [https://snow930.github.io](https://snow930.github.io)。

## 核心特性

- **5 大核心分区**：`X99 硬件与 BIOS`、`TVBoxNG`、`AI / MCP 与工具`、`效率与影音插件`、`折腾日志与杂谈`
- **双轨同好交流体验**：
  - **免登录图文评论（Waline）**：游客无需 GitHub 账号即可留言并粘贴/上传截图
  - **长帖与 `.zip`/日志附件（GitHub Discussions）**：支持拖拽上传高清截图与压缩包附件，并在 `/community/` 自动同步最新讨论
- **构建期 GitHub API 自动同步**：每天定时构建更新公开项目 Stars、语言、最近更新时间与社区 Discussions
- **Pagefind 静态中文全文搜索**：零服务器成本，支持 `Ctrl + K` / `Cmd + K` 快捷唤起
- **现代极客暗黑优先 + 明暗一键切换**：自动联动代码高亮（Shiki）与评论框主题
- **RSS 自动联动**：生成 `/rss.xml`，配合 `snow930/snow930` 工作流每天自动更新 GitHub Profile README 的最新文章列表

---

## 本地开发与写作

```bash
npm install
npm run dev      # 本地预览（http://localhost:4321）
npm run build    # 构建静态站点并生成 Pagefind 中文搜索索引
npm run preview  # 预览生产构建（含 Pagefind 搜索）
```

### 发布新文章

在 `src/content/blog/` 下新建 `.md` 或 `.mdx` 文件，顶部填写 Frontmatter：

```yaml
---
title: "文章标题"
description: "文章摘要（用于列表卡片与 SEO）"
pubDate: 2026-11-27
category: "x99" # 可选: x99 | tvboxng | ai-mcp | plugins | notes
tags: ["X99-TF", "BIOS"]
featured: false
---
```

### 增删精选项目

编辑 `src/data/projects.ts`，为公开项目填入 `repo` 字段即可在构建期自动补全 Stars / 语言 / 更新时间；私有维护项目可设置 `isPrivateShowcase: true` 仅展示图文案例而不暴露源码。

---

## 启用 Waline 免登录评论与传图（5 分钟免费配置）

代码已完整预置 Waline 客户端（未配置前自动优雅降级显示 GitHub Discussions 入口）。开启步骤：

1. 参考 [Waline 官方快速上手](https://waline.js.org/guide/get-started/)，使用 **Vercel + Supabase / Neon / Turso（全免费）** 一键部署服务端，获得你的服务端地址（如 `https://waline.example.vercel.app`）。
2. 打开本仓库的 **Settings → Secrets and variables → Actions → Variables**，新建变量：
   - Name: `PUBLIC_WALINE_SERVER_URL`
   - Value: 你的 Waline 服务端地址
3. 在 **Actions** 页手动触发一次 `Deploy snow930 Tech Portal to GitHub Pages`（或提交一次代码），站内免登录评论与传图即刻生效。

---

## 进阶：绑定自定义域名 & Cloudflare Pages 国内加速

本项目产物为标准静态目录 `dist/`，原生兼容 **Cloudflare Pages**：

1. **GitHub Pages 自定义域名**：
   - 在 `public/CNAME` 写入你的域名（如 `tech.example.com`），在 DNS 服务商添加记录并开启 `Enforce HTTPS`。
2. **Cloudflare Pages 加速镜像（强烈推荐用于国内访问优化）**：
   - 登录 Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**，选择 `snow930/snow930.github.io`。
   - 构建命令填 `npm run build`，输出目录填 `dist`，Node 版本环境变量 `NODE_VERSION=22`。
   - 如已配置 Waline，在 Cloudflare Pages 环境变量中同步添加 `PUBLIC_WALINE_SERVER_URL`（以及可选的 `GITHUB_TOKEN` 用于拉取 Discussions）。
   - 推送代码到 `main` 时，GitHub Pages 与 Cloudflare Pages 将双通道自动更新。
