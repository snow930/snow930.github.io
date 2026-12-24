const REPOSITORY_URL = 'https://github.com/snow930/SnowMod-X99BIOS';

const RECOMMENDED_DIRS = new Set([
  'Huananzhi-X99-TF-V3.0',
  'Huananzhi-X99-AD3',
  'Huananzhi-X99-QD4',
  'Huananzhi-X99-QD4-V1.0',
  'Jingyue-X99M-PLUS-D3-V4.1',
  'Jingyue-X99-TI-D3-PLUS-TI-D4-PLUS',
  'Angxun-X99-XD3',
  'Angxun-X99-DD31-V1.1',
  'HSGM-X99-PF7',
]);

const DUAL_SOCKET_DIRS = new Set([
  'Jingyue-X99-8D3-2.5G',
  'Angxun-X99-DD31-V1.1',
  'Angxun-X99-DD41-V1.0',
  'Jingsha-X99-8D3',
  // 华南金牌 X99-F8D 系列为双路主板（型号里也带“双路”，此前漏收导致页面显示“单路”）
  'Huananzhi-X99-F8D-V2.0',
  'Huananzhi-X99-F8D-PLUS-V1.3',
  // 2026-12-16 新增批次：型号/README 明确标注“双路”的 F8D PLUS V1.2、T8D V2.4 与 8D4/2.5G V1.41
  'Huananzhi-X99-F8D-PLUS-V1.2',
  'Huananzhi-X99-T8D-V2.4',
  'Jingyue-X99-8D4-2.5G-V1.41',
  // 2026-12-19 新增批次：昂迅 X99-2D3 V1.0 为双路 C612 主板
  'Angxun-X99-2D3',
  'Angxun-X99-2D3-V1.0',
]);

const EIGHT_MB_ONLY_DIRS = new Set(['Kingbox-X99-Ultra-D4', 'Kingbox-X99-Ultra-D3', 'Kingbox-X99-D3']);

function slugify(dir) {
  return dir.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function cleanInline(value = '') {
  return value
    .replace(/\[([^\]]+)\]\[[^\]]+\]/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<br\s*\/?\s*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/gi, '&')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// 已逐款核对的内存类型例外（上游 README 不逐款标注内存类型，纯型号正则不可靠）。
// - 华南金牌 X99-TF / X99-TF V6.0、火神革命 X99-PF7：4×DDR3 + 4×DDR4（不可混插，官网规格）
// - 华南金牌 X99-T8 V2.0 / V6.0：8×DDR3（官网规格）；昂迅 X99-P3 V5.23 / X99-A3 V1.2：DDR3（官网/RetroWeb）
// - 科脑 X99-D3M4：DDR3（D4M4 才是 DDR4 版）；火神革命 X99-YF3：DDR3（商品规格 4×DDR3 RECC）
// - 精粤 X99-TI D3 PLUS / TI D4 PLUS 共用一套固件：DDR3/DDR4
const MEMORY_TYPE_OVERRIDES = new Map([
  ['Huananzhi-X99-TF-V3.0', 'DDR3/DDR4'],
  ['Huananzhi-X99-TF-V6.0', 'DDR3/DDR4'],
  ['HSGM-X99-PF7', 'DDR3/DDR4'],
  ['Jingyue-X99-TI-D3-PLUS-TI-D4-PLUS', 'DDR3/DDR4'],
  ['Huananzhi-X99-T8-V6.0', 'DDR3'],
  ['Huananzhi-X99-T8-V2.0', 'DDR3'],
  ['Angxun-X99-P3', 'DDR3'],
  ['Angxun-X99-A3-V1.2', 'DDR3'],
  ['Koenao-X99-D3M4', 'DDR3'],
  ['HSGM-X99-YF3', 'DDR3'],
  // 2026-12-16 新增批次（README 正文标注）：4MT PLUS V1.0 为 DDR3；TF V1.0 与 X99M PLUS V1.0 为 DDR3/DDR4 双兼容插槽
  ['Huananzhi-X99-4MT-PLUS-V1.0', 'DDR3'],
  ['Huananzhi-X99-TF-V1.0', 'DDR3/DDR4'],
  ['Jingyue-X99M-PLUS-V1.0', 'DDR3/DDR4'],
  // 巨械师 X99-K9-D3 的型号含 K9，会被上面的 X99-K9 规则误判为 DDR4；README 明确为 DDR3
  ['Juxieshi-X99-K9-D3', 'DDR3'],
  // 2026-12-19 新增批次：TF V7.0 为 DDR3/DDR4 双槽兼容；CH8 V3.0 为 DDR4
  ['Huananzhi-X99-TF-V7.0', 'DDR3/DDR4'],
  ['Huananzhi-X99-CH8-V3.0', 'DDR4'],
  // 2026-12-22 同步修复：补齐新增主板的精确内存类型映射
  ['Jingyue-X99I-SERVER', 'DDR3/DDR4'],
  ['Jingyue-X99-GAMING9', 'DDR3/DDR4'],
  ['HSGM-X99-PF4', 'DDR4'],
  ['Juxieshi-X99-MR9D-PLUS-V2.1', 'DDR4'],
  ['Koenao-X99Z-V102', 'DDR4'],
  ['Koenao-X99-KLX99115', 'DDR3/DDR4'],
  ['EVGA-X99-FTW-K', 'DDR4'],
  ['ASRock-X99-Extreme3', 'DDR4'],
]);

