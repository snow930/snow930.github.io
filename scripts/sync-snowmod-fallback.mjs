import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSnowModReadme } from '../src/lib/snowmod-parser.mjs';

const LOCAL_README = 'G:/DOWNS/X99-BIOS/repo/README.md';
const REMOTE_README = 'https://raw.githubusercontent.com/snow930/SnowMod-X99BIOS/main/README.md';
const OUTPUT = path.resolve(process.cwd(), 'src/data/snowmod-fallback.json');

export async function syncSnowModFallback() {
  const local = process.argv.includes('--local');
  let markdown;
  if (local) {
    markdown = await readFile(LOCAL_README, 'utf8');
  } else {
    const response = await fetch(REMOTE_README, {
      headers: { 'User-Agent': 'snow930-snowmod-portal-sync' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`README 下载失败：HTTP ${response.status}`);
    markdown = await response.text();
  }

  const boards = parseSnowModReadme(markdown);
  await writeFile(OUTPUT, `${JSON.stringify(boards, null, 2)}\n`, 'utf8');
  const brands = new Set(boards.map((board) => board.brand));
  const missingFid = boards.filter((board) => !board.fid).map((board) => board.dir);
  console.log(`已生成 ${boards.length} 套方案 / ${brands.size} 个品牌：${path.relative(process.cwd(), OUTPUT)}`);
  console.log(`状态统计：实机 ${boards.filter((board) => board.status === 'verified').length}，社区 ${boards.filter((board) => board.status === 'community').length}，待实测 ${boards.filter((board) => board.status === 'untested').length}`);
  console.log(`无 $FID 的方案（属正常情况）：${missingFid.join('、') || '无'}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  syncSnowModFallback().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
