// ==================================================
// 📄 CSV 데이터 로더
//  - public/data/items.csv : 아이템 목록 (새 아이템은 여기에 한 줄 추가)
//  - public/data/ships.csv : 함선 목록 (materials 열에 "아이템id:개수"를 공백으로 구분)
//  - 두 파일 모두 첫 줄은 헤더, 빈 줄과 '#'으로 시작하는 줄은 무시
// ==================================================

const BASE = import.meta.env.BASE_URL;

// CSV 텍스트 → 헤더 이름을 키로 갖는 객체 배열
function parseCsv(text) {
  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('#'));
  if (lines.length === 0) return [];

  const header = lines[0].split(',').map(h => h.trim());
  return lines.slice(1).map((line, i) => {
    const cols = line.split(',').map(c => c.trim());
    // 뒤쪽 빈 열은 생략해도 되므로, 열이 헤더보다 "많을" 때만 경고
    if (cols.length > header.length) {
      console.warn(`[CSV] ${i + 2}번째 줄: 열 개수가 ${cols.length}개입니다 (헤더는 ${header.length}개). 쉼표를 확인하세요 →`, line);
    }
    return Object.fromEntries(header.map((h, idx) => [h, cols[idx] ?? '']));
  });
}

// "blueprint:2 report:1" → { blueprint: 2, report: 1 }
function parseMaterials(text, shipId, itemIds) {
  const materials = {};
  for (const token of text.split(/[\s;]+/).filter(Boolean)) {
    const [key, count] = token.split(':');
    const n = Number(count);
    if (!key || !Number.isFinite(n)) {
      console.warn(`[ships.csv] ${shipId}: 재료 형식이 잘못됐습니다 → "${token}" (예: blueprint:2)`);
      continue;
    }
    if (!itemIds.has(key)) {
      console.warn(`[ships.csv] ${shipId}: items.csv에 없는 아이템입니다 → "${key}"`);
    }
    if (n > 0) materials[key] = (materials[key] || 0) + n;
  }
  return materials;
}

async function fetchText(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`${path} 로드 실패 (${res.status})`);
  return res.text();
}

export async function loadData() {
  const [itemsText, shipsText] = await Promise.all([
    fetchText('data/items.csv'),
    fetchText('data/ships.csv'),
  ]);

  const items = parseCsv(itemsText)
    .filter(row => row.id)
    .map(row => ({
      id: row.id,
      icon: row.icon,
      names: { kr: row.kr, jp: row.jp, en: row.en },
      summary: row.summary || '', // 'always' | 'nonzero' | ''
      color: row.color || '#1f2937',
    }));
  const itemIds = new Set(items.map(it => it.id));

  const ships = parseCsv(shipsText)
    .filter(row => row.id)
    .map(row => ({
      id: row.id,
      names: { en: row.en, jp: row.jp, kr: row.kr },
      type: row.type,
      remodelLevel: Number(row.level) || 0,
      materials: parseMaterials(row.materials || '', row.id, itemIds),
    }));

  return { items, ships };
}

// 카드에 표시할 재료 목록 (items.csv 순서대로, 목록에 없는 아이템은 맨 뒤)
export function orderedMaterials(ship, items) {
  const known = items
    .filter(it => ship.materials[it.id] > 0)
    .map(it => ({ item: it, count: ship.materials[it.id] }));
  const unknown = Object.entries(ship.materials)
    .filter(([key]) => !items.some(it => it.id === key))
    .map(([key, count]) => ({ item: { id: key, icon: '', names: {} }, count }));
  return [...known, ...unknown];
}
