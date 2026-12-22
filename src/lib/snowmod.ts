import fallbackBoardsJson from '../data/snowmod-fallback.json';
import { parseSnowModReadme } from './snowmod-parser.mjs';

export type BoardStatus = 'verified' | 'community' | 'untested';
export type MemoryType = 'DDR3' | 'DDR4' | 'DDR3/DDR4';
export type SocketType = '单路' | '双路';
export type RebarType = '原生' | 'ReBarDxe' | '双版';

export interface BoardEntry {
  slug: string;
  dir: string;
  brand: string;
  brandEn: string;
  model: string;
  subtitle: string;
  fid: string;
  memoryType: MemoryType;
  socketType: SocketType;
  rebarType: RebarType;
  status: BoardStatus;
  statusLabel: string;
  isRecommended: boolean;
  only8MB: boolean;
  hasDefCompanion: boolean;
  warning: string;
  releaseTag: string;
  kitUrl: string;
  rom8mUrl: string | null;
  rom16mUrl: string | null;
  readmeUrl: string;
  treeUrl: string;
  imagesText: string;
  baseBios: string;
  rebarDetail: string;
  highlights: string;
}

export interface SnowModReleaseAsset {
  name: string;
  browserDownloadUrl: string;
  downloadCount: number;
  size: number;
}

export interface SnowModRelease {
  tagName: string;
  name: string;
  publishedAt: string;
  htmlUrl: string;
  body: string;
  totalDownloads: number;
  assets: SnowModReleaseAsset[];
  boardSlug?: string;
  boardTitle?: string;
}

export interface EnrichedBoardEntry extends BoardEntry {
  latestReleaseDate?: string;
  releaseName?: string;
  releaseBody?: string;
  kitDownloads: number;
  totalReleaseDownloads: number;
}

export interface SnowModStats {
  totalBoards: number;
  totalSuites: number;
  totalBrands: number;
  verifiedCount: number;
  communityCount: number;
  untestedCount: number;
  stars: number;
  totalDownloads: number;
  totalReleases: number;
  lastUpdated: string;
}

export interface SnowModPortalData {
  boards: EnrichedBoardEntry[];
  releases: SnowModRelease[];
  stats: SnowModStats;
}

interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
  download_count?: number;
  size?: number;
}

interface GitHubRelease {
  tag_name?: string;
  name?: string | null;
  published_at?: string | null;
  created_at?: string;
  html_url?: string;
  body?: string | null;
  draft?: boolean;
  assets?: GitHubReleaseAsset[];
}

interface GitHubRepository {
  stargazers_count?: number;
  pushed_at?: string;
  updated_at?: string;
}

const README_URL = 'https://raw.githubusercontent.com/snow930/SnowMod-X99BIOS/main/README.md';
const REPOSITORY_API = 'https://api.github.com/repos/snow930/SnowMod-X99BIOS';
const fallbackBoards = fallbackBoardsJson as BoardEntry[];
let cachedPortalData: Promise<SnowModPortalData> | null = null;

