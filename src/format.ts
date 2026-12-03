import type { RepairKind } from './types.ts';

const TZ = 'Europe/Madrid';

const dateFmt = new Intl.DateTimeFormat('es-ES', {
	timeZone: TZ,
	day: '2-digit',
	month: '2-digit',
	year: 'numeric'
});
const timeFmt = new Intl.DateTimeFormat('es-ES', {
	timeZone: TZ,
	hour: '2-digit',
	minute: '2-digit',
	hour12: false
});
const yearFmt = new Intl.DateTimeFormat('en', { timeZone: TZ, year: 'numeric' });
const moneyFmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatDateTime = (iso: string) =>
	`${dateFmt.format(new Date(iso))} a las ${timeFmt.format(new Date(iso))}`;
export const formatMoney = (amount: string) => moneyFmt.format(Number(amount));

// Legacy ID formats (same as the old app).
export const formatCustomerId = (id: number) => `C${id}`;
export const formatInterventionId = (id: number) => `V${id}`;
export const formatEngineId = (id: number) => `E${id}`;
export const REPAIR_PREFIX: Record<RepairKind, string> = { ath: 'A', idegis: 'X', zodiac: 'Z' };
export const formatRepairId = (kind: RepairKind, id: number) => `${REPAIR_PREFIX[kind]}${id}`;
export const formatQuoteId = (id: number, dateIso: string) =>
	`PM${yearFmt.format(new Date(dateIso)).slice(-2)}-${id}`;
export const formatQuoteRepairId = (id: number, repair: { kind: RepairKind; id: number } | null) =>
	repair ? `P${formatRepairId(repair.kind, repair.id)}` : `P${id}`;

export const REPAIR_LABEL: Record<RepairKind, string> = {
	ath: 'ATH',
	idegis: 'Idegis',
	zodiac: 'Zodiac'
};

export const fullName = (u: { first_name: string; last_name: string } | null | undefined) =>
	u ? `${u.first_name} ${u.last_name}`.trim() : '';

export const truncate = (s: string | null | undefined, n: number) =>
	!s ? '' : s.length > n ? `${s.slice(0, n).trimEnd()}…` : s;
