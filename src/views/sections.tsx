import type { Child } from 'hono/jsx';
import type {
	CustomerSummary,
	EngineSummary,
	InterventionSummary,
	QuoteSummary,
	RepairKind,
	RepairSummary
} from '../types.ts';
import type { Hit, SearchResult } from '../search.ts';
import { PAGE_SIZE } from '../search.ts';
import {
	formatCustomerId,
	formatDate,
	formatEngineId,
	formatInterventionId,
	formatQuoteId,
	formatRepairId
} from '../format.ts';
import { Icon, type IconName } from './icons.tsx';
import {
	badge,
	card,
	engineStatusColor,
	interventionStatusColor,
	money,
	Pagination,
	repairStatusColor,
	SearchBox,
	validityColor
} from './components.tsx';

export function DashboardPage() {
	const modules: { name: string; href: string; icon: IconName; color: string }[] = [
		{ name: 'Clientes', href: '/customers', icon: 'Users', color: 'from-blue-500 to-blue-600' },
		{ name: 'Reparaciones de Motor', href: '/engine-repairs', icon: 'Settings', color: 'from-green-500 to-green-600' },
		{ name: 'Presupuestos', href: '/quotes', icon: 'FileText', color: 'from-purple-500 to-purple-600' },
		{ name: 'Averías', href: '/interventions', icon: 'ClipboardList', color: 'from-orange-500 to-orange-600' },
		{ name: 'Reparaciones', href: '/repairs', icon: 'Wrench', color: 'from-indigo-500 to-indigo-600' }
	];
	return (
		<div class="max-w-7xl mx-auto">
			<div class="mb-8">
				<div class="flex items-center space-x-4 mb-4">
					<img src="/logo.png" alt="Mundiagua Logo" class="w-16 h-16 object-contain" />
					<div>
						<h1 class="text-3xl font-bold text-gray-900">Área de Gestión de Mundiagua</h1>
						<p class="text-gray-600">Acceso de solo lectura a datos de gestión de clientes, reparaciones, averías y servicios</p>
					</div>
				</div>
			</div>

			<div class="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-8">
				<div class="flex items-start space-x-3">
					<Icon name="CircleAlert" size={20} class="text-blue-600 mt-0.5" />
					<div>
						<h3 class="text-lg font-semibold text-blue-900 mb-2">Acceso de Solo Lectura</h3>
						<p class="text-blue-800 leading-relaxed">
							Esta área de gestión es de solo lectura. Puedes ver y buscar la información (clientes, reparaciones, presupuestos y
							averías), pero no realizar cambios aquí.
						</p>
					</div>
				</div>
			</div>

			<div class="mb-8">
				<h2 class="text-xl font-semibold text-gray-900 mb-6">Módulos de Acceso</h2>
				<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{modules.map((m) => (
						<a
							href={m.href}
							class="group bg-white rounded-xl shadow-lg border border-gray-100 p-6 hover:shadow-xl hover:scale-[1.02] transition-all duration-300"
						>
							<div class="flex items-start space-x-4">
								<div class={`p-3 bg-gradient-to-br ${m.color} rounded-xl text-white shadow-lg`}>
									<Icon name={m.icon} size={24} />
								</div>
								<div class="flex-1">
									<h3 class="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">{m.name}</h3>
								</div>
							</div>
						</a>
					))}
				</div>
			</div>
		</div>
	);
}

export interface Section {
	key: string;
	path: string;
	title: string;
	icon: IconName;
	iconClass: string;
	countLabel: string;
	placeholder: string;
	emptyTitle: string;
	emptyText: (q: string) => string;
	card: (hit: Hit) => Child;
}

const Row = (props: { icon: IconName; children: Child }) => (
	<div class="flex items-center space-x-2 text-sm text-gray-600">
		<Icon name={props.icon} size={14} />
		{props.children}
	</div>
);

const CustomerInfo = (props: { customer: string; customerCode: string | null; children?: Child }) => (
	<div class="space-y-2">
		<Row icon="User">
			<span class="font-medium">{props.customer}</span>
		</Row>
		{props.customerCode && (
			<div class="text-sm text-gray-600">
				<span class="font-medium">Código:</span> {props.customerCode}
			</div>
		)}
		{props.children}
	</div>
);

