import { KIND_CODE, ROWID_BASE, type Kind, type Summary } from './types.ts';

export const PAGE_SIZE = 20;
export const MIN_QUERY_LENGTH = 2;

export interface Group {
	key: string;
	label: string;
	kinds: Kind[];
	/**
	 * ID shortcut, same rules as the old API routes. `exclusive` lookups return
	 * only that record (or nothing); repairs fall through to a text search when
	 * the record doesn't exist.
	 */
	shortcut: (q: string) => { kind: Kind; id: number; exclusive: boolean } | null;
}

const idMatch = (re: RegExp, q: string) => {
	const m = re.exec(q);
	return m ? Number(m[1]) : null;
};

export const GROUPS: Group[] = [
	{
		key: 'customers',
		label: 'Clientes',
		kinds: ['customer'],
		shortcut: (q) => {
			const id = idMatch(/^c(\d+)$/i, q);
			return id === null ? null : { kind: 'customer', id, exclusive: true };
		}
	},
	{
		key: 'interventions',
		label: 'Averías',
		kinds: ['intervention'],
		shortcut: (q) => {
			const id = idMatch(/^v(\d+)$/i, q);
			return id === null ? null : { kind: 'intervention', id, exclusive: true };
		}
	},
	{
		key: 'repairs',
		label: 'Reparaciones',
		kinds: ['ath', 'idegis', 'zodiac'],
		shortcut: (q) => {
			const m = /^([axz])(\d+)$/i.exec(q);
			if (!m) return null;
			const kind = ({ a: 'ath', x: 'idegis', z: 'zodiac' } as const)[m[1].toLowerCase() as 'a' | 'x' | 'z'];
			return { kind, id: Number(m[2]), exclusive: false };
		}
	},
	{
		key: 'quotes',
		label: 'Presupuestos',
		kinds: ['quote'],
		shortcut: (q) => {
			const id = idMatch(/^pm\d{2}-(\d+)$/i, q) ?? idMatch(/^p(\d+)$/i, q);
			return id === null ? null : { kind: 'quote', id, exclusive: true };
		}
	},
	{
		key: 'engine-repairs',
		label: 'Reparaciones de motor',
		kinds: ['engine'],
		shortcut: (q) => {
			const id = idMatch(/^e(\d+)$/i, q);
			return id === null ? null : { kind: 'engine', id, exclusive: true };
		}
	}
];

export const rowid = (kind: Kind, id: number) => KIND_CODE[kind] * ROWID_BASE + id;
const isValidId = (id: number) => Number.isSafeInteger(id) && id > 0 && id < ROWID_BASE;

/** rowid range covering all kinds of a group (codes are contiguous). */
function range(group: Group): [number, number] {
	const codes = group.kinds.map((k) => KIND_CODE[k]);
	return [Math.min(...codes) * ROWID_BASE, (Math.max(...codes) + 1) * ROWID_BASE - 1];
}

export interface Hit {
	kind: Kind;
	id: number;
	summary: Summary;
}

export interface SearchResult {
	query: string;
	error?: string;
	counts: Record<string, number>;
	group: Group;
	page: number;
	totalPages: number;
	hits: Hit[];
}

/**
 * Case-insensitive substring search over the fields the old app searched
 * (see scripts/build-db.ts → `search` column).
 *  - >= 3 chars: trigram FTS5 phrase query (index-backed substring match)
 *  - 2 chars: trigrams can't match, so fall back to a scan with instr()
 */
function textSql(q: string) {
	if (q.length >= 3) {
		const match = `"${q.replace(/"/g, '""')}"`;
		return {
			param: match,
			counts: `SELECT rowid / ${ROWID_BASE} AS code, count(*) AS c FROM docs_fts WHERE docs_fts MATCH ?1 GROUP BY code`,
			page: `SELECT d.n, d.kind, d.summary FROM docs_fts f JOIN docs d ON d.n = f.rowid
				WHERE docs_fts MATCH ?1 AND f.rowid BETWEEN ?2 AND ?3
				ORDER BY d.sort DESC, d.kind ASC, d.n DESC LIMIT ?4 OFFSET ?5`
		};
	}
	return {
		param: q,
		counts: `SELECT n / ${ROWID_BASE} AS code, count(*) AS c FROM docs WHERE instr(search, ?1) > 0 GROUP BY code`,
		page: `SELECT n, kind, summary FROM docs
			WHERE instr(search, ?1) > 0 AND n BETWEEN ?2 AND ?3
			ORDER BY sort DESC, kind ASC, n DESC LIMIT ?4 OFFSET ?5`
	};
}