function inferMemoryType(dir, model, details) {
  const override = MEMORY_TYPE_OVERRIDES.get(dir);
  if (override) return override;
  const source = `${dir} ${model}`;
  if (/DDR3\s*\/\s*DDR4|DDR4\s*\/\s*DDR3/i.test(`${source}\n${details}`)) return 'DDR3/DDR4';
  if (/(?:^|[- ])D4|DD41|CD4|QD4|D4M4|Ultra-D4|F-X9D|X99-K9|X99-F8|XD4|PF4|CF4|MR9D/i.test(source)) return 'DDR4';
  if (/D3|DD31|XD3|2D3|8D3|AD3|BD3|P8D3|D8I|DM3|EV3|D3MAX|X99E3/i.test(source)) return 'DDR3';
  if (/Jingsha-X99-V1\.0/i.test(dir) || /DDR3/i.test(details)) return 'DDR3';
  if (/DDR4/i.test(details)) return 'DDR4';
  console.warn(`[snowmod-parser] 无法精确推断内存类型，默认归类为 DDR3/DDR4：${dir}`);
  return 'DDR3/DDR4';
}

function extractFid(subtitle, details) {
  const explicit = details.match(/\$FID\s*[=:：]\s*([A-Z0-9-]+)/i);
  if (explicit) return explicit[1].toUpperCase();
  const combined = `${subtitle}\n${details}`;
  const code = combined.match(
    /(?<![A-Z0-9])(G3X9\d+|KLX9\d+|H81X9\d+|A9EV\d+|XP8D3\d+|FX9D\d+|AGX\d+|C612[A-Z0-9]{3,}|99[A-Z0-9]{4,}|JX9[A-Z0-9]{4,}|GHX9\d+|9D3M[A-Z0-9]{3,}|HN\d{6,}|J\d{6,}|FLX\d{5,}|G\d{3}[A-Z]\d{3}|X9[A-Z0-9-]*\d{3,}[A-Z0-9-]*|DU\d{6}|1ASUX\d+|A\d{4})(?![A-Z0-9-])/i
  );
  return code ? code[1].toUpperCase() : '';
}

function buildWarning(dir, status, only8MB) {
  const warnings = [];
  if (
    dir === 'Huananzhi-X99-TF-V3.0' ||
    dir === 'Huananzhi-X99-TF-V6.0' ||
    dir === 'Huananzhi-X99-TF-V7.0' ||
    dir === 'Huananzhi-X99-T8-V6.0'
  ) {
    warnings.push('华南 X99-TF V1/V2/V3 与 V6.0/V7.0 硬件设计不同，严禁互刷；请按 PCB 版本选择专用方案。');
  }
  if (dir === 'Huananzhi-X99-AD3' || dir === 'Huananzhi-X99-AD3-V3.0') {
    warnings.push('X99-AD3 V1/V2（10 相供电）与 V3.0（6 相供电）不可互刷，请核对 PCB 版本与供电规格。');
  }
  if (only8MB) {
    warnings.push('本方案仅提供 8MB 纯 BIOS 区，无 16MB 整片 ROM；请仅使用 *_BIOS_ONLY.bat。');
  }
  if (status === 'untested') {
    warnings.push('尚未在实机完整验证；刷前请备份原厂固件，并建议备好 CH341A 编程器。');
  }
  return warnings.join(' ');
}

function parseReferences(markdown) {
  const references = new Map();
  const pattern = /^\[([^\]]+)\]:\s+(https:\/\/github\.com\/snow930\/SnowMod-X99BIOS\/releases\/download\/\S+)\s*$/gm;
  for (const match of markdown.matchAll(pattern)) references.set(match[1], match[2]);
  return references;
}