const Description = (props: { text: string }) => (
	<div class="space-y-2">
		<div class="text-sm text-gray-600">
			<span class="font-medium">Descripción:</span>
		</div>
		<p class="text-sm text-gray-900 line-clamp-3">{props.text}</p>
	</div>
);

function ResultCard(props: { href: string; heading: Child; children: Child }) {
	return (
		<a
			href={props.href}
			class={`block ${card} hover:shadow-xl hover:scale-[1.01] transition-all duration-300 cursor-pointer`}
		>
			<div class="flex items-start justify-between">
				<div class="flex-1">
					<div class="flex items-center space-x-3 mb-3">{props.heading}</div>
					<div class="grid grid-cols-1 md:grid-cols-3 gap-4">{props.children}</div>
				</div>
				<div class="flex items-center space-x-2">
					<span class="p-2 rounded-lg hover:bg-gray-100 transition-colors">
						<Icon name="Eye" size={16} class="text-gray-600" />
					</span>
				</div>
			</div>
		</a>
	);
}

const repairTypeColor: Record<RepairKind, string> = {
	ath: 'bg-blue-100 text-blue-800',
	idegis: 'bg-green-100 text-green-800',
	zodiac: 'bg-purple-100 text-purple-800'
};

export const SECTIONS: Section[] = [
	{
		key: 'customers',
		path: '/customers',
		title: 'Clientes',
		icon: 'Users',
		iconClass: 'text-blue-600',
		countLabel: 'clientes',
		placeholder: 'Buscar clientes por nombre, código interno o información de contacto...',
		emptyTitle: 'No se encontraron clientes',
		emptyText: (q) => `No hay clientes que coincidan con "${q}"`,
		card: (hit) => {
			const c = hit.summary as CustomerSummary;
			return (
				<ResultCard
					href={`/customers/${hit.id}`}
					heading={
						<>
							<h3 class="text-lg font-semibold text-gray-900">{c.name}</h3>
							<span class={`${badge} bg-blue-100 text-blue-800`}>{formatCustomerId(hit.id)}</span>
							{c.blocked && <span class={`${badge} bg-red-100 text-red-800`}>Bloqueado</span>}
							{c.intern_code && <span class={`${badge} bg-gray-100 text-gray-800`}>{c.intern_code}</span>}
						</>
					}
				>
					<div class="space-y-2">
						{c.intern_code && (
							<Row icon="Hash">
								<span>{c.intern_code}</span>
							</Row>
						)}
						{c.dni && (
							<Row icon="CreditCard">
								<span>{c.dni}</span>
							</Row>
						)}
					</div>
					<div class="space-y-2">
						{c.phone && (
							<Row icon="Phone">
								<span>{c.phone}</span>
							</Row>
						)}
						{c.email && (
							<Row icon="Mail">
								<span>{c.email}</span>
							</Row>
						)}
					</div>
					<div class="space-y-2">
						{c.address ? (
							<Row icon="MapPin">
								<span class="line-clamp-2">{c.address}</span>
							</Row>
						) : (
							<div class="text-sm text-gray-500">Sin direcciones</div>
						)}
					</div>
				</ResultCard>
			);
		}
	},
	{
		key: 'interventions',
		path: '/interventions',
		title: 'Averías',
		icon: 'ClipboardList',
		iconClass: 'text-orange-600',
		countLabel: 'averías',
		placeholder: 'Buscar averías por nombre de cliente, descripción o técnico...',
		emptyTitle: 'No se encontraron averías',
		emptyText: (q) => `No hay averías que coincidan con "${q}"`,
		card: (hit) => {
			const v = hit.summary as InterventionSummary;
			return (
				<ResultCard
					href={`/interventions/${hit.id}`}
					heading={
						<>
							<h3 class="text-lg font-semibold text-gray-900">Avería {formatInterventionId(hit.id)}</h3>
							<span class={`${badge} ${interventionStatusColor(v.status || 'unknown')}`}>{v.status || 'Desconocido'}</span>
						</>
					}
				>
					<div class="space-y-2">
						<Row icon="Calendar">
							<span>{formatDate(v.date)}</span>
						</Row>
						{v.assigned && (
							<Row icon="Wrench">
								<span>{v.assigned}</span>
							</Row>
						)}
					</div>
					<CustomerInfo customer={v.customer} customerCode={v.customerCode} />
					<Description text={v.description} />
				</ResultCard>
			);
		}
	},
	{
		key: 'quotes',
		path: '/quotes',
		title: 'Presupuestos',
		icon: 'FileText',
		iconClass: 'text-purple-600',
		countLabel: 'presupuestos',
		placeholder: 'Buscar presupuestos por cliente, descripción o elementos...',
		emptyTitle: 'No se encontraron presupuestos',
		emptyText: (q) => `No hay presupuestos que coincidan con "${q}"`,
		card: (hit) => {
			const q = hit.summary as QuoteSummary;
			return (
				<ResultCard
					href={`/quotes/${hit.id}`}
					heading={
						<>
							<h3 class="text-lg font-semibold text-gray-900">Presupuesto {formatQuoteId(hit.id, q.date)}</h3>
							<span class={`${badge} ${validityColor(q.invalid)}`}>{q.invalid ? 'Inválido' : 'Válido'}</span>
							<span class={`${badge} bg-blue-100 text-blue-800`}>{q.lineCount} elementos</span>
						</>
					}
				>
					<div class="space-y-2">
						<Row icon="Calendar">
							<span>{formatDate(q.date)}</span>
						</Row>
						<Row icon="Package">
							<span>{q.lineCount} elementos de línea</span>
						</Row>
					</div>
					<div class="space-y-2">
						<div class="text-sm text-gray-600">
							<span class="font-medium">Subtotal:</span> {money(q.subtotal)}
						</div>
						<div class="text-sm text-gray-600">
							<span class="font-medium">Total:</span> <span class="text-lg font-bold text-green-600">{money(q.total)}</span>
						</div>
					</div>
					<CustomerInfo customer={q.customer} customerCode={q.customerCode}>
						{q.createdBy && (
							<div class="text-sm text-gray-600">
								<span class="font-medium">Creado por:</span> {q.createdBy}
							</div>
						)}
					</CustomerInfo>
				</ResultCard>
			);
		}
	},
	{
		key: 'repairs',
		path: '/repairs',
		title: 'Reparaciones',
		icon: 'Wrench',
		iconClass: 'text-indigo-600',
		countLabel: 'reparaciones',
		placeholder: 'Buscar reparaciones por tipo, cliente o descripción...',
		emptyTitle: 'No se encontraron reparaciones',
		emptyText: (q) => `No hay reparaciones que coincidan con "${q}"`,
		card: (hit) => {
			const r = hit.summary as RepairSummary;
			const kind = hit.kind as RepairKind;
			return (
				<ResultCard
					href={`/repairs/${kind}/${hit.id}`}
					heading={
						<>
							<h3 class="text-lg font-semibold text-gray-900">
								{formatRepairId(kind, hit.id)}
								{r.model ? ` - ${r.model}` : ''}
							</h3>
							<span class={`${badge} ${repairTypeColor[kind]}`}>{kind.toUpperCase()}</span>
							<span class={`${badge} ${repairStatusColor(r.status || 'unknown')}`}>{r.status || 'Unknown'}</span>
							{r.serial_number && <span class={`${badge} bg-gray-100 text-gray-800`}>S/N: {r.serial_number}</span>}
						</>
					}
				>
					<div class="space-y-2">
						<Row icon="Calendar">
							<span>{formatDate(r.date)}</span>
						</Row>
						<Row icon="Tag">
							<span>ID: {hit.id}</span>
						</Row>
					</div>
					<Description text={r.description} />
					<CustomerInfo customer={r.customer} customerCode={r.customerCode} />
				</ResultCard>
			);
		}
	},
	{
		key: 'engine-repairs',
		path: '/engine-repairs',
		title: 'Reparaciones de Motor',
		icon: 'Settings',
		iconClass: 'text-green-600',
		countLabel: 'reparaciones',
		placeholder: 'Buscar reparaciones por modelo, número de serie, descripción...',
		emptyTitle: 'No se encontraron reparaciones',
		emptyText: (q) => `No hay reparaciones que coincidan con "${q}"`,
		card: (hit) => {
			const e = hit.summary as EngineSummary;
			return (
				<ResultCard
					href={`/engine-repairs/${hit.id}`}
					heading={
						<>
							<h3 class="text-lg font-semibold text-gray-900">
								Reparación {formatEngineId(hit.id)}
								{e.model ? ` - ${e.model}` : ''}
							</h3>
							{e.status && (
								<span class={`${badge} ${engineStatusColor(e.percentage)}`}>
									{e.status} - {e.percentage}%
								</span>
							)}
						</>
					}
				>
					<div class="space-y-2">
						<Row icon="Calendar">
							<span>{formatDate(e.date)}</span>
						</Row>
						{e.technical_service && (
							<Row icon="Wrench">
								<span>{e.technical_service}</span>
							</Row>
						)}
					</div>
					<div class="space-y-2">
						{e.model && (
							<Row icon="Settings">
								<span class="font-medium">{e.model}</span>
							</Row>
						)}
						{e.serial_number && (
							<div class="text-sm text-gray-600">
								<span class="font-medium">N/S:</span> {e.serial_number}
							</div>
						)}
					</div>
					<CustomerInfo customer={e.customer} customerCode={e.customerCode} />
				</ResultCard>
			);
		}
	}
];

