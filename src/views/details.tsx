import type { CustomerDoc, EngineDoc, InterventionDoc, QuoteDoc, QuoteRepairDoc, RepairDoc, RepairKind, UsersDoc } from '../types.ts';
import {
	formatCustomerId,
	formatDate,
	formatDateTime,
	formatEngineId,
	formatInterventionId,
	formatQuoteId,
	formatQuoteRepairId,
	formatRepairId
} from '../format.ts';
import { Icon, type IconName } from './icons.tsx';
import {
	AddressCard,
	badge,
	badgeLg,
	card,
	CustomerCard,
	DetailHeader,
	engineStatusColor,
	interventionStatusColor,
	label,
	money,
	PersonBox,
	repairStatusColor,
	SectionCard,
	TextBlock,
	validityColor
} from './components.tsx';

const byNewest = <T extends { date: string }>(list: T[]) => [...list].sort((a, b) => b.date.localeCompare(a.date));

const DateField = (props: { title: string; value: string }) => (
	<div>
		<span class={label}>{props.title}</span>
		<div class="flex items-center space-x-2">
			<Icon name="Calendar" size={16} class="text-gray-500" />
			<p class="text-gray-900">{props.value}</p>
		</div>
	</div>
);

const LogRow = (props: { dot: string; status: string; date: string; badgeClass: string; badgeText: string }) => (
	<div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
		<div class="flex items-center space-x-3">
			<div class={`w-2 h-2 ${props.dot} rounded-full`}></div>
			<div>
				<p class="font-medium text-gray-900">Estado cambiado a: {props.status}</p>
				<p class="text-sm text-gray-600">{formatDateTime(props.date)}</p>
			</div>
		</div>
		<span class={`${badge} ${props.badgeClass}`}>{props.badgeText}</span>
	</div>
);

// --- Customer -----------------------------------------------------------------

export function CustomerDetailPage(props: { doc: CustomerDoc }) {
	const customer = props.doc;
	return (
		<div class="max-w-7xl mx-auto">
			<DetailHeader
				back="/customers"
				title={`${formatCustomerId(customer.id)} - ${customer.name}`}
				subtitle="Información completa del cliente y datos de contacto"
			/>
			<div class="space-y-6">
				<CustomerCard customer={customer} showViewButton={false} />

				{customer.phones.length > 0 && (
					<SectionCard icon="Phone" iconClass="text-green-600" title="Números de Teléfono">
						<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
							{customer.phones.map((phone) => (
								<div class="bg-gray-50 rounded-lg p-4">
									<div class="flex items-center justify-between mb-2">
										<span class="text-sm font-medium text-gray-700">{phone.alias}</span>
									</div>
									<div class="flex items-center space-x-2">
										<Icon name="Phone" size={16} class="text-gray-500" />
										<span class="text-lg font-semibold text-gray-900">
											{phone.international_code}
											{phone.phone}
										</span>
									</div>
								</div>
							))}
						</div>
					</SectionCard>
				)}

				{customer.emails.length > 0 && (
					<SectionCard icon="Mail" iconClass="text-blue-600" title="Direcciones de Email">
						<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
							{customer.emails.map((email) => (
								<div class="bg-gray-50 rounded-lg p-4">
									<div class="flex items-center justify-between mb-2">
										<span class="text-sm font-medium text-gray-700">{email.alias}</span>
									</div>
									<div class="flex items-center space-x-2">
										<Icon name="Mail" size={16} class="text-gray-500" />
										<span class="text-gray-900 break-all">{email.email}</span>
									</div>
								</div>
							))}
						</div>
					</SectionCard>
				)}

				{customer.addresses.length > 0 && (
					<SectionCard icon="MapPin" iconClass="text-purple-600" title="Direcciones">
						<div class="space-y-4">
							{customer.addresses.map((address) => (
								<div class="bg-gray-50 rounded-lg p-4">
									<div class="flex items-center justify-between mb-3">
										<span class="text-sm font-medium text-gray-700">{address.alias}</span>
										<span class="text-xs text-gray-500">ID: {address.id}</span>
									</div>
									<div class="space-y-2">
										<div class="flex items-start space-x-2">
											<Icon name="MapPin" size={16} class="text-gray-500 mt-1" />
											<p class="text-gray-900">{address.address}</p>
										</div>
										<div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
											<div>
												<span class="block text-xs font-medium text-gray-500 mb-1">ID de Cliente</span>
												<span class="text-gray-900">{customer.id}</span>
											</div>
											{address.latitude && address.longitude && (
												<div>
													<span class="block text-xs font-medium text-gray-500 mb-1">Coordenadas</span>
													<div class="space-y-1">
														<div class="text-gray-900">Lat: {address.latitude}</div>
														<div class="text-gray-900">Lng: {address.longitude}</div>
													</div>
												</div>
											)}
										</div>
									</div>
								</div>
							))}
						</div>
					</SectionCard>
				)}
			</div>
		</div>
	);
}

