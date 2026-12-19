export interface MirrorNode {
  id: string;
  label: string;
  host: string;
  prefix: string;
  regionHint: string;
}

export type MirrorMode = 'auto' | 'official' | MirrorNode['id'];

export interface MirrorProbeEntry {
  ok: boolean;
  ms: number;
}

export interface MirrorCache {
  bestId: string;
  bestMs: number;
  checkedAt: number;
  results: Record<string, MirrorProbeEntry>;
}

export interface MirrorState {
  mode: MirrorMode;
  activeId: 'official' | string;
  activeHost: string;
  activeLabel: string;
  latencyMs: number | null;
  probing: boolean;
  fallbackToOfficial: boolean;
  cache: MirrorCache | null;
}

export const MIRROR_STORAGE_KEY = 'snowmod-mirror';
export const MIRROR_CACHE_KEY = 'snowmod-mirror-best-v1';
export const MIRROR_CACHE_TTL_MS = 10 * 60 * 1000;
const PROBE_TIMEOUT_MS = 4500;
const DEFAULT_PROBE_URL =
  'https://github.com/snow930/SnowMod-X99BIOS/releases/download/X99-CH8-V3.0/Huananzhi-X99-CH8-V3.0-flash-kit.zip';

/**
 * 2026-12-19 实测可用（真实 Release ZIP Range GET → HTTP 206 + PK 魔数 + CORS: *）。
 * ghfast.top 当时已连接重置不可用，已移除；gh.monlor.com 为独立域名，降低单点故障风险。
 */
export const CHINA_MIRRORS: readonly MirrorNode[] = [
  {
    id: 'gh-proxy-com',
    label: 'gh-proxy.com（主节点）',
    host: 'gh-proxy.com',
    prefix: 'https://gh-proxy.com/',
    regionHint: '默认主节点',
  },
  {
    id: 'edgeone',
    label: 'EdgeOne 节点',
    host: 'edgeone.gh-proxy.org',
    prefix: 'https://edgeone.gh-proxy.org/',
    regionHint: 'Tencent EdgeOne',
  },
  {
    id: 'cdn-gh-proxy',
    label: 'CDN 节点',
    host: 'cdn.gh-proxy.com',
    prefix: 'https://cdn.gh-proxy.com/',
    regionHint: '全球 CDN',
  },
  {
    id: 'hk-gh-proxy',
    label: '香港节点',
    host: 'hk.gh-proxy.com',
    prefix: 'https://hk.gh-proxy.com/',
    regionHint: 'HK 线路',
  },
  {
    id: 'gh-proxy-org',
    label: 'gh-proxy.org',
    host: 'gh-proxy.org',
    prefix: 'https://gh-proxy.org/',
    regionHint: '备用节点',
  },
  {
    id: 'gh-monlor',
    label: 'gh.monlor.com（独立节点）',
    host: 'gh.monlor.com',
    prefix: 'https://gh.monlor.com/',
    regionHint: '独立运营商',
  },
];

export const DEFAULT_MIRROR_ID = CHINA_MIRRORS[0].id;
const MIRROR_BY_ID = new Map(CHINA_MIRRORS.map((node) => [node.id, node]));

const ACCELERATABLE_PATTERN =
  /^https:\/\/(?:github\.com\/[^/]+\/[^/]+\/(?:releases\/download|archive)\/|raw\.githubusercontent\.com\/)/i;

export function isAcceleratableUrl(url: string): boolean {
  return ACCELERATABLE_PATTERN.test(url);
}

export function getMirrorById(id: string | null | undefined): MirrorNode | undefined {
  return id ? MIRROR_BY_ID.get(id) : undefined;
}

export function rewriteWithMirror(url: string, mirrorId: string): string {
  if (!url || mirrorId === 'official' || !isAcceleratableUrl(url)) return url;
  const node = getMirrorById(mirrorId) ?? CHINA_MIRRORS[0];
  return `${node.prefix}${url}`;
}

/** 供 Astro SSR 阶段使用：首次打开即默认指向已验证的国内主加速节点。 */
export function defaultAcceleratedUrl(url: string): string {
  return rewriteWithMirror(url, DEFAULT_MIRROR_ID);
}