export function SectionPage(props: { section: Section; query: string; result: SearchResult | null }) {
	const { section: s, query, result } = props;
	const href = (page: number) => {
		const p = new URLSearchParams({ q: query });
		if (page > 1) p.set('page', String(page));
		return `${s.path}?${p}`;
	};
	return (
		<div class="max-w-7xl mx-auto">
			<div class="flex items-center justify-between mb-8">
				<div>
					<h1 class="text-3xl font-bold text-gray-900">{s.title}</h1>
				</div>
				<div class="flex items-center space-x-3">
					<Icon name={s.icon} size={24} class={s.iconClass} />
					{result && !result.error && (
						<span class="text-lg font-semibold text-gray-900">
							{result.counts[s.key] ?? 0} {s.countLabel}
						</span>
					)}
				</div>
			</div>

			<div class="mb-6">
				<SearchBox action={s.path} value={query} placeholder={s.placeholder} />
				{query && (
					<p class="text-sm text-gray-600 mt-2">
						Mostrando resultados para "{query}"
						<a href={s.path} class="text-blue-600 hover:text-blue-800 ml-2">
							Limpiar búsqueda
						</a>
					</p>
				)}
			</div>

			{result?.error && (
				<div class="bg-white rounded-xl shadow-lg border border-red-200 bg-red-50 p-6">
					<div class="flex items-center space-x-3">
						<div class="w-2 h-2 bg-red-500 rounded-full"></div>
						<p class="text-red-700">{result.error}</p>
					</div>
				</div>
			)}

			{result && !result.error && (
				<>
					<div class="space-y-4">
						{result.hits.map((hit) => s.card(hit))}
						{result.hits.length === 0 && (
							<div class="bg-white rounded-xl shadow-lg border border-gray-100 p-12 text-center">
								<Icon name="Search" size={48} class="text-gray-400 mx-auto mb-4" />
								<h3 class="text-lg font-medium text-gray-900 mb-2">{s.emptyTitle}</h3>
								<p class="text-gray-600">{s.emptyText(query)}</p>
							</div>
						)}
					</div>
					{result.totalPages > 1 && (
						<div class="mt-8">
							<Pagination
								pagination={{ page: result.page, limit: PAGE_SIZE, total: result.counts[s.key] ?? 0, totalPages: result.totalPages }}
								href={href}
							/>
						</div>
					)}
				</>
			)}
		</div>
	);
}