type Row = { n: number; kind: Kind; summary: string };
const toHit = (r: Row): Hit => ({ kind: r.kind, id: r.n % ROWID_BASE, summary: JSON.parse(r.summary) });

export async function search(db: D1Database, rawQuery: string, groupKey?: string, rawPage?: number): Promise<SearchResult> {
	const query = rawQuery.trim();
	const requested = GROUPS.find((g) => g.key === groupKey);
	const empty = { query, counts: {}, group: requested ?? GROUPS[0], page: 1, totalPages: 0, hits: [] };
	if (query.length < MIN_QUERY_LENGTH) {
		return { ...empty, error: `La búsqueda debe tener al menos ${MIN_QUERY_LENGTH} caracteres` };
	}

	const q = query.toLowerCase();
	const text = textSql(q);

	// ID shortcuts that point at a valid id
	const shortcuts = new Map(
		GROUPS.map((g) => [g.key, g.shortcut(query)] as const).filter(
			(e): e is [string, NonNullable<ReturnType<Group['shortcut']>>] => e[1] !== null && isValidId(e[1].id)
		)
	);
	// Invalid ids (e.g. "c0") still make exclusive groups return nothing.
	const exclusiveGroups = new Set(GROUPS.filter((g) => g.shortcut(query)?.exclusive).map((g) => g.key));

	const shortcutRowids = [...shortcuts.values()].map((s) => rowid(s.kind, s.id));
	const [countRes, shortcutRes] = await db.batch<{ code: number; c: number } & Row>([
		db.prepare(text.counts).bind(text.param),
		shortcutRowids.length
			? db
					.prepare(`SELECT n, kind, summary FROM docs WHERE n IN (${shortcutRowids.map(() => '?').join(',')})`)
					.bind(...shortcutRowids)
			: db.prepare('SELECT n, kind, summary FROM docs WHERE 0')
	]);

	const textCounts = new Map<number, number>(countRes.results.map((r) => [r.code, r.c]));
	const found = new Map<number, Row>(shortcutRes.results.map((r) => [r.n, r]));

	const counts: Record<string, number> = {};
	const shortcutHit: Record<string, Row | undefined> = {};
	for (const g of GROUPS) {
		const s = shortcuts.get(g.key);
		const hit = s ? found.get(rowid(s.kind, s.id)) : undefined;
		if (hit || exclusiveGroups.has(g.key)) {
			shortcutHit[g.key] = hit;
			counts[g.key] = hit ? 1 : 0;
		} else {
			counts[g.key] = g.kinds.reduce((sum, k) => sum + (textCounts.get(KIND_CODE[k]) ?? 0), 0);
		}
	}

	const group = requested ?? GROUPS.find((g) => counts[g.key] > 0) ?? GROUPS[0];
	const total = counts[group.key];
	const totalPages = Math.ceil(total / PAGE_SIZE);
	const page = Math.min(Math.max(1, Math.floor(rawPage || 1)), Math.max(1, totalPages));

	let hits: Hit[] = [];
	if (group.key in shortcutHit) {
		const hit = shortcutHit[group.key];
		hits = hit ? [toHit(hit)] : [];
	} else if (total > 0) {
		const [lo, hi] = range(group);
		const res = await db
			.prepare(text.page)
			.bind(text.param, lo, hi, PAGE_SIZE, (page - 1) * PAGE_SIZE)
			.all<Row>();
		hits = res.results.map(toHit);
	}

	return { query, counts, group, page, totalPages, hits };
}