function readStoredMode(): MirrorMode {
  try {
    const raw = localStorage.getItem(MIRROR_STORAGE_KEY);
    if (!raw || raw === 'auto' || raw === 'proxy') {
      // 旧版 'proxy' 对应已失效的 ghfast.top，无缝迁移至多节点自动择优。
      if (raw === 'proxy') localStorage.setItem(MIRROR_STORAGE_KEY, 'auto');
      return 'auto';
    }
    if (raw === 'official') return 'official';
    if (MIRROR_BY_ID.has(raw)) return raw;
  } catch {
    // 隐私模式禁用存储时默认走国内自动择优。
  }
  return 'auto';
}

function saveStoredMode(mode: MirrorMode): void {
  try {
    localStorage.setItem(MIRROR_STORAGE_KEY, mode);
  } catch {
    // 忽略存储异常。
  }
}

function readCache(): MirrorCache | null {
  try {
    const raw = localStorage.getItem(MIRROR_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MirrorCache;
    if (!parsed || typeof parsed.checkedAt !== 'number' || !MIRROR_BY_ID.has(parsed.bestId)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveCache(cache: MirrorCache): void {
  try {
    localStorage.setItem(MIRROR_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // 忽略存储异常。
  }
}

function isCacheFresh(cache: MirrorCache | null): cache is MirrorCache {
  return Boolean(cache && Date.now() - cache.checkedAt < MIRROR_CACHE_TTL_MS && MIRROR_BY_ID.has(cache.bestId));
}

let state: MirrorState = {
  mode: 'auto',
  activeId: DEFAULT_MIRROR_ID,
  activeHost: CHINA_MIRRORS[0].host,
  activeLabel: CHINA_MIRRORS[0].label,
  latencyMs: null,
  probing: false,
  fallbackToOfficial: false,
  cache: null,
};

let controllerInitialized = false;
let probeRunId = 0;

function pickProbeUrl(): string {
  const links = document.querySelectorAll<HTMLAnchorElement>('[data-gh-url]');
  for (const link of links) {
    const url = link.dataset.ghUrl || '';
    if (/\/releases\/download\/.*\.zip$/i.test(url)) return url;
  }
  return DEFAULT_PROBE_URL;
}

function syncLinks(): void {
  document.querySelectorAll<HTMLAnchorElement>('[data-gh-url]').forEach((link) => {
    const officialUrl = link.dataset.ghUrl;
    if (!officialUrl) return;
    link.href = rewriteWithMirror(officialUrl, state.activeId);
  });
}

function formatNodeOptionLabel(node: MirrorNode, cache: MirrorCache | null): string {
  const entry = cache?.results?.[node.id];
  if (!entry) return node.label;
  return entry.ok ? `${node.label} · ${entry.ms}ms` : `${node.label}（暂不可用）`;
}

function syncUi(): void {
  const isOfficial = state.mode === 'official';
  const isAuto = state.mode === 'auto';

  document.querySelectorAll<HTMLElement>('[data-mirror-root]').forEach((root) => {
    root.querySelectorAll<HTMLButtonElement>('[data-mirror-choice]').forEach((button) => {
      const choice = button.dataset.mirrorChoice;
      const active = choice === 'official' ? isOfficial : !isOfficial;
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('bg-[var(--bg-surface)]', active);
      button.classList.toggle('text-[var(--accent-cyan)]', active);
      button.classList.toggle('shadow-sm', active);
      button.classList.toggle('text-[var(--text-secondary)]', !active);
    });

    const select = root.querySelector<HTMLSelectElement>('[data-mirror-select]');
    if (select) {
      for (const option of Array.from(select.options)) {
        const node = getMirrorById(option.value);
        if (node) option.textContent = formatNodeOptionLabel(node, state.cache);
      }
      select.value = state.mode;
    }

    const retest = root.querySelector<HTMLButtonElement>('[data-mirror-retest]');
    if (retest) {
      retest.disabled = state.probing;
      retest.textContent = state.probing ? '测速中…' : '重测';
    }

    const status = root.querySelector<HTMLElement>('[data-mirror-status]');
    if (status) {
      if (state.probing) {
        status.textContent = `正在测速择优（临时使用 ${state.activeHost}）…`;
      } else if (isOfficial) {
        status.textContent = 'GitHub 官方直链';
      } else if (state.fallbackToOfficial) {
        status.textContent = '国内节点暂不可达，已回退 GitHub 官方直链';
      } else if (isAuto) {
        const rtt = state.latencyMs !== null ? ` · ${state.latencyMs}ms` : '';
        status.textContent = `已自动优选：${state.activeHost}${rtt}`;
      } else {
        const rtt = state.latencyMs !== null ? ` · ${state.latencyMs}ms` : '';
        status.textContent = `手动节点：${state.activeHost}${rtt}`;
      }
    }
  });

  document.dispatchEvent(new CustomEvent<MirrorState>('snowmod:mirror', { detail: { ...state } }));
}

function applyActive(id: 'official' | string, latencyMs: number | null, fallbackToOfficial = false): void {
  if (id === 'official') {
    state.activeId = 'official';
    state.activeHost = 'github.com';
    state.activeLabel = 'GitHub 官方直链';
    state.latencyMs = null;
    state.fallbackToOfficial = fallbackToOfficial;
  } else {
    const node = getMirrorById(id) ?? CHINA_MIRRORS[0];
    state.activeId = node.id;
    state.activeHost = node.host;
    state.activeLabel = node.label;
    state.latencyMs = latencyMs;
    state.fallbackToOfficial = false;
  }
  syncLinks();
  syncUi();
}

async function probeOne(node: MirrorNode, probeUrl: string, externalSignal: AbortSignal): Promise<MirrorProbeEntry> {
  const isZip = /\.zip$/i.test(probeUrl);
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  externalSignal.addEventListener('abort', onAbort, { once: true });
  const timer = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  const t0 = performance.now();

  try {
    const res = await fetch(`${node.prefix}${probeUrl}`, {
      method: 'GET',
      headers: { Range: 'bytes=0-3' },
      cache: 'no-store',
      mode: 'cors',
      credentials: 'omit',
      signal: controller.signal,
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if ((!res.ok && res.status !== 206) || contentType.includes('text/html')) {
      return { ok: false, ms: Math.round(performance.now() - t0) };
    }
    const buf = new Uint8Array(await res.arrayBuffer());
    const ms = Math.round(performance.now() - t0);
    if (isZip) {
      const hasPkMagic = buf.length >= 2 && buf[0] === 0x50 && buf[1] === 0x4b;
      return { ok: hasPkMagic, ms };
    }
    return { ok: buf.length > 0, ms };
  } catch {
    return { ok: false, ms: Math.round(performance.now() - t0) };
  } finally {
    window.clearTimeout(timer);
    externalSignal.removeEventListener('abort', onAbort);
  }
}

async function runProbe(options: { fullScan?: boolean } = {}): Promise<void> {
  const runId = ++probeRunId;
  const fullScan = Boolean(options.fullScan);
  const probeUrl = pickProbeUrl();
  const abortController = new AbortController();

  state.probing = true;
  state.fallbackToOfficial = false;
  syncUi();

  const results: Record<string, MirrorProbeEntry> = {};

  if (!fullScan) {
    // 首次自动择优：并发竞速，首个通过 PK 魔数校验的节点立即胜出并取消其余请求。
    let winner: { node: MirrorNode; entry: MirrorProbeEntry } | null = null;
    try {
      winner = await Promise.any(
        CHINA_MIRRORS.map(async (node) => {
          const entry = await probeOne(node, probeUrl, abortController.signal);
          if (!abortController.signal.aborted) results[node.id] = entry;
          if (!entry.ok) throw new Error(`${node.id} unavailable`);
          return { node, entry };
        })
      );
      abortController.abort();
    } catch {
      winner = null;
    }

    if (runId !== probeRunId) return;
    state.probing = false;

    if (winner) {
      const cache: MirrorCache = {
        bestId: winner.node.id,
        bestMs: winner.entry.ms,
        checkedAt: Date.now(),
        results: { ...(state.cache?.results ?? {}), ...results },
      };
      state.cache = cache;
      saveCache(cache);
      if (state.mode === 'auto') applyActive(winner.node.id, winner.entry.ms);
      else syncUi();
    } else if (state.mode === 'auto') {
      applyActive('official', null, true);
    } else {
      syncUi();
    }
    return;
  }

  // 用户手动点「重测」：等待所有节点返回 4 字节测速结果，更新下拉菜单延迟展示并切换到最快可用节点。
  const settled = await Promise.all(
    CHINA_MIRRORS.map(async (node) => ({
      node,
      entry: await probeOne(node, probeUrl, abortController.signal),
    }))
  );
  if (runId !== probeRunId) return;

  for (const item of settled) results[item.node.id] = item.entry;
  const available = settled.filter((item) => item.entry.ok).sort((a, b) => a.entry.ms - b.entry.ms);
  state.probing = false;

  if (available.length > 0) {
    const best = available[0];
    const cache: MirrorCache = {
      bestId: best.node.id,
      bestMs: best.entry.ms,
      checkedAt: Date.now(),
      results,
    };
    state.cache = cache;
    saveCache(cache);
    if (state.mode === 'auto') {
      applyActive(best.node.id, best.entry.ms);
    } else {
      const currentEntry = results[state.activeId];
      applyActive(state.activeId, currentEntry?.ok ? currentEntry.ms : null);
    }
  } else {
    state.cache = {
      bestId: DEFAULT_MIRROR_ID,
      bestMs: 0,
      checkedAt: 0,
      results,
    };
    if (state.mode === 'auto') applyActive('official', null, true);
    else syncUi();
  }
}

export function setMirrorMode(mode: MirrorMode, options: { reprobeIfAuto?: boolean } = {}): void {
  state.mode = mode;
  saveStoredMode(mode);

  if (mode === 'official') {
    probeRunId += 1;
    state.probing = false;
    applyActive('official', null);
    return;
  }

  if (mode === 'auto') {
    if (isCacheFresh(state.cache) && !options.reprobeIfAuto) {
      applyActive(state.cache.bestId, state.cache.bestMs);
      return;
    }
    applyActive(state.cache?.bestId ?? DEFAULT_MIRROR_ID, state.cache?.bestMs ?? null);
    void runProbe({ fullScan: false });
    return;
  }

  probeRunId += 1;
  state.probing = false;
  const entry = state.cache?.results?.[mode];
  applyActive(mode, entry?.ok ? entry.ms : null);
}

export function resolveDownloadUrl(officialUrl: string): string {
  return rewriteWithMirror(officialUrl, state.activeId);
}

export function getMirrorState(): MirrorState {
  return { ...state };
}

export function initMirrorControls(): void {
  if (typeof window === 'undefined') return;
  if (controllerInitialized) {
    syncLinks();
    syncUi();
    return;
  }
  controllerInitialized = true;

  state.cache = readCache();
  state.mode = readStoredMode();

  document.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (!target) return;

    const choiceBtn = target.closest<HTMLButtonElement>('[data-mirror-choice]');
    if (choiceBtn) {
      const choice = choiceBtn.dataset.mirrorChoice;
      if (choice === 'official') setMirrorMode('official');
      else setMirrorMode('auto');
      return;
    }

    const retestBtn = target.closest<HTMLButtonElement>('[data-mirror-retest]');
    if (retestBtn) {
      if (state.mode === 'official') {
        state.mode = 'auto';
        saveStoredMode('auto');
      }
      void runProbe({ fullScan: true });
    }
  });

  document.addEventListener('change', (event) => {
    const select = (event.target as Element | null)?.closest<HTMLSelectElement>('[data-mirror-select]');
    if (!select) return;
    const value = select.value;
    if (value === 'auto' || value === 'official' || MIRROR_BY_ID.has(value)) {
      setMirrorMode(value as MirrorMode);
    }
  });

  if (state.mode === 'official') {
    applyActive('official', null);
  } else if (state.mode === 'auto') {
    if (isCacheFresh(state.cache)) {
      applyActive(state.cache.bestId, state.cache.bestMs);
    } else {
      applyActive(state.cache?.bestId ?? DEFAULT_MIRROR_ID, state.cache?.bestMs ?? null);
      void runProbe({ fullScan: false });
    }
  } else {
    const entry = state.cache?.results?.[state.mode];
    applyActive(state.mode, entry?.ok ? entry.ms : null);
  }
}
