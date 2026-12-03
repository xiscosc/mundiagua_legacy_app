/**
 * Converts the legacy Postgres dump into D1 SQL: one JSON document per record
 * plus a trigram full-text index used for search.
 *
 *   node scripts/build-db.ts <dump.sql> [outDir]
 */
import { createReadStream, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import {
	KIND_CODE,
	ROWID_BASE,
	type Address,
	type CustomerDoc,
	type CustomerRef,
	type EngineDoc,
	type InterventionDoc,
	type Kind,
	type QuoteDoc,
	type QuoteLine,
	type QuoteRepairDoc,
	type QuoteRepairSummary,
	type RepairDoc,
	type RepairKind,
	type StatusLog,
	type Summary,
	type CustomerSummary,
	type InterventionSummary,
	type RepairSummary,
	type QuoteSummary,
	type EngineSummary,
	type UserRef,
	type UsersDoc
} from '../src/types.ts';
import { fullName, truncate } from '../src/format.ts';

const [dumpPath, outDir = 'build'] = process.argv.slice(2);
if (!dumpPath) {
	console.error('Usage: node scripts/build-db.ts <dump.sql> [outDir]');
	process.exit(1);
}

// ---------------------------------------------------------------------------
// 1. Read the COPY blocks we need
// ---------------------------------------------------------------------------

const TABLES = [
	'client_client',
	'client_address',
	'client_phone',
	'client_email',
	'core_user',
	'engine_enginerepair',
	'engine_enginerepairlog',
	'engine_enginestatus',
	'budget_budgetstandard',
	'budget_budgetlinestandard',
	'budget_budgetrepair',
	'budget_budgetlinerepair',
	'intervention_intervention',
	'intervention_interventionlog',
	'intervention_interventionmodification',
	'intervention_interventionstatus',
	'repair_repairstatus',
	'repair_athrepair',
	'repair_athrepairlog',
	'repair_idegisrepair',
	'repair_idegisrepairlog',
	'repair_zodiacrepair',
	'repair_zodiacrepairlog'
] as const;
type Table = (typeof TABLES)[number];
type Row = Record<string, string | null>;

// Never keep these columns in memory, let alone in the output.
const DROP_COLUMNS = new Set(['password', 'telegram_token', 'external_messaging_id']);

/** Decodes a field in Postgres COPY text format. */
function decodeCopyField(raw: string): string | null {
	if (raw === '\\N') return null;
	if (!raw.includes('\\')) return raw;
	return raw.replace(/\\(x[0-9a-fA-F]{1,2}|[0-7]{1,3}|.)/g, (_, s: string) => {
		switch (s[0]) {
			case 'b': return '\b';
			case 'f': return '\f';
			case 'n': return '\n';
			case 'r': return '\r';
			case 't': return '\t';
			case 'v': return '\v';
			case 'x': return String.fromCharCode(parseInt(s.slice(1), 16));
			default:
				return /^[0-7]+$/.test(s) ? String.fromCharCode(parseInt(s, 8)) : s;
		}
	});
}

async function readDump(path: string): Promise<Record<Table, Row[]>> {
	const wanted = new Set<string>(TABLES);
	const data = Object.fromEntries(TABLES.map((t) => [t, [] as Row[]])) as Record<Table, Row[]>;
	const rl = createInterface({ input: createReadStream(path, 'utf8'), crlfDelay: Infinity });
	let current: { rows: Row[]; cols: string[] } | null = null;
	for await (const line of rl) {
		if (current) {
			if (line === '\\.') {
				current = null;
				continue;
			}
			const fields = line.split('\t');
			const row: Row = {};
			current.cols.forEach((c, i) => {
				if (!DROP_COLUMNS.has(c)) row[c] = decodeCopyField(fields[i]);
			});
			current.rows.push(row);
			continue;
		}
		const m = /^COPY public\.(\w+) \((.+)\) FROM stdin;$/.exec(line);
		if (m && wanted.has(m[1])) {
			current = { rows: data[m[1] as Table], cols: m[2].split(', ').map((c) => c.replace(/"/g, '')) };
		}
	}
	for (const t of TABLES) if (data[t].length === 0) console.warn(`warning: no rows for ${t}`);
	return data;
}

// ---------------------------------------------------------------------------
// 2. Value helpers
// ---------------------------------------------------------------------------

const int = (v: string | null) => (v === null ? null : Number.parseInt(v, 10));
const bool = (v: string | null) => v === 't';
const str = (v: string | null) => v ?? '';

/** "2023-05-04 10:22:33.12+02" -> ISO 8601 UTC */
function ts(v: string | null): string {
	if (!v) throw new Error('missing timestamp');
	const iso = v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00');
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) throw new Error(`bad timestamp: ${v}`);
	return d.toISOString();
}

/** Exact decimal arithmetic with BigInt. Values are scaled to 2 decimals. */
function dec2(v: string | null): bigint {
	const s = (v ?? '0').trim();
	const neg = s.startsWith('-');
	const [i, f = ''] = s.replace(/^[-+]/, '').split('.');
	const scaled = BigInt(i || '0') * 100n + BigInt((f + '00').slice(0, 2));
	if (f.length > 2 && /[1-9]/.test(f.slice(2))) throw new Error(`more than 2 decimals: ${v}`);
	return neg ? -scaled : scaled;
}
/** Division rounding half away from zero (decimal.js ROUND_HALF_UP, used by the old API). */
function roundDiv(n: bigint, d: bigint): bigint {
	const neg = n < 0n;
	const a = neg ? -n : n;
	const q = (a * 2n + d) / (2n * d);
	return neg ? -q : q;
}
const fmt2 = (v: bigint) => {
	const neg = v < 0n;
	const a = neg ? -v : v;
	return `${neg ? '-' : ''}${a / 100n}.${(a % 100n).toString().padStart(2, '0')}`;
};
/** Like Decimal#toString(): "1.00" -> "1", "2.50" -> "2.5" */
const plainNumber = (v: string | null) => fmt2(dec2(v)).replace(/\.?0+$/, '') || '0';

/**
 * Same formulas as the old API (quoteService/quoteRepairService):
 *   lineTotal = round2(unit_price * quantity * (1 - discount/100))
 *   subtotal  = sum(lineTotal)
 *   taxAmount = round2(subtotal * tax/100)
 *   total     = round2(subtotal + subtotal * tax/100)
 */
function computeTotals(lines: Row[], tax: string | null) {
	const out: QuoteLine[] = [];
	let subtotal = 0n;
	for (const l of lines) {
		const exact = dec2(l.unit_price) * dec2(l.quantity) * (10000n - dec2(l.discount)); // scale 8
		const lineTotal = roundDiv(exact, 1_000_000n);
		subtotal += lineTotal;
		out.push({
			product: str(l.product),
			quantity: plainNumber(l.quantity),
			unit_price: fmt2(dec2(l.unit_price)),
			discount: plainNumber(l.discount),
			lineTotal: fmt2(lineTotal)
		});
	}
	const t = dec2(tax);
	return {
		lines: out,
		tax: plainNumber(tax),
		subtotal: fmt2(subtotal),
		taxAmount: fmt2(roundDiv(subtotal * t, 10_000n)),
		total: fmt2(roundDiv(subtotal * 10_000n + subtotal * t, 10_000n))
	};
}

function groupBy(rows: Row[], key: string): Map<number, Row[]> {
	const m = new Map<number, Row[]>();
	for (const r of rows) {
		const k = int(r[key]);
		if (k === null) continue;
		let list = m.get(k);
		if (!list) m.set(k, (list = []));
		list.push(r);
	}
	return m;
}
const byId = (rows: Row[]) => new Map(rows.map((r) => [int(r.id)!, r]));
const byDate = (a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date);
const byIdAsc = (a: Row, b: Row) => int(a.id)! - int(b.id)!;

// ---------------------------------------------------------------------------
// 3. Build documents
// ---------------------------------------------------------------------------

/**
 * Search text = the fields the old API searched for that entity, lowercased,
 * joined with a separator that can't be typed in the search box. A substring
 * match on this text is therefore equivalent to Prisma's
 * `OR: [{ field: { contains: q, mode: 'insensitive' } }, ...]`.
 */
const SEP = '\u001f';
const searchText = (fields: (string | null | undefined)[]) =>
	fields
		.filter((f): f is string => typeof f === 'string' && f.length > 0)
		.map((f) => f.toLowerCase())
		.join(SEP);

interface OutDoc {
	kind: Kind;
	id: number;
	sort: number;
	search: string | null;
	summary: Summary | null;
	data: unknown;
}

function build(db: Record<Table, Row[]>): OutDoc[] {
	const docs: OutDoc[] = [];

	const users = new Map<number, UserRef>(
		db.core_user.map((u) => [
			int(u.id)!,
			{ first_name: str(u.first_name), last_name: str(u.last_name), username: str(u.username), email: str(u.email) }
		])
	);
	const userName = (id: number | null) => (id === null ? '' : fullName(users.get(id)));
	/** user id if it exists (FK), else null */
	const user = (id: string | null) => (id !== null && users.has(int(id)!) ? int(id)! : null);
	const usedUsers = new Set<number>();
	const track = (id: number | null) => {
		if (id !== null) usedUsers.add(id);
		return id;
	};

	const phonesByClient = groupBy([...db.client_phone].sort(byIdAsc), 'client_id');
	const emailsByClient = groupBy([...db.client_email].sort(byIdAsc), 'client_id');
	const addressesByClient = groupBy([...db.client_address].sort(byIdAsc), 'client_id');
	const addressRows = byId(db.client_address);

	const toAddress = (a: Row): Address => ({
		id: int(a.id)!,
		alias: str(a.alias),
		address: str(a.address),
		latitude: a.latitude,
		longitude: a.longitude
	});

	const customers = new Map<number, CustomerRef>();
	for (const c of db.client_client) {
		const id = int(c.id)!;
		customers.set(id, {
			id,
			name: str(c.name),
			intern_code: c.intern_code,
			dni: c.dni,
			blocked: bool(c.blocked),
			phones: (phonesByClient.get(id) ?? []).map((p) => ({
				alias: str(p.alias),
				phone: str(p.phone),
				international_code: str(p.international_code)
			})),
			emails: (emailsByClient.get(id) ?? []).map((e) => ({ alias: str(e.alias), email: str(e.email) }))
		});
	}

	/** address + owning customer for a record's address_id */
	function addressAndCustomer(addressId: string | null) {
		const a = addressRows.get(int(addressId)!);
		if (!a) throw new Error(`address ${addressId} not found`);
		const customer = customers.get(int(a.client_id)!);
		if (!customer) throw new Error(`customer ${a.client_id} not found`);
		return { address: toAddress(a), customer };
	}

	/** Customer/address fields every non-customer search included in the old API. */
	const customerSearchFields = (address: Address, c: CustomerRef) => [
		c.name,
		c.dni,
		c.intern_code,
		address.address,
		address.alias,
		...c.phones.map((p) => p.phone),
		...c.emails.map((e) => e.email)
	];

	const customerSummaryFields = (c: CustomerRef) => ({ customer: c.name, customerCode: c.intern_code });

	// --- Customers --------------------------------------------------------
	for (const c of customers.values()) {
		const addresses = (addressesByClient.get(c.id) ?? []).map(toAddress);
		const doc: CustomerDoc = { ...c, addresses };
		docs.push({
			kind: 'customer',
			id: c.id,
			sort: c.id, // old API ordered customer search by id desc
			search: searchText([
				c.name,
				c.dni,
				...addresses.flatMap((a) => [a.address, a.alias]),
				...c.phones.flatMap((p) => [p.phone, p.alias]),
				...c.emails.flatMap((e) => [e.email, e.alias])
			]),
			summary: {
				name: c.name,
				blocked: c.blocked,
				intern_code: c.intern_code,
				dni: c.dni,
				phone: c.phones[0]?.phone ?? null,
				email: c.emails[0]?.email ?? null,
				address: addresses[0]?.address ?? null
			} satisfies CustomerSummary,
			data: doc
		});
	}

	// --- Interventions ----------------------------------------------------
	const interventionStatus = new Map(db.intervention_interventionstatus.map((s) => [int(s.id)!, str(s.name)]));
	const logsByIntervention = groupBy(db.intervention_interventionlog, 'intervention_id');
	const modsByIntervention = groupBy(db.intervention_interventionmodification, 'intervention_id');
	for (const r of db.intervention_intervention) {
		const id = int(r.id)!;
		const { address, customer } = addressAndCustomer(r.address_id);
		const status = interventionStatus.get(int(r.status_id)!) ?? '';
		const assignedTo = track(user(r.assigned_id));
		const createdBy = track(user(r.created_by_id));
		const doc: InterventionDoc = {
			id,
			date: ts(r.date),
			description: str(r.description),
			short_description: str(r.short_description),
			note: r.note,
			starred: bool(r.starred),
			status,
			address,
			customer,
			assignedTo,
			createdBy,
			logs: (logsByIntervention.get(id) ?? [])
				.map((l) => ({
					date: ts(l.date),
					status: interventionStatus.get(int(l.status_id)!) ?? '',
					createdBy: track(user(l.created_by_id)),
					assignedTo: track(user(l.assigned_id))
				}))
				.sort(byDate),
			modifications: (modsByIntervention.get(id) ?? [])
				.map((m) => ({ date: ts(m.date), note: m.note, createdBy: track(user(m.created_by_id)) }))
				.sort(byDate)
		};
		const userFields = (id: number | null) => {
			const u = id === null ? undefined : users.get(id);
			return u ? [u.first_name, u.last_name, u.username, u.email] : [];
		};
		docs.push({
			kind: 'intervention',
			id,
			sort: Date.parse(doc.date),
			search: searchText([
				doc.description,
				doc.short_description,
				doc.note,
				...customerSearchFields(address, customer),
				...userFields(assignedTo),
				...userFields(createdBy),
				status
			]),
			summary: {
				date: doc.date,
				status,
				assigned: assignedTo !== null ? userName(assignedTo) : null,
				...customerSummaryFields(customer),
				description: truncate(doc.description, 400)
			} satisfies InterventionSummary,
			data: doc
		});
	}

	// --- Repairs (ATH / Idegis / Zodiac) + their quotes ---------------------
	const repairStatus = new Map(db.repair_repairstatus.map((s) => [int(s.id)!, str(s.name)]));
	const quoteRepairLines = groupBy([...db.budget_budgetlinerepair].sort(byIdAsc), 'budget_id');
	const quoteRepairsByRepair: Record<RepairKind, Map<number, QuoteRepairSummary[]>> = {
		ath: new Map(),
		idegis: new Map(),
		zodiac: new Map()
	};

	for (const r of db.budget_budgetrepair) {
		const id = int(r.id)!;
		const { address, customer } = addressAndCustomer(r.address_id);
		const repair =
			r.ath_repair_id !== null
				? { kind: 'ath' as const, id: int(r.ath_repair_id)! }
				: r.idegis_repair_id !== null
					? { kind: 'idegis' as const, id: int(r.idegis_repair_id)! }
					: r.zodiac_repair_id !== null
						? { kind: 'zodiac' as const, id: int(r.zodiac_repair_id)! }
						: null;
		const totals = computeTotals(quoteRepairLines.get(id) ?? [], r.tax);
		const doc: QuoteRepairDoc = {
			id,
			date: ts(r.date),
			introduction: str(r.introduction),
			conditions: str(r.conditions),
			invalid: bool(r.invalid),
			address,
			customer,
			createdBy: track(user(r.created_by_id)),
			repair,
			...totals
		};
		docs.push({ kind: 'quote_repair', id, sort: Date.parse(doc.date), search: null, summary: null, data: doc });
		if (repair) {
			const list = quoteRepairsByRepair[repair.kind].get(repair.id) ?? [];
			list.push({
				id,
				date: doc.date,
				invalid: doc.invalid,
				lineCount: doc.lines.length,
				subtotal: doc.subtotal,
				total: doc.total,
				introduction: truncate(doc.introduction, 100),
				createdBy: doc.createdBy
			});
			quoteRepairsByRepair[repair.kind].set(repair.id, list);
		}
	}

	const repairSources: [RepairKind, Table, Table, string[]][] = [
		['ath', 'repair_athrepair', 'repair_athrepairlog', ['bypass', 'connector', 'transformer']],
		['idegis', 'repair_idegisrepair', 'repair_idegisrepairlog', ['ph', 'orp', 'electrode']],
		['zodiac', 'repair_zodiacrepair', 'repair_zodiacrepairlog', []]
	];
	for (const [kind, table, logTable, flagCols] of repairSources) {
		const logs = groupBy(db[logTable], 'repair_id');
		for (const r of db[table]) {
			const id = int(r.id)!;
			const { address, customer } = addressAndCustomer(r.address_id);
			const status = repairStatus.get(int(r.status_id)!) ?? '';
			const doc: RepairDoc = {
				kind,
				id,
				date: ts(r.date),
				online_id: r.online_id,
				model: r.model,
				year: r.year,
				serial_number: r.serial_number,
				notice_maker_number: r.notice_maker_number,
				description: str(r.description),
				intern_description: r.intern_description,
				warranty: bool(r.warranty),
				starred: bool(r.starred),
				flags: Object.fromEntries(flagCols.map((f) => [f, bool(r[f])])),
				status,
				address,
				customer,
				logs: (logs.get(id) ?? [])
					.map((l): StatusLog => ({ date: ts(l.date), status: repairStatus.get(int(l.status_id)!) ?? '' }))
					.sort(byDate),
				quoteRepairs: (quoteRepairsByRepair[kind].get(id) ?? []).sort((a, b) => b.date.localeCompare(a.date))
			};
			docs.push({
				kind,
				id,
				sort: Date.parse(doc.date),
				search: searchText([
					doc.description,
					doc.intern_description,
					doc.model,
					doc.year,
					doc.serial_number,
					doc.online_id,
					doc.notice_maker_number,
					...customerSearchFields(address, customer),
					status
				]),
				summary: {
					date: doc.date,
					status,
					model: doc.model,
					serial_number: doc.serial_number,
					...customerSummaryFields(customer),
					description: truncate(doc.description, 400)
				} satisfies RepairSummary,
				data: doc
			});
		}
	}

	// --- Quotes -----------------------------------------------------------
	const quoteLines = groupBy([...db.budget_budgetlinestandard].sort(byIdAsc), 'budget_id');
	for (const r of db.budget_budgetstandard) {
		const id = int(r.id)!;
		const { address, customer } = addressAndCustomer(r.address_id);
		const doc: QuoteDoc = {
			id,
			date: ts(r.date),
			introduction: str(r.introduction),
			conditions: str(r.conditions),
			invalid: bool(r.invalid),
			address,
			customer,
			createdBy: track(user(r.created_by_id)),
			...computeTotals(quoteLines.get(id) ?? [], r.tax)
		};
		docs.push({
			kind: 'quote',
			id,
			sort: Date.parse(doc.date),
			search: searchText([
				doc.introduction,
				doc.conditions,
				...doc.lines.map((l) => l.product),
				...customerSearchFields(address, customer)
			]),
			summary: {
				date: doc.date,
				invalid: doc.invalid,
				lineCount: doc.lines.length,
				subtotal: doc.subtotal,
				total: doc.total,
				createdBy: doc.createdBy !== null ? userName(doc.createdBy) : null,
				...customerSummaryFields(customer)
			} satisfies QuoteSummary,
			data: doc
		});
	}

	// --- Engine repairs ---------------------------------------------------
	const engineStatus = new Map(db.engine_enginestatus.map((s) => [int(s.id)!, s]));
	const engineLogs = groupBy(db.engine_enginerepairlog, 'repair_id');
	for (const r of db.engine_enginerepair) {
		const id = int(r.id)!;
		const { address, customer } = addressAndCustomer(r.address_id);
		const st = engineStatus.get(int(r.status_id)!);
		const doc: EngineDoc = {
			id,
			date: ts(r.date),
			model: r.model,
			year: r.year,
			serial_number: r.serial_number,
			description: str(r.description),
			technical_service: r.technical_service,
			intern_description: r.intern_description,
			online_id: r.online_id,
			status: str(st?.name ?? null),
			statusPercentage: int(st?.percentage ?? null) ?? 0,
			address,
			customer,
			logs: (engineLogs.get(id) ?? [])
				.map((l) => {
					const ls = engineStatus.get(int(l.status_id)!);
					return { date: ts(l.date), status: str(ls?.name ?? null), percentage: int(ls?.percentage ?? null) ?? 0 };
				})
				.sort(byDate)
		};
		docs.push({
			kind: 'engine',
			id,
			sort: Date.parse(doc.date),
			search: searchText([
				doc.model,
				doc.year,
				doc.serial_number,
				doc.description,
				doc.technical_service,
				doc.intern_description,
				doc.online_id,
				...customerSearchFields(address, customer),
				doc.status
			]),
			summary: {
				date: doc.date,
				status: doc.status,
				percentage: doc.statusPercentage,
				technical_service: doc.technical_service,
				model: doc.model,
				serial_number: doc.serial_number,
				...customerSummaryFields(customer)
			} satisfies EngineSummary,
			data: doc
		});
	}

	docs.push({
		kind: 'users',
		id: 1,
		sort: 0,
		search: null,
		summary: null,
		data: Object.fromEntries([...usedUsers].sort((a, b) => a - b).map((id) => [id, users.get(id)!])) satisfies UsersDoc
	});

	return docs;
}

// ---------------------------------------------------------------------------
// 4. Emit SQL for D1
// ---------------------------------------------------------------------------

const MAX_STATEMENT_BYTES = 90_000; // D1 limit is 100 KB per statement

const sqlString = (s: string) => `'${s.replace(/\u0000/g, '').replace(/'/g, "''")}'`;
const sqlValue = (v: string | number | null) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : sqlString(v));

function emit(docs: OutDoc[]): { docsSql: string; searchSql: string } {
	const out: string[] = [
		'DROP TABLE IF EXISTS docs_fts;',
		'DROP TABLE IF EXISTS docs;',
		// n = kind code * 100,000,000 + legacy id (see src/types.ts)
		'CREATE TABLE docs (n INTEGER PRIMARY KEY, kind TEXT NOT NULL, sort INTEGER NOT NULL, search TEXT, summary TEXT, data TEXT NOT NULL);',
		// External-content trigram index over docs.search: substring search without duplicating the text.
		"CREATE VIRTUAL TABLE docs_fts USING fts5(search, content='docs', content_rowid='n', tokenize='trigram', columnsize=0);"
	];

	let batch: string[] = [];
	let batchBytes = 0;
	let largest = 0;
	const flush = () => {
		if (batch.length) out.push(`INSERT INTO docs VALUES\n${batch.join(',\n')};`);
		batch = [];
		batchBytes = 0;
	};
	for (const d of docs) {
		const tuple = `(${[
			KIND_CODE[d.kind] * ROWID_BASE + d.id,
			sqlValue(d.kind),
			d.sort,
			sqlValue(d.search),
			sqlValue(d.summary ? JSON.stringify(d.summary) : null),
			sqlValue(JSON.stringify(d.data))
		].join(',')})`;
		const bytes = Buffer.byteLength(tuple);
		largest = Math.max(largest, bytes);
		if (bytes > MAX_STATEMENT_BYTES) throw new Error(`${d.kind} ${d.id} is ${bytes} bytes, too large for one D1 statement`);
		if (batchBytes + bytes > MAX_STATEMENT_BYTES) flush();
		batch.push(tuple);
		batchBytes += bytes + 2;
	}
	flush();
	console.log(`largest document: ${(largest / 1024).toFixed(1)} KB`);
	const search = [
		// 64 KB index pages instead of 4 KB: ~16x fewer rows written on import and read per search.
		"INSERT INTO docs_fts(docs_fts, rank) VALUES('pgsz', 64000);",
		"INSERT INTO docs_fts(docs_fts) VALUES('rebuild');",
		"INSERT INTO docs_fts(docs_fts) VALUES('optimize');"
	];
	return { docsSql: out.join('\n') + '\n', searchSql: search.join('\n') + '\n' };
}

// ---------------------------------------------------------------------------

const started = Date.now();
const db = await readDump(dumpPath);
const docs = build(db);
const { docsSql, searchSql } = emit(docs);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, '1-docs.sql'), docsSql);
writeFileSync(join(outDir, '2-search.sql'), searchSql);

const counts = docs.reduce<Record<string, number>>((acc, d) => ((acc[d.kind] = (acc[d.kind] ?? 0) + 1), acc), {});
console.log('documents:', counts, 'total', docs.length);
console.log(`wrote ${outDir}/1-docs.sql (${(Buffer.byteLength(docsSql) / 1048576).toFixed(1)} MB) and ${outDir}/2-search.sql in ${((Date.now() - started) / 1000).toFixed(1)}s`);
