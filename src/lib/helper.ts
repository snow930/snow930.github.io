export interface HelperReleaseAsset {
  name: string;
  browserDownloadUrl: string;
  downloadCount: number;
  size: number;
  sha256: string | null;
  role: 'bundle_zip' | 'portable_exe' | 'setup_exe' | 'checksums' | 'other';
  label: string;
  description: string;
}

export interface HelperRelease {
  tagName: string;
  name: string;
  publishedAt: string;
  htmlUrl: string;
  isPrerelease: boolean;
  body: string;
  totalDownloads: number;
  assets: HelperReleaseAsset[];
}

interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
  download_count?: number;
  size?: number;
  digest?: string | null;
}

interface GitHubRelease {
  tag_name?: string;
  name?: string | null;
  published_at?: string | null;
  created_at?: string;
  html_url?: string;
  body?: string | null;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubReleaseAsset[];
}

const HELPER_REPO = 'snow930/SnowMod-X99-Safe-Flasher';
const HELPER_RELEASES_API = `https://api.github.com/repos/${HELPER_REPO}/releases?per_page=10`;

function classifyAsset(name: string): Pick<HelperReleaseAsset, 'role' | 'label' | 'description'> {
  const lower = name.toLowerCase();
  if (lower.endsWith('-win64.zip') || (lower.endsWith('.zip') && lower.includes('helper'))) {
    return {
      role: 'bundle_zip',
      label: '完整开箱版（推荐）',
      description: '解压即用 · 已内置 FPTW64.exe、fparts.txt 及配套驱动 DLL',
    };
  }
  if (lower.includes('portable') && lower.endsWith('.exe')) {
    return {
      role: 'portable_exe',
      label: '单文件便携版',
      description: '仅主程序 exe · 需自行在同级 bin/ 放置 FPTW64 套件',
    };
  }
  if (lower.includes('setup') && lower.endsWith('.exe')) {
    return {
      role: 'setup_exe',
      label: '安装版（x64）',
      description: 'NSIS 安装向导 · 适合长期固定使用',
    };
  }
  if (lower === 'sha256sums.txt' || lower.includes('sha256')) {
    return {
      role: 'checksums',
      label: 'SHA-256 校验清单',
      description: '下载后核对安装包完整性与哈希',
    };
  }
  return {
    role: 'other',
    label: '其他附件',
    description: name,
  };
}

function roleRank(role: HelperReleaseAsset['role']): number {
  switch (role) {
    case 'bundle_zip': return 0;
    case 'portable_exe': return 1;
    case 'setup_exe': return 2;
    case 'checksums': return 3;
    default: return 4;
  }
}

function parseSha256(digest?: string | null): string | null {
  if (!digest) return null;
  const match = digest.match(/^sha256:([a-f0-9]{64})$/i);
  return match ? match[1].toLowerCase() : null;
}

const FALLBACK_RELEASES: HelperRelease[] = [
  {
    tagName: 'v0.5.0-beta',
    name: 'v0.5.0-beta',
    publishedAt: '2026-12-17T10:01:13Z',
    htmlUrl: `https://github.com/${HELPER_REPO}/releases/tag/v0.5.0-beta`,
    isPrerelease: true,
    body: '',
    totalDownloads: 0,
    assets: [
      {
        name: 'SnowMod-X99-Helper-v0.5.0-beta-win64.zip',
        browserDownloadUrl: `https://github.com/${HELPER_REPO}/releases/download/v0.5.0-beta/SnowMod-X99-Helper-v0.5.0-beta-win64.zip`,
        downloadCount: 0,
        size: 3048087,
        sha256: '395dfb54e5a4ad0295c66c18696d50b91843a40395a71bc2dfbff0be2f2da656',
        ...classifyAsset('SnowMod-X99-Helper-v0.5.0-beta-win64.zip'),
      },
      {
        name: 'snowmod-x99-helper-portable.exe',
        browserDownloadUrl: `https://github.com/${HELPER_REPO}/releases/download/v0.5.0-beta/snowmod-x99-helper-portable.exe`,
        downloadCount: 0,
        size: 8003072,
        sha256: '688a9c42f039178dab2465c0dd492a3a2cc7596b69aeb0c6a994182a091443ab',
        ...classifyAsset('snowmod-x99-helper-portable.exe'),
      },
      {
        name: 'SnowMod._0.5.0-beta_x64-setup.exe',
        browserDownloadUrl: `https://github.com/${HELPER_REPO}/releases/download/v0.5.0-beta/SnowMod._0.5.0-beta_x64-setup.exe`,
        downloadCount: 0,
        size: 2280249,
        sha256: '0078b66f2c84e119139f0bd44e2204303a4ccc328739b02b04a421993de02a1d',
        ...classifyAsset('SnowMod._0.5.0-beta_x64-setup.exe'),
      },
      {
        name: 'SHA256SUMS.txt',
        browserDownloadUrl: `https://github.com/${HELPER_REPO}/releases/download/v0.5.0-beta/SHA256SUMS.txt`,
        downloadCount: 0,
        size: 308,
        sha256: 'e7dee6fb4637de28e66af9ee1229e8586431fba69e0ca4a8ae68f86efb55c81b',
        ...classifyAsset('SHA256SUMS.txt'),
      },
    ],
  },
];

let cachedHelperReleases: Promise<HelperRelease[]> | null = null;

async function fetchHelperReleases(): Promise<HelperRelease[]> {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) return FALLBACK_RELEASES;

  try {
    const response = await fetch(HELPER_RELEASES_API, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'User-Agent': 'snow930-snowmod-portal-builder',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return FALLBACK_RELEASES;
    const raw = (await response.json()) as GitHubRelease[];
    if (!Array.isArray(raw)) return FALLBACK_RELEASES;

    const normalized: HelperRelease[] = raw
      .filter((release) => !release.draft && release.tag_name)
      .sort((a, b) => {
        const aDate = a.published_at || a.created_at || '';
        const bDate = b.published_at || b.created_at || '';
        return new Date(bDate).getTime() - new Date(aDate).getTime();
      })
      .map((release) => {
        const tagName = release.tag_name || '';
        const assets: HelperReleaseAsset[] = (release.assets || [])
          .filter((asset) => asset.name && asset.browser_download_url)
          .map((asset) => {
            const name = asset.name!;
            return {
              name,
              browserDownloadUrl: asset.browser_download_url!,
              downloadCount: asset.download_count || 0,
              size: asset.size || 0,
              sha256: parseSha256(asset.digest),
              ...classifyAsset(name),
            };
          })
          .sort((a, b) => roleRank(a.role) - roleRank(b.role) || a.name.localeCompare(b.name));
        return {
          tagName,
          name: release.name || tagName,
          publishedAt: release.published_at || release.created_at || '',
          htmlUrl: release.html_url || `https://github.com/${HELPER_REPO}/releases/tag/${encodeURIComponent(tagName)}`,
          isPrerelease: Boolean(release.prerelease),
          body: release.body || '',
          totalDownloads: assets.reduce((sum, asset) => sum + asset.downloadCount, 0),
          assets,
        };
      })
      .filter((release) => release.assets.length > 0);

    return normalized.length > 0 ? normalized : FALLBACK_RELEASES;
  } catch {
    return FALLBACK_RELEASES;
  }
}

export function getHelperReleases(): Promise<HelperRelease[]> {
  cachedHelperReleases ??= fetchHelperReleases();
  return cachedHelperReleases;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