// --- Intervention -------------------------------------------------------------

export function InterventionDetailPage(props: { doc: InterventionDoc; users: UsersDoc }) {
	const v = props.doc;
	const users = props.users;
	const user = (id: number | null) => (id === null ? undefined : users[id]);
	const assignedTo = user(v.assignedTo);
	const createdBy = user(v.createdBy);
	const modifications = byNewest(v.modifications);
	const logs = byNewest(v.logs);
	return (
		<div class="max-w-7xl mx-auto">
			<DetailHeader back="/interventions" title={`Avería #${v.id}`} subtitle="Información completa de avería y estado" />
			<div class="space-y-6">
				{modifications.length > 0 && (
					<SectionCard icon="ClipboardList" iconClass="text-purple-600" title="Modificaciones">
						<div class="space-y-3">
							{modifications.map((m) => {
								const by = user(m.createdBy);
								return (
									<div class="p-4 bg-purple-50 border border-purple-200 rounded-lg">
										<div class="flex items-start space-x-3">
											<div class="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
											<div class="flex-1">
												<p class="text-sm text-gray-600 mb-2">{formatDateTime(m.date)}</p>
												{m.note && (
													<div class="bg-white rounded-lg p-3 mb-3">
														<p class="text-gray-900 leading-relaxed whitespace-pre-wrap">{m.note}</p>
													</div>
												)}
												{by && (
													<div class="flex items-center space-x-2 text-sm text-gray-500">
														<Icon name="User" size={14} />
														<span>
															por {by.first_name} {by.last_name}
														</span>
													</div>
												)}
											</div>
										</div>
									</div>
								);
							})}
						</div>
					</SectionCard>
				)}

				<SectionCard icon="ClipboardList" iconClass="text-orange-600" title="Información Básica">
					<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
						<div>
							<span class={label}>ID de Avería</span>
							<p class="text-lg font-semibold text-gray-900">{formatInterventionId(v.id)}</p>
						</div>
						<DateField title="Fecha" value={formatDateTime(v.date)} />
						{v.status && (
							<div>
								<span class={label}>Estado</span>
								<span class={`${badgeLg} ${interventionStatusColor(v.status)}`}>{v.status}</span>
							</div>
						)}
						<div>
							<span class={label}>Destacado</span>
							<span class={`${badgeLg} ${v.starred ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}>
								{v.starred ? 'Sí' : 'No'}
							</span>
						</div>
					</div>
				</SectionCard>

				<CustomerCard customer={v.customer} />
				<AddressCard address={v.address} customer={v.customer} />

				<SectionCard icon="ClipboardList" iconClass="text-gray-600" title="Descripción">
					<div class="space-y-4">
						<div>
							<span class={label}>Descripción Principal</span>
							<TextBlock>{v.description}</TextBlock>
						</div>
						<div>
							<span class={label}>Descripción Corta</span>
							<TextBlock tone="blue">{v.short_description}</TextBlock>
						</div>
						{v.note && (
							<div>
								<span class={label}>Nota</span>
								<TextBlock tone="yellow">{v.note}</TextBlock>
							</div>
						)}
					</div>
				</SectionCard>

				{(assignedTo || createdBy) && (
					<SectionCard icon="Wrench" iconClass="text-blue-600" title="Información de Asignación">
						<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
							{assignedTo && (
								<div>
									<span class={label}>Asignado a</span>
									<PersonBox user={assignedTo} icon="Wrench" tone="green" />
								</div>
							)}
							{createdBy && (
								<div>
									<span class={label}>Creado por</span>
									<PersonBox user={createdBy} icon="User" tone="blue" />
								</div>
							)}
						</div>
					</SectionCard>
				)}

				{logs.length > 0 && (
					<SectionCard icon="ClipboardList" iconClass="text-orange-600" title="Historial de Avería">
						<div class="space-y-3">
							{logs.map((log) => {
								const by = user(log.createdBy);
								const to = user(log.assignedTo);
								return (
									<div class="flex items-start justify-between p-4 bg-gray-50 rounded-lg">
										<div class="flex items-start space-x-3">
											<div class="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
											<div class="flex-1">
												<p class="font-medium text-gray-900">Estado cambiado a: {log.status}</p>
												<p class="text-sm text-gray-600 mb-2">{formatDateTime(log.date)}</p>
												{by && (
													<div class="flex items-center space-x-2 text-sm text-gray-500">
														<Icon name="User" size={14} />
														<span>
															por {by.first_name} {by.last_name}
														</span>
													</div>
												)}
												{to && (
													<div class="flex items-center space-x-2 text-sm text-gray-500 mt-1">
														<Icon name="Wrench" size={14} />
														<span>
															Asignado a: {to.first_name} {to.last_name}
														</span>
													</div>
												)}
											</div>
										</div>
										<span class={`${badge} ${interventionStatusColor(log.status || 'unknown')}`}>{log.status}</span>
									</div>
								);
							})}
						</div>
					</SectionCard>
				)}
			</div>
		</div>
	);
}

// --- Repair -----------------------------------------------------------------------

const repairTypeTextColor: Record<RepairKind, string> = {
	ath: 'text-blue-600',
	idegis: 'text-green-600',
	zodiac: 'text-purple-600'
};

const FLAGS: Record<string, { label: string; icon: IconName; iconClass: string }> = {
	bypass: { label: 'Bypass', icon: 'Zap', iconClass: 'text-purple-600' },
	connector: { label: 'Conector', icon: 'Settings', iconClass: 'text-yellow-600' },
	transformer: { label: 'Transformador', icon: 'Zap', iconClass: 'text-indigo-600' },
	ph: { label: 'Sonda PH', icon: 'Droplets', iconClass: 'text-blue-600' },
	orp: { label: 'Sonda ORP', icon: 'Activity', iconClass: 'text-purple-600' },
	electrode: { label: 'Electrodo', icon: 'Zap', iconClass: 'text-yellow-600' }
};

const Flag = (props: { label: string; icon: IconName; iconClass: string; value: boolean }) => (
	<div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
		<div class="flex items-center space-x-3">
			<Icon name={props.icon} size={20} class={props.iconClass} />
			<span class="font-medium text-gray-900">{props.label}</span>
		</div>
		{props.value ? (
			<Icon name="CircleCheck" size={20} class="text-green-600" />
		) : (
			<Icon name="CircleX" size={20} class="text-red-600" />
		)}
	</div>
);

export function RepairDetailPage(props: { doc: RepairDoc }) {
	const r = props.doc;
	const rid = formatRepairId(r.kind, r.id);
	return (
		<div class="max-w-7xl mx-auto">
			<DetailHeader
				back="/repairs"
				title={`Reparación ${rid}`}
				subtitle="Información completa de reparación y estado"
				actions={
					r.quoteRepairs.length > 0 && (
						<div class="flex items-center space-x-3">
							<a
								href={`/repairs/${r.kind}/${r.id}/quote-repairs`}
								class="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
							>
								<Icon name="FileText" size={16} />
								<span>Ver Presupuestos</span>
							</a>
						</div>
					)
				}
			/>
			<div class="space-y-6">
				<SectionCard icon="Wrench" iconClass="text-indigo-600" title="Información Básica">
					<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
						<div>
							<span class={label}>ID de Reparación</span>
							<p class="text-lg font-semibold text-gray-900">#{rid}</p>
						</div>
						<div>
							<span class={label}>Tipo</span>
							<span class={`${badgeLg} ${repairTypeTextColor[r.kind]}`}>{r.kind.toUpperCase()}</span>
						</div>
						<DateField title="Fecha" value={formatDateTime(r.date)} />
						{r.status && (
							<div>
								<span class={label}>Estado</span>
								<span class={`${badgeLg} ${repairStatusColor(r.status)}`}>{r.status}</span>
							</div>
						)}
					</div>
				</SectionCard>

				<CustomerCard customer={r.customer} />
				<AddressCard address={r.address} customer={r.customer} />

				{(r.model || r.serial_number) && (
					<SectionCard icon="Settings" iconClass="text-blue-600" title="Información del Equipo">
						<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
							{r.model && (
								<div>
									<span class={label}>Modelo</span>
									<p class="text-lg font-semibold text-gray-900">{r.model}</p>
								</div>
							)}
							{r.serial_number && (
								<div>
									<span class={label}>Número de Serie</span>
									<div class="flex items-center space-x-2">
										<Icon name="Hash" size={16} class="text-gray-500" />
										<span class={`${badgeLg} bg-gray-100 text-gray-800`}>{r.serial_number}</span>
									</div>
								</div>
							)}
						</div>
					</SectionCard>
				)}

				<SectionCard icon="Settings" iconClass="text-orange-600" title={`Indicadores de Reparación ${r.kind.toUpperCase()}`}>
					<div class="grid grid-cols-2 md:grid-cols-4 gap-4">
						<Flag label="Garantía" icon="Shield" iconClass="text-blue-600" value={r.warranty} />
						{Object.entries(r.flags).map(([key, value]) => (
							<Flag {...FLAGS[key]} value={value} />
						))}
					</div>
				</SectionCard>

				<SectionCard icon="Clipboard" iconClass="text-gray-600" title="Descripción">
					<TextBlock>{r.description}</TextBlock>
				</SectionCard>

				{r.logs.length > 0 && (
					<SectionCard icon="ClipboardList" iconClass="text-purple-600" title="Historial de Reparación">
						<div class="space-y-3">
							{byNewest(r.logs).map((log) => (
								<LogRow
									dot="bg-blue-500"
									status={log.status}
									date={log.date}
									badgeClass={repairStatusColor(log.status || 'unknown')}
									badgeText={log.status}
								/>
							))}
						</div>
					</SectionCard>
				)}
			</div>
		</div>
	);
}

export function RepairQuotesPage(props: { doc: RepairDoc; users: UsersDoc }) {
	const r = props.doc;
	const rid = formatRepairId(r.kind, r.id);
	const n = r.quoteRepairs.length;
	return (
		<div class="max-w-7xl mx-auto">
			<DetailHeader
				back={`/repairs/${r.kind}/${r.id}`}
				title="Presupuestos de Reparación"
				subtitle={`Presupuestos para reparación ${rid}`}
				actions={
					<div class="flex items-center space-x-3">
						<Icon name="FileText" size={24} class="text-green-600" />
						<span class="text-lg font-semibold text-gray-900">
							{n} presupuesto{n !== 1 ? 's' : ''}
						</span>
					</div>
				}
			/>

			<div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
				<div class="flex items-center justify-between">
					<div class="flex items-center space-x-4">
						<div class="flex items-center space-x-2">
							<span class="font-medium text-gray-700">Reparación:</span>
							<span class="font-semibold text-blue-700">{rid}</span>
						</div>
						<div class="flex items-center space-x-2">
							<span class="font-medium text-gray-700">Fecha:</span>
							<span class="text-gray-900">{formatDate(r.date)}</span>
						</div>
						{r.model && (
							<div class="flex items-center space-x-2">
								<span class="font-medium text-gray-700">Modelo:</span>
								<span class="text-gray-900">{r.model}</span>
							</div>
						)}
					</div>
					<div class="text-right">
						<div class="font-medium text-gray-900">{r.customer.name}</div>
						<div class="text-sm text-gray-600">{r.address.address}</div>
					</div>
				</div>
			</div>

			<div class="space-y-4">
				{r.quoteRepairs.map((q) => {
					const by = q.createdBy === null ? undefined : props.users[q.createdBy];
					return (
						<a
							href={`/quote-repairs/${q.id}`}
							class={`block ${card} hover:shadow-xl hover:scale-[1.01] transition-all duration-300 cursor-pointer`}
						>
							<div class="flex items-start justify-between">
								<div class="flex-1">
									<div class="flex items-center space-x-3 mb-3">
										<h3 class="text-lg font-semibold text-gray-900">Presupuesto {formatQuoteRepairId(q.id, r)}</h3>
										<span class={`${badge} bg-green-100 text-green-800`}>{r.kind.toUpperCase()}</span>
										<span class={`${badge} bg-blue-100 text-blue-800`}>{q.lineCount} elementos</span>
										<span class={`${badge} ${validityColor(q.invalid)}`}>{q.invalid ? 'Inválido' : 'Válido'}</span>
									</div>
									<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
										<div class="space-y-2">
											<div class="flex items-center space-x-2 text-sm text-gray-600">
												<Icon name="Calendar" size={14} />
												<span>{formatDate(q.date)}</span>
											</div>
											<div class="flex items-center space-x-2 text-sm text-gray-600">
												<Icon name="Package" size={14} />
												<span>{q.lineCount} elementos de línea</span>
											</div>
										</div>
										<div class="space-y-2">
											<div class="text-sm text-gray-600">
												<span class="font-medium">Subtotal:</span> {money(q.subtotal)}
											</div>
											<div class="text-sm text-gray-600">
												<span class="font-medium">Total:</span>{' '}
												<span class="text-lg font-bold text-green-600">{money(q.total)}</span>
											</div>
										</div>
										<div class="space-y-2">
											<div class="flex items-center space-x-2 text-sm text-gray-600">
												<Icon name="User" size={14} />
												<span class="font-medium">{r.customer.name}</span>
											</div>
											{r.customer.intern_code && (
												<div class="text-sm text-gray-600">
													<span class="font-medium">Código:</span> {r.customer.intern_code}
												</div>
											)}
											{by && (
												<div class="text-sm text-gray-600">
													<span class="font-medium">Creado por:</span> {by.first_name} {by.last_name}
												</div>
											)}
										</div>
									</div>
									{q.introduction && (
										<div class="mt-3 text-sm text-gray-600">
											<span class="font-medium">Introducción:</span> <span class="line-clamp-1">{q.introduction}</span>
										</div>
									)}
								</div>
								<div class="flex items-center space-x-2">
									<span class="p-2 rounded-lg hover:bg-gray-100 transition-colors">
										<Icon name="Eye" size={16} class="text-gray-600" />
									</span>
								</div>
							</div>
						</a>
					);
				})}
				{n === 0 && (
					<div class="bg-white rounded-xl shadow-lg border border-gray-100 p-12 text-center">
						<Icon name="FileText" size={48} class="text-gray-400 mx-auto mb-4" />
						<h3 class="text-lg font-medium text-gray-900 mb-2">No hay presupuestos</h3>
						<p class="text-gray-600">No se encontraron presupuestos para esta reparación.</p>
					</div>
				)}
			</div>
		</div>
	);
}

// --- Engine repair ----------------------------------------------------------------

export function EngineDetailPage(props: { doc: EngineDoc }) {
	const e = props.doc;
	return (
		<div class="max-w-7xl mx-auto">
			<DetailHeader
				back="/engine-repairs"
				title={`Reparación de Motor #${e.id}`}
				subtitle="Información completa de reparación de motor y estado"
			/>
			<div class="space-y-6">
				<SectionCard icon="Settings" iconClass="text-green-600" title="Información Básica">
					<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
						<div>
							<span class={label}>ID de Reparación</span>
							<p class="text-lg font-semibold text-gray-900">{formatEngineId(e.id)}</p>
						</div>
						<DateField title="Fecha" value={formatDateTime(e.date)} />
						{e.status && (
							<div>
								<span class={label}>Estado</span>
								<span class={`${badgeLg} ${engineStatusColor(e.statusPercentage)}`}>
									{e.status} - {e.statusPercentage}%
								</span>
							</div>
						)}
						{e.technical_service && (
							<div>
								<span class={label}>Servicio Técnico</span>
								<div class="flex items-center space-x-2">
									<Icon name="Wrench" size={16} class="text-gray-500" />
									<p class="text-gray-900">{e.technical_service}</p>
								</div>
							</div>
						)}
					</div>
				</SectionCard>

				<CustomerCard customer={e.customer} />
				<AddressCard address={e.address} customer={e.customer} />

				<SectionCard icon="Settings" iconClass="text-blue-600" title="Información del Motor">
					<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
						{e.model && (
							<div>
								<span class={label}>Modelo</span>
								<p class="text-lg font-semibold text-gray-900">
									{e.model} {e.year ? `(${e.year})` : ''}
								</p>
							</div>
						)}
						{e.serial_number && (
							<div>
								<span class={label}>Número de Serie</span>
								<div class="flex items-center space-x-2">
									<Icon name="Hash" size={16} class="text-gray-500" />
									<span class={`${badgeLg} bg-gray-100 text-gray-800`}>{e.serial_number}</span>
								</div>
							</div>
						)}
						{e.online_id && (
							<div>
								<span class={label}>ID Online</span>
								<div class="flex items-center space-x-2">
									<Icon name="Globe" size={16} class="text-gray-500" />
									<span class={`${badgeLg} bg-blue-100 text-blue-800`}>{e.online_id}</span>
								</div>
							</div>
						)}
					</div>
				</SectionCard>

				<SectionCard icon="Clipboard" iconClass="text-gray-600" title="Descripción">
					<div class="space-y-4">
						<div>
							<span class={label}>Descripción</span>
							<TextBlock>{e.description}</TextBlock>
						</div>
						{e.intern_description && (
							<div>
								<span class={label}>Descripción Interna</span>
								<TextBlock tone="yellow">{e.intern_description}</TextBlock>
							</div>
						)}
					</div>
				</SectionCard>

				{e.logs.length > 0 && (
					<SectionCard icon="Clipboard" iconClass="text-green-600" title="Historial de Reparación">
						<div class="space-y-3">
							{byNewest(e.logs).map((log) => (
								<LogRow
									dot="bg-green-500"
									status={log.status}
									date={log.date}
									badgeClass={engineStatusColor(log.percentage || 0)}
									badgeText={log.percentage ? `${log.status} - ${log.percentage}%` : log.status}
								/>
							))}
						</div>
					</SectionCard>
				)}
			</div>
		</div>
	);
}

// --- Quotes -------------------------------------------------------------------------

function QuoteBody(props: { quote: QuoteDoc; users: UsersDoc }) {
	const q = props.quote;
	const createdBy = q.createdBy === null ? undefined : props.users[q.createdBy];
	const td = 'py-3 px-4 text-right text-gray-600';
	const th = 'text-right py-3 px-4 font-medium text-gray-700';
	return (
		<>
			{createdBy && (
				<SectionCard icon="User" iconClass="text-blue-600" title="Información del Creador">
					<PersonBox user={createdBy} icon="User" tone="blue" />
				</SectionCard>
			)}

			<CustomerCard customer={q.customer} />
			<AddressCard address={q.address} customer={q.customer} />

			<SectionCard icon="FileText" iconClass="text-gray-600" title="Contenido">
				<div class="space-y-4">
					{q.introduction && (
						<div>
							<span class={label}>Introducción</span>
							<TextBlock>{q.introduction}</TextBlock>
						</div>
					)}
					{q.conditions && (
						<div>
							<span class={label}>Condiciones</span>
							<TextBlock tone="yellow">{q.conditions}</TextBlock>
						</div>
					)}
				</div>
			</SectionCard>

			<SectionCard icon="Package" iconClass="text-blue-600" title="Elementos de Línea">
				<div class="overflow-x-auto">
					<table class="w-full border-collapse">
						<thead>
							<tr class="border-b border-gray-200">
								<th class="text-left py-3 px-4 font-medium text-gray-700">Producto</th>
								<th class={th}>Cantidad</th>
								<th class={th}>Precio Unitario</th>
								<th class={th}>Descuento</th>
								<th class={th}>Total</th>
							</tr>
						</thead>
						<tbody>
							{q.lines.map((line) => (
								<tr class="border-b border-gray-100">
									<td class="py-3 px-4">
										<div class="font-medium text-gray-900">{line.product}</div>
									</td>
									<td class={td}>{line.quantity}</td>
									<td class={td}>{money(line.unit_price)}</td>
									<td class={td}>{line.discount}%</td>
									<td class="py-3 px-4 text-right font-medium text-gray-900">{money(line.lineTotal)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</SectionCard>

			<SectionCard icon="Calculator" iconClass="text-green-600" title="Resumen Financiero">
				<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
					<div class="bg-gray-50 rounded-lg p-4">
						<span class={label}>Subtotal</span>
						<p class="text-2xl font-bold text-gray-900">{money(q.subtotal)}</p>
					</div>
					<div class="bg-blue-50 rounded-lg p-4">
						<span class={label}>Impuestos ({Number.parseFloat(q.tax).toFixed(1)}%)</span>
						<p class="text-2xl font-bold text-blue-600">{money(q.taxAmount)}</p>
					</div>
					<div class="bg-green-50 rounded-lg p-4">
						<span class={label}>Total</span>
						<p class="text-3xl font-bold text-green-600">{money(q.total)}</p>
					</div>
				</div>
			</SectionCard>
		</>
	);
}

export function QuoteDetailPage(props: { doc: QuoteDoc; users: UsersDoc }) {
	const q = props.doc;
	return (
		<div class="max-w-7xl mx-auto">
			<DetailHeader back="/quotes" title={`Presupuesto #${q.id}`} subtitle="Información completa del presupuesto y elementos de línea" />
			<div class="space-y-6">
				<SectionCard icon="FileText" iconClass="text-purple-600" title="Información Básica">
					<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
						<div>
							<span class={label}>ID del Presupuesto</span>
							<p class="text-lg font-semibold text-gray-900">{formatQuoteId(q.id, q.date)}</p>
						</div>
						<DateField title="Fecha" value={formatDate(q.date)} />
						<div>
							<span class={label}>Estado</span>
							<span class={`${badgeLg} ${validityColor(q.invalid)}`}>{q.invalid ? 'Inválido' : 'Válido'}</span>
						</div>
						<div>
							<span class={label}>Elementos de Línea</span>
							<div class="flex items-center space-x-2">
								<Icon name="Package" size={16} class="text-gray-500" />
								<p class="text-gray-900">{q.lines.length} elementos</p>
							</div>
						</div>
					</div>
				</SectionCard>
				<QuoteBody quote={q} users={props.users} />
			</div>
		</div>
	);
}

export function QuoteRepairDetailPage(props: { doc: QuoteRepairDoc; users: UsersDoc }) {
	const q = props.doc;
	const qid = formatQuoteRepairId(q.id, q.repair);
	return (
		<div class="max-w-7xl mx-auto">
			<DetailHeader
				back={q.repair ? `/repairs/${q.repair.kind}/${q.repair.id}/quote-repairs` : '/quotes'}
				title={`Presupuesto de Reparación ${qid}`}
				subtitle="Información completa del presupuesto de reparación y elementos de línea"
			/>
			<div class="space-y-6">
				<SectionCard icon="FileText" iconClass="text-green-600" title="Información Básica">
					<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
						<div>
							<span class={label}>ID del Presupuesto</span>
							<p class="text-lg font-semibold text-gray-900">{qid}</p>
						</div>
						<div>
							<span class={label}>Tipo de Reparación</span>
							<span class={`${badgeLg} bg-blue-100 text-blue-800`}>{q.repair ? q.repair.kind.toUpperCase() : 'UNKNOWN'}</span>
						</div>
						<DateField title="Fecha" value={formatDate(q.date)} />
						<div>
							<span class={label}>Estado</span>
							<span class={`${badgeLg} ${validityColor(q.invalid)}`}>{q.invalid ? 'Inválido' : 'Válido'}</span>
						</div>
					</div>
					{q.repair && (
						<div class="mt-4 pt-4 border-t border-gray-200">
							<span class={label}>Reparación Asociada</span>
							<div class="flex items-center space-x-2">
								<Icon name="Settings" size={16} class="text-gray-500" />
								<a href={`/repairs/${q.repair.kind}/${q.repair.id}`} class="text-gray-900 hover:text-blue-600">
									{formatRepairId(q.repair.kind, q.repair.id)}
								</a>
							</div>
						</div>
					)}
				</SectionCard>
				<QuoteBody quote={q} users={props.users} />
			</div>
		</div>
	);
}

export function NotFoundPage(props: { back: string; message: string }) {
	return (
		<div class="max-w-7xl mx-auto">
			<div class="flex items-center space-x-4 mb-8">
				<a href={props.back} class="p-2 rounded-lg hover:bg-gray-100 transition-colors" aria-label="Volver">
					<Icon name="ArrowLeft" size={20} class="text-gray-600" />
				</a>
			</div>
			<div class="bg-white rounded-xl shadow-lg border border-red-200 bg-red-50 p-6">
				<div class="flex items-center space-x-3">
					<Icon name="CircleAlert" size={20} class="text-red-500" />
					<p class="text-red-700">{props.message}</p>
				</div>
			</div>
		</div>
	);
}