function getHeaders(token: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'User-Agent': 'snow930-snowmod-portal-builder',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function fetchWithFallback<T>(url: string, token: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(url, {
      headers: getHeaders(token),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return fallback;
    return (await response.json()) as T;
  } catch {
    return fallback;
  }
}

function countDistinctBoards(entries: readonly BoardEntry[]): number {
  return new Set(entries.map((board) => board.dir.replace(/-ReBAR-Native$/i, ''))).size;
}

async function fetchAllReleases(token: string): Promise<GitHubRelease[]> {
  const allReleases: GitHubRelease[] = [];
  for (let page = 1; page <= 5; page += 1) {
    try {
      const response = await fetch(`${REPOSITORY_API}/releases?per_page=100&page=${page}`, {
        headers: getHeaders(token),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) break;
      const batch = (await response.json()) as GitHubRelease[] | { message?: string };
      if (!Array.isArray(batch)) break;
      allReleases.push(...batch);
      if (batch.length < 100) break;
    } catch {
      break;
    }
  }
  return allReleases;
}

async function fetchLiveBoards(token: string): Promise<BoardEntry[]> {
  try {
    const response = await fetch(README_URL, {
      headers: getHeaders(token),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      console.warn(`[snowmod] GitHub README 请求失败（HTTP ${response.status}），回退到本地快照`);
      return fallbackBoards;
    }
    const boards = parseSnowModReadme(await response.text());
    if (boards.length === 0) {
      console.warn('[snowmod] GitHub README 解析结果为空，回退到本地快照');
      return fallbackBoards;
    }
    console.log(`[snowmod] 已从 GitHub README 实时解析 ${boards.length} 套方案`);
    return boards;
  } catch (error) {
    console.warn(`[snowmod] GitHub README 解析失败，回退到本地快照：${error instanceof Error ? error.message : String(error)}`);
    return fallbackBoards;
  }
}

function normalizeReleases(value: GitHubRelease[] | { message?: string }): GitHubRelease[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((release) => !release.draft && release.tag_name)
    .sort((a, b) => {
      const aDate = a.published_at || a.created_at || '';
      const bDate = b.published_at || b.created_at || '';
      return new Date(bDate).getTime() - new Date(aDate).getTime();
    });
}

function assetFileName(url: string): string {
  try {
    return decodeURIComponent(new URL(url).pathname.split('/').pop() || '');
  } catch {
    return '';
  }
}

async function buildPortalData(): Promise<SnowModPortalData> {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    return {
      boards: fallbackBoards.map((board) => ({ ...board, kitDownloads: 0, totalReleaseDownloads: 0 })),
      releases: [],
      stats: {
        totalBoards: countDistinctBoards(fallbackBoards),
        totalSuites: fallbackBoards.length,
        totalBrands: new Set(fallbackBoards.map((board) => board.brand)).size,
        verifiedCount: fallbackBoards.filter((board) => board.status === 'verified').length,
        communityCount: fallbackBoards.filter((board) => board.status === 'community').length,
        untestedCount: fallbackBoards.filter((board) => board.status === 'untested').length,
        stars: 0,
        totalDownloads: 0,
        totalReleases: 0,
        lastUpdated: new Date().toISOString(),
      },
    };
  }

  const [sourceBoards, repository, releaseResponse] = await Promise.all([
    fetchLiveBoards(token),
    fetchWithFallback<GitHubRepository>(REPOSITORY_API, token, {}),
    fetchAllReleases(token),
  ]);
  const rawReleases = normalizeReleases(releaseResponse);
  const boardByTag = new Map(sourceBoards.map((board) => [board.releaseTag, board]));

  const releases: SnowModRelease[] = rawReleases.map((release) => {
    const tagName = release.tag_name || '';
    const board = boardByTag.get(tagName);
    const assets = (release.assets || []).map((asset) => ({
      name: asset.name || '未命名文件',
      browserDownloadUrl: asset.browser_download_url || '',
      downloadCount: asset.download_count || 0,
      size: asset.size || 0,
    }));
    return {
      tagName,
      name: release.name || (board ? `${board.brand} ${board.model} · ${tagName}` : tagName),
      publishedAt: release.published_at || release.created_at || '',
      htmlUrl: release.html_url || `https://github.com/snow930/SnowMod-X99BIOS/releases/tag/${encodeURIComponent(tagName)}`,
      body: release.body || '',
      totalDownloads: assets.reduce((total, asset) => total + asset.downloadCount, 0),
      assets,
      boardSlug: board?.slug,
      boardTitle: board ? `${board.brand} ${board.model}` : undefined,
    };
  });
  const releaseByTag = new Map(releases.map((release) => [release.tagName, release]));
  const boards: EnrichedBoardEntry[] = sourceBoards.map((board) => {
    const release = releaseByTag.get(board.releaseTag);
    const kitName = assetFileName(board.kitUrl);
    const kitAsset = release?.assets.find((asset) => asset.name === kitName)
      ?? release?.assets.find((asset) => asset.name.endsWith('-flash-kit.zip'));
    return {
      ...board,
      latestReleaseDate: release?.publishedAt,
      releaseName: release?.name,
      releaseBody: release?.body,
      kitDownloads: kitAsset?.downloadCount || 0,
      totalReleaseDownloads: release?.totalDownloads || 0,
    };
  });
  const totalDownloads = releases.reduce((total, release) => total + release.totalDownloads, 0);

  return {
    boards,
    releases,
    stats: {
      totalBoards: countDistinctBoards(boards),
      totalSuites: boards.length,
      totalBrands: new Set(boards.map((board) => board.brand)).size,
      verifiedCount: boards.filter((board) => board.status === 'verified').length,
      communityCount: boards.filter((board) => board.status === 'community').length,
      untestedCount: boards.filter((board) => board.status === 'untested').length,
      stars: repository.stargazers_count || 0,
      totalDownloads,
      totalReleases: releases.length,
      lastUpdated: releases[0]?.publishedAt || repository.pushed_at || repository.updated_at || new Date().toISOString(),
    },
  };
}

/**
 * 构建期读取 SnowMod 数据。仅设置 GITHUB_TOKEN 时访问 GitHub；
 * 未认证、限流、离线或上游结构异常时均回退到随仓库提交的本地快照。
 */
export function getSnowModPortalData(): Promise<SnowModPortalData> {
  cachedPortalData ??= buildPortalData();
  return cachedPortalData;
}
