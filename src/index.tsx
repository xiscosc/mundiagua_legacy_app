import { Hono, type Context } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import type { Child } from 'hono/jsx';
import { search } from './search.ts';
import {
	KIND_CODE,
	ROWID_BASE,
	type CustomerDoc,
	type EngineDoc,
	type InterventionDoc,
	type Kind,
	type QuoteDoc,
	type QuoteRepairDoc,
	type RepairDoc,
	type UsersDoc
} from './types.ts';
import { formatCustomerId, formatQuoteRepairId, formatRepairId } from './format.ts';
import { Layout } from './views/layout.tsx';
import { DashboardPage, SECTIONS, SectionPage } from './views/sections.tsx';
import {
	CustomerDetailPage,
	EngineDetailPage,
	InterventionDetailPage,
	NotFoundPage,
	QuoteDetailPage,
	QuoteRepairDetailPage,
	RepairDetailPage,
	RepairQuotesPage
} from './views/details.tsx';

type Env = { Bindings: Cloudflare.Env };
type Ctx = Context<Env>;

const app = new Hono<Env>();

app.use(
	secureHeaders({
		contentSecurityPolicy: {
			defaultSrc: ["'self'"],
			imgSrc: ["'self'", 'data:'],
			styleSrc: ["'self'"],
			scriptSrc: ["'none'"],
			formAction: ["'self'"],
			frameAncestors: ["'none'"]
		}
	})
);

function page(c: Ctx, title: string, body: Child, status: 200 | 404 | 500 = 200) {
	c.header('Cache-Control', 'private, no-store');
	const html = (
		<Layout
			title={`${title} - Backoffice de Mundiagua`}
			path={new URL(c.req.url).pathname}
		>
			{body}
		</Layout>
	);
	return c.html(`<!doctype html>${html}`, status);
}

app.get('/', (c) => page(c, 'Panel de Control', <DashboardPage />));

for (const section of SECTIONS) {
	app.get(section.path, async (c) => {
		const query = (c.req.query('q') ?? '').trim();
		const result = query ? await search(c.env.DB, query, section.key, Number(c.req.query('page')) || 1) : null;
		return page(c, section.title, <SectionPage section={section} query={query} result={result} />);
	});
}

const USERS_ROWID = KIND_CODE.users * ROWID_BASE + 1;

async function load<T>(c: Ctx, kind: Kind, rawId: string | undefined) {
	if (!rawId || !/^\d{1,8}$/.test(rawId)) return null;
	const n = KIND_CODE[kind] * ROWID_BASE + Number(rawId);
	const { results } = await c.env.DB.prepare('SELECT n, data FROM docs WHERE n IN (?1, ?2)')
		.bind(n, USERS_ROWID)
		.all<{ n: number; data: string }>();
	const doc = results.find((r) => r.n === n);
	if (!doc) return null;
	const users = results.find((r) => r.n === USERS_ROWID);
	return { doc: JSON.parse(doc.data) as T, users: (users ? JSON.parse(users.data) : {}) as UsersDoc };
}

const notFound = (c: Ctx, back: string, message: string) => page(c, 'No encontrado', <NotFoundPage back={back} message={message} />, 404);

app.get('/customers/:id', async (c) => {
	const found = await load<CustomerDoc>(c, 'customer', c.req.param('id'));
	if (!found) return notFound(c, '/customers', 'Cliente no encontrado');
	const d = found.doc;
	return page(c, `${formatCustomerId(d.id)} - ${d.name} - Detalles del Cliente`, <CustomerDetailPage doc={d} />);
});

app.get('/interventions/:id', async (c) => {
	const found = await load<InterventionDoc>(c, 'intervention', c.req.param('id'));
	if (!found) return notFound(c, '/interventions', 'Avería no encontrada');
	return page(c, `Avería #${found.doc.id} - Detalles`, <InterventionDetailPage doc={found.doc} users={found.users} />);
});

app.get('/quotes/:id', async (c) => {
	const found = await load<QuoteDoc>(c, 'quote', c.req.param('id'));
	if (!found) return notFound(c, '/quotes', 'Presupuesto no encontrado');
	return page(c, `Presupuesto #${found.doc.id} - Detalles`, <QuoteDetailPage doc={found.doc} users={found.users} />);
});

app.get('/quote-repairs/:id', async (c) => {
	const found = await load<QuoteRepairDoc>(c, 'quote_repair', c.req.param('id'));
	if (!found) return notFound(c, '/repairs', 'Presupuesto de reparación no encontrado');
	const d = found.doc;
	return page(
		c,
		`Presupuesto de Reparación ${formatQuoteRepairId(d.id, d.repair)} - Detalles`,
		<QuoteRepairDetailPage doc={d} users={found.users} />
	);
});

app.get('/engine-repairs/:id', async (c) => {
	const found = await load<EngineDoc>(c, 'engine', c.req.param('id'));
	if (!found) return notFound(c, '/engine-repairs', 'Reparación de motor no encontrada');
	return page(c, `Reparación de Motor #${found.doc.id} - Detalles`, <EngineDetailPage doc={found.doc} />);
});

const repairKind = (k: string) => (k === 'ath' || k === 'idegis' || k === 'zodiac' ? k : null);

app.get('/repairs/:type/:id', async (c) => {
	const kind = repairKind(c.req.param('type'));
	const found = kind ? await load<RepairDoc>(c, kind, c.req.param('id')) : null;
	if (!found) return notFound(c, '/repairs', 'Reparación no encontrada');
	const d = found.doc;
	return page(c, `Reparación ${formatRepairId(d.kind, d.id)} - Detalles`, <RepairDetailPage doc={d} />);
});

app.get('/repairs/:type/:id/quote-repairs', async (c) => {
	const kind = repairKind(c.req.param('type'));
	const found = kind ? await load<RepairDoc>(c, kind, c.req.param('id')) : null;
	if (!found) return notFound(c, '/repairs', 'Reparación no encontrada');
	const d = found.doc;
	return page(c, `Presupuestos de Reparación ${formatRepairId(d.kind, d.id)}`, <RepairQuotesPage doc={d} users={found.users} />);
});

app.notFound((c) => c.redirect('/'));

app.onError((err, c) => {
	console.error(err);
	return page(c, 'Error', <NotFoundPage back="/" message="Se ha producido un error. Inténtalo de nuevo." />, 500);
});

export default app;
