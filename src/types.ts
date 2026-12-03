// Document shapes stored in D1 (`docs.data` / `docs.summary` JSON columns).
// Shared by the Worker (src/) and the dump converter (scripts/build-db.ts).

export type Kind =
	| 'customer'
	| 'intervention'
	| 'quote'
	| 'quote_repair'
	| 'ath'
	| 'idegis'
	| 'zodiac'
	| 'engine'
	| 'users';

export type RepairKind = 'ath' | 'idegis' | 'zodiac';

/**
 * Each document's primary key encodes kind + legacy id, so a lookup by
 * (kind, id) is a rowid lookup and no secondary index is needed:
 *   n = KIND_CODE[kind] * ROWID_BASE + id
 * Kinds that are searched together (ath/idegis/zodiac) have contiguous codes
 * so a search group is a single rowid range.
 */
export const ROWID_BASE = 100_000_000;
export const KIND_CODE: Record<Kind, number> = {
	customer: 1,
	intervention: 2,
	quote: 3,
	quote_repair: 4,
	ath: 5,
	idegis: 6,
	zodiac: 7,
	engine: 8,
	users: 9 // single document (id 1): Record<userId, UserRef>
};

/** Users are stored once (kind 'users') and referenced by id elsewhere. */
export type UserId = number;
export type UsersDoc = Record<string, UserRef>;

export interface UserRef {
	first_name: string;
	last_name: string;
	username: string;
	email: string;
}

export interface Phone {
	alias: string;
	phone: string;
	international_code: string;
}

export interface Email {
	alias: string;
	email: string;
}

export interface Address {
	id: number;
	alias: string;
	address: string;
	latitude: string | null;
	longitude: string | null;
}

/** Customer as embedded in other documents. */
export interface CustomerRef {
	id: number;
	name: string;
	intern_code: string | null;
	dni: string | null;
	blocked: boolean;
	phones: Phone[];
	emails: Email[];
}

export interface CustomerDoc extends CustomerRef {
	addresses: Address[];
}

export interface StatusLog {
	date: string;
	status: string;
}

export interface InterventionDoc {
	id: number;
	date: string;
	description: string;
	short_description: string;
	note: string | null;
	starred: boolean;
	status: string;
	address: Address;
	customer: CustomerRef;
	assignedTo: UserId | null;
	createdBy: UserId | null;
	logs: (StatusLog & { createdBy: UserId | null; assignedTo: UserId | null })[];
	modifications: { date: string; note: string | null; createdBy: UserId | null }[];
}

export interface QuoteLine {
	product: string;
	quantity: string;
	unit_price: string;
	discount: string;
	lineTotal: string;
}

export interface QuoteDoc {
	id: number;
	date: string;
	introduction: string;
	conditions: string;
	tax: string;
	invalid: boolean;
	address: Address;
	customer: CustomerRef;
	createdBy: UserId | null;
	lines: QuoteLine[];
	subtotal: string;
	taxAmount: string;
	total: string;
}

export interface QuoteRepairDoc extends QuoteDoc {
	repair: { kind: RepairKind; id: number } | null;
}

export interface QuoteRepairSummary {
	id: number;
	date: string;
	invalid: boolean;
	lineCount: number;
	subtotal: string;
	total: string;
	introduction: string;
	createdBy: UserId | null;
}

export interface RepairDoc {
	kind: RepairKind;
	id: number;
	date: string;
	online_id: string | null;
	model: string | null;
	year: string | null;
	serial_number: string | null;
	notice_maker_number: string | null;
	description: string;
	intern_description: string | null;
	warranty: boolean;
	starred: boolean;
	/** Type-specific flags: ATH bypass/connector/transformer, Idegis ph/orp/electrode. */
	flags: Record<string, boolean>;
	status: string;
	address: Address;
	customer: CustomerRef;
	logs: StatusLog[];
	quoteRepairs: QuoteRepairSummary[];
}

export interface EngineDoc {
	id: number;
	date: string;
	model: string | null;
	year: string | null;
	serial_number: string | null;
	description: string;
	technical_service: string | null;
	intern_description: string | null;
	online_id: string | null;
	status: string;
	statusPercentage: number;
	address: Address;
	customer: CustomerRef;
	logs: (StatusLog & { percentage: number })[];
}

/** Small JSON stored per searchable document: the fields its result card shows (same as the old list cards). */
interface CustomerSummaryFields {
	customer: string;
	customerCode: string | null;
}
export interface CustomerSummary {
	name: string;
	blocked: boolean;
	intern_code: string | null;
	dni: string | null;
	phone: string | null;
	email: string | null;
	address: string | null;
}
export interface InterventionSummary extends CustomerSummaryFields {
	date: string;
	status: string;
	assigned: string | null;
	description: string;
}
export interface RepairSummary extends CustomerSummaryFields {
	date: string;
	status: string;
	model: string | null;
	serial_number: string | null;
	description: string;
}
export interface QuoteSummary extends CustomerSummaryFields {
	date: string;
	invalid: boolean;
	lineCount: number;
	subtotal: string;
	total: string;
	createdBy: string | null;
}
export interface EngineSummary extends CustomerSummaryFields {
	date: string;
	status: string;
	percentage: number;
	technical_service: string | null;
	model: string | null;
	serial_number: string | null;
}
export type Summary = CustomerSummary | InterventionSummary | RepairSummary | QuoteSummary | EngineSummary;