function parseDetails(markdown) {
  const details = new Map();
  const headerPattern = /^\*\*(?:⭐\s*)?([^*]+)\*\*.*?\[`([^/`]+)\/`\].*$/gm;
  const headers = [...markdown.matchAll(headerPattern)];
  headers.forEach((header, index) => {
    const bodyStart = (header.index ?? 0) + header[0].length;
    const bodyEnd = index + 1 < headers.length ? headers[index + 1].index ?? markdown.length : markdown.indexOf('</details>', bodyStart);
    const body = markdown.slice(bodyStart, bodyEnd < 0 ? markdown.length : bodyEnd).trim();
    const dir = header[2];
    const getLine = (label) => {
      const match = body.match(new RegExp(`^- ${label}[：:]\\s*(.+)$`, 'm'));
      return match ? cleanInline(match[1]) : '';
    };
    const imageMatch = header[0].match(/镜像\s+(.+)$/);
    details.set(dir, {
      body,
      header: header[0],
      imagesText: imageMatch ? cleanInline(imageMatch[1]) : '',
      baseBios: getLine('基底'),
      rebarDetail: getLine('ReBAR'),
      highlights: getLine('亮点') || getLine('状态'),
    });
  });
  return details;
}

function parseKitUrl(kitCell, references) {
  const htmlLink = kitCell.match(/<a\s+href="([^"]+)"[^>]*>[\s\S]*?刷写套件[\s\S]*?<\/a>/i)?.[1];
  if (htmlLink) return resolveKitUrl(htmlLink);
  const kitReference = kitCell.match(/\[刷写套件\]\[([^\]]+)\]/)?.[1];
  if (kitReference) return references.get(kitReference);
  const fallbackLink = kitCell.match(/<a\s+href="([^"]+)"[^>]*>[\s\S]*?<\/a>/i)?.[1];
  if (fallbackLink) return resolveKitUrl(fallbackLink);
  return undefined;
}

function resolveKitUrl(rawUrl) {
  const cleaned = rawUrl.replace(/&amp;/gi, '&').trim();
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `${REPOSITORY_URL}/blob/main/${cleaned.replace(/^\.?\//, '')}`;
}

function buildBoardEntry({ brand, brandEn, model, subtitle, dir, rebarCell, statusCell, kitUrl, detailMap, references }) {
  // 新增主板可能只在支持列表中出现、尚未补写 <details> 详情块：
  // 此时以空详情继续解析（页面会展示通用占位说明），避免整份 README 解析失败。
  const detail = detailMap.get(dir) ?? {
    body: '',
    header: '',
    imagesText: '',
    baseBios: '',
    rebarDetail: '',
    highlights: '',
  };
  if (!kitUrl) throw new Error(`缺少刷写套件链接：${dir}`);

  const rom8mReference = detail.body.match(/8MB 镜像\]\[([^\]]+)\]/)?.[1];
  const rom16mReference = detail.body.match(/16MB 镜像\]\[([^\]]+)\]/)?.[1];
  const status = statusCell.includes('已实机验证')
    ? 'verified'
    : statusCell.includes('社区已实测')
      ? 'community'
      : 'untested';
  const statusLabel = status === 'verified' ? '已实机验证' : status === 'community' ? '社区已实测' : '未实机测试';
  const only8MB = EIGHT_MB_ONLY_DIRS.has(dir) || /仅\s*8\s*MB/i.test(subtitle);
  const rebarText = cleanInline(rebarCell);
  const rebarType = rebarText.includes('双版') || (rebarText.includes('原生') && rebarText.includes('ReBarDxe'))
    ? '双版'
    : rebarText.includes('ReBarDxe')
      ? 'ReBarDxe'
      : '原生';
  const cleanedSubtitle = cleanInline(subtitle);
  const detailContext = `${detail.header}\n${detail.body}\n${cleanedSubtitle}`;

  return {
    slug: slugify(dir),
    dir,
    brand,
    brandEn,
    model: cleanInline(model),
    subtitle: cleanedSubtitle,
    fid: extractFid(cleanedSubtitle, detailContext),
    memoryType: inferMemoryType(dir, cleanInline(model), detailContext),
    socketType: DUAL_SOCKET_DIRS.has(dir) || /双路/i.test(cleanedSubtitle) ? '双路' : '单路',
    rebarType,
    status,
    statusLabel,
    isRecommended: RECOMMENDED_DIRS.has(dir),
    only8MB,
    hasDefCompanion: true,
    warning: buildWarning(dir, status, only8MB),
    releaseTag: decodeURIComponent(kitUrl.match(/\/releases\/download\/([^/]+)\//)?.[1] ?? ''),
    kitUrl,
    rom8mUrl: rom8mReference ? references.get(rom8mReference) ?? null : null,
    rom16mUrl: only8MB ? null : rom16mReference ? references.get(rom16mReference) ?? null : null,
    readmeUrl: `${REPOSITORY_URL}/blob/main/${dir}/README.md`,
    treeUrl: `${REPOSITORY_URL}/tree/main/${dir}`,
    imagesText: detail.imagesText,
    baseBios: detail.baseBios,
    rebarDetail: detail.rebarDetail,
    highlights: detail.highlights,
  };
}

/** 将上游 README 的表格、详情区块和 Release 引用合并为完整固件目录。 */
export function parseSnowModReadme(markdown) {
  const tableSection = markdown.split('### 📋 支持主板一览')[1]?.split('<details>')[0];
  if (!tableSection) throw new Error('未找到“支持主板一览”表格');

  const references = parseReferences(markdown);
  const detailMap = parseDetails(markdown);
  const boards = [];
  let brand = '';
  let brandEn = '';

  const blockPattern = /^####\s+(.+?)(?:\s+\(([^)]+)\))?(?:（\d+）|\s*\(\d+\))?\s*$|<tbody[^>]*>([\s\S]*?)<\/tbody>|^\|(.+)\|\s*$/gm;
  for (const block of tableSection.matchAll(blockPattern)) {
    if (block[1]) {
      const rawBrand = block[1].trim();
      const rawBrandEn = block[2]?.trim();
      if (rawBrandEn) {
        brand = rawBrand;
        brandEn = rawBrandEn;
      } else if (rawBrand.includes('/')) {
        const [cn, en] = rawBrand.split('/').map((part) => part.trim());
        brand = cn;
        brandEn = en || cn;
      } else {
        brand = rawBrand;
        brandEn = rawBrand;
      }
      continue;
    }

    if (block[3] !== undefined) {
      if (!brand || !brandEn) throw new Error('缺少所属品牌：HTML 表格前未匹配到品牌标题');
      for (const rowMatch of block[3].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
        const cells = [...rowMatch[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) => cell[1].trim());
        if (cells.length < 4) continue;
        const [modelCell, rebarCell, statusCell, kitCell] = cells;
        const linkMatch = modelCell.match(/<a\s+href="([^"/]+)\/README\.md"[^>]*>([\s\S]*?)<\/a>/i);
        if (!linkMatch) continue;
        const [, dir, linkInner] = linkMatch;
        const strongMatch = linkInner.match(/<strong>([\s\S]*?)<\/strong>(?:\s*（([\s\S]*)）)?/i);
        const model = strongMatch ? strongMatch[1] : linkInner;
        const subtitle = strongMatch?.[2] ?? '';
        boards.push(
          buildBoardEntry({
            brand,
            brandEn,
            model,
            subtitle,
            dir,
            rebarCell,
            statusCell,
            kitUrl: parseKitUrl(kitCell, references),
            detailMap,
            references,
          })
        );
      }
      continue;
    }

    const trimmed = block[0].trim();
    if (/^\|\s*:?-/.test(trimmed) || trimmed.includes('主板型号与说明')) continue;
    const cells = trimmed.replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
    if (cells.length < 4) continue;

    const isSplitFormat = cells[0].includes('README.md');
    const isLegacyFormat = cells.length === 5 && cells[1].includes('README.md');
    if (!isSplitFormat && !isLegacyFormat) continue;

    if (isLegacyFormat && cells[0]) {
      const brandMatch = cells[0].match(/\*\*([^*]+)\*\*<br>\(([^)]+)\)/i);
      if (!brandMatch) throw new Error(`无法解析品牌：${cells[0]}`);
      brand = brandMatch[1];
      brandEn = brandMatch[2];
    }
    if (!brand || !brandEn) throw new Error(`缺少所属品牌：${trimmed}`);

    const modelCell = isSplitFormat ? cells[0] : cells[1];
    const rebarCell = isSplitFormat ? cells[1] : cells[2];
    const statusCell = isSplitFormat ? cells[2] : cells[3];
    const kitCell = isSplitFormat ? cells[3] : cells[4];

    const modelMatch = modelCell.match(/\[\*\*([^*]+)\*\*(?:（([^）]*)）)?\]\(([^/]+)\/README\.md\)/);
    if (!modelMatch) throw new Error(`无法解析主板行：${trimmed}`);
    const [, model, subtitle = '', dir] = modelMatch;

    boards.push(
      buildBoardEntry({
        brand,
        brandEn,
        model,
        subtitle,
        dir,
        rebarCell,
        statusCell,
        kitUrl: parseKitUrl(kitCell, references),
        detailMap,
        references,
      })
    );
  }

  if (boards.length === 0) throw new Error('未解析到任何主板方案');
  if (new Set(boards.map((board) => board.slug)).size !== boards.length) throw new Error('主板 slug 存在重复');
  if (new Set(boards.map((board) => board.brand)).size === 0) throw new Error('未解析到任何品牌');
  return boards;
}
