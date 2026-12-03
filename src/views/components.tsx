import type { Child } from 'hono/jsx';
import type { Address, CustomerDoc, CustomerRef, UserRef } from '../types.ts';
import { Icon, type IconName } from './icons.tsx';

export const badge = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';
export const badgeLg = 'inline-flex items-center px-3 py-1 rounded-full text-sm font-medium';
export const card = 'bg-white rounded-xl shadow-lg border border-gray-100 p-6';
export const label = 'block text-sm font-medium text-gray-700 mb-2';

export function interventionStatusColor(status: string): string {
	switch (status.toLowerCase()) {
		case 'preparacion':
			return 'bg-yellow-100 text-yellow-800';
		case 'pendiente':
			return 'bg-orange-100 text-orange-800';
		case 'en curso':
			return 'bg-blue-100 text-blue-800';
		case 'completada':
			return 'bg-green-100 text-green-800';
		case 'cancelada':
			return 'bg-red-100 text-red-800';
		case 'programada':
			return 'bg-purple-100 text-purple-800';
		default:
			return 'bg-gray-100 text-gray-800';
	}
}

export function repairStatusColor(status: string): string {
	switch (status.toLowerCase()) {
		case 'recepcionada':
			return 'bg-yellow-100 text-yellow-800';
		case 'en reparacion':
			return 'bg-blue-100 text-blue-800';
		case 'reparada y disponible para  entrega/montaje':
			return 'bg-green-100 text-green-800';
		case 'anulada':
			return 'bg-red-100 text-red-800';
		case 'entregada':
			return 'bg-purple-100 text-purple-800';
		default:
			return 'bg-gray-100 text-gray-800';
	}
}

export function engineStatusColor(percentage?: number): string {
	if (!percentage) return 'bg-gray-100 text-gray-800';
	if (percentage < 25) return 'bg-red-100 text-red-800';
	if (percentage < 50) return 'bg-yellow-100 text-yellow-800';
	if (percentage < 75) return 'bg-blue-100 text-blue-800';
	if (percentage < 100) return 'bg-purple-100 text-purple-800';
	return 'bg-green-100 text-green-800';
}

export const validityColor = (invalid: boolean) => (invalid ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800');

export function SectionCard(props: { icon: IconName; iconClass: string; title: string; children: Child }) {
	return (
		<div class={card}>
			<div class="flex items-center space-x-3 mb-6">
				<Icon name={props.icon} size={24} class={props.iconClass} />
				<h2 class="text-xl font-semibold text-gray-900">{props.title}</h2>
			</div>
			{props.children}
		</div>
	);
}

export function DetailHeader(props: { back: string; title: string; subtitle: string; actions?: Child }) {
	return (
		<div class="flex items-center justify-between mb-8">
			<div class="flex items-center space-x-4">
				<a href={props.back} class="p-2 rounded-lg hover:bg-gray-100 transition-colors" aria-label="Volver">
					<Icon name="ArrowLeft" size={20} class="text-gray-600" />
				</a>
				<div>
					<h1 class="text-3xl font-bold text-gray-900 mb-2">{props.title}</h1>
					<p class="text-gray-600">{props.subtitle}</p>
				</div>
			</div>
			{props.actions}
		</div>
	);
}

export function PersonBox(props: { user: UserRef; icon: IconName; tone: 'green' | 'blue' }) {
	return (
		<div class={`${props.tone === 'green' ? 'bg-green-50' : 'bg-blue-50'} rounded-lg p-4`}>
			<div class="flex items-center space-x-2">
				<Icon name={props.icon} size={16} class={props.tone === 'green' ? 'text-green-600' : 'text-blue-600'} />
				<div>
					<p class="font-medium text-gray-900">
						{props.user.first_name} {props.user.last_name}
					</p>
					<p class="text-sm text-gray-600">@{props.user.username}</p>
					{props.user.email && <p class="text-sm text-gray-600">{props.user.email}</p>}
				</div>
			</div>
		</div>
	);
}

export function TextBlock(props: { tone?: 'gray' | 'blue' | 'yellow'; children: string }) {
	const tone =
		props.tone === 'blue'
			? 'bg-blue-50 border border-blue-200'
			: props.tone === 'yellow'
				? 'bg-yellow-50 border border-yellow-200'
				: 'bg-gray-50';
	return (
		<div class={`${tone} rounded-lg p-4`}>
			<p class="text-gray-900 leading-relaxed whitespace-pre-wrap">{props.children}</p>
		</div>
	);
}

export const money = (v: string) => `€${Number.parseFloat(v).toFixed(2)}`;

export function CustomerCard(props: { customer: CustomerRef | CustomerDoc; showViewButton?: boolean }) {
	const customer = props.customer;
	const addresses = 'addresses' in customer ? customer.addresses : undefined;
	return (
		<div class={card}>
			<div class="flex items-center justify-between mb-6">
				<div class="flex items-center space-x-3">
					<Icon name="User" size={24} class="text-blue-600" />
					<h2 class="text-xl font-semibold text-gray-900">Información del Cliente</h2>
				</div>
				{props.showViewButton !== false && (
					<a
						href={`/customers/${customer.id}`}
						class="inline-flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
					>
						<Icon name="User" size={16} />
						<span>Ver Detalles</span>
					</a>
				)}
			</div>

			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				<div class="space-y-3">
					<div>
						<span class="block text-sm font-medium text-gray-700 mb-1">Nombre</span>
						<p class="text-lg font-semibold text-gray-900">{customer.name}</p>
					</div>
					{customer.intern_code && (
						<div>
							<span class="block text-sm font-medium text-gray-700 mb-1">Código de Cliente</span>
							<span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
								{customer.intern_code}
							</span>
						</div>
					)}
					{customer.dni && (
						<div>
							<span class="block text-sm font-medium text-gray-700 mb-1">DNI</span>
							<p class="text-gray-900">{customer.dni}</p>
						</div>
					)}
					<div>
						<span class="block text-sm font-medium text-gray-700 mb-1">Estado</span>
						<span class={`${badgeLg} ${customer.blocked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
							{customer.blocked ? 'Bloqueado' : 'Activo'}
						</span>
					</div>
				</div>

				<div class="space-y-3">
					<div>
						<span class="block text-sm font-medium text-gray-700 mb-2">Números de Teléfono</span>
						{customer.phones.length > 0 ? (
							<div class="space-y-2">
								{customer.phones.slice(0, 2).map((phone) => (
									<div class="flex items-center space-x-2 text-sm text-gray-600">
										<Icon name="Phone" size={14} />
										<span>
											{phone.international_code}
											{phone.phone}
										</span>
										{phone.alias && <span class="text-xs text-gray-400">({phone.alias})</span>}
									</div>
								))}
								{customer.phones.length > 2 && <span class="text-xs text-gray-400">+{customer.phones.length - 2} más</span>}
							</div>
						) : (
							<span class="text-sm text-gray-400">Sin números de teléfono</span>
						)}
					</div>

					<div>
						<span class="block text-sm font-medium text-gray-700 mb-2">Direcciones de Email</span>
						{customer.emails.length > 0 ? (
							<div class="space-y-2">
								{customer.emails.slice(0, 2).map((email) => (
									<div class="flex items-center space-x-2 text-sm text-gray-600">
										<Icon name="Mail" size={14} />
										<span class="break-all">{email.email}</span>
										{email.alias && <span class="text-xs text-gray-400">({email.alias})</span>}
									</div>
								))}
								{customer.emails.length > 2 && <span class="text-xs text-gray-400">+{customer.emails.length - 2} más</span>}
							</div>
						) : (
							<span class="text-sm text-gray-400">Sin direcciones de email</span>
						)}
					</div>
				</div>

				<div class="space-y-3">
					<div>
						<span class="block text-sm font-medium text-gray-700 mb-2">Direcciones</span>
						{addresses && addresses.length > 0 ? (
							<div class="space-y-2">
								{addresses.slice(0, 2).map((address) => (
									<div class="flex items-start space-x-2 text-sm text-gray-600">
										<Icon name="MapPin" size={14} class="mt-0.5 flex-shrink-0" />
										<div>
											<div>{address.address}</div>
											{address.alias && <div class="text-xs text-gray-400">({address.alias})</div>}
										</div>
									</div>
								))}
								{addresses.length > 2 && <span class="text-xs text-gray-400">+{addresses.length - 2} más</span>}
							</div>
						) : (
							<span class="text-sm text-gray-400">Sin direcciones</span>
						)}
					</div>

					<div class="text-sm text-gray-500">
						<div>{customer.phones.length} teléfono(s)</div>
						<div>{customer.emails.length} email(s)</div>
						<div>{addresses ? addresses.length : 0} dirección(es)</div>
					</div>
				</div>
			</div>
		</div>
	);
}

export function AddressCard(props: { address: Address; customer: CustomerRef }) {
	const { address, customer } = props;
	return (
		<div class={card}>
			<div class="flex items-center justify-between mb-6">
				<div class="flex items-center space-x-3">
					<Icon name="MapPin" size={24} class="text-green-600" />
					<h2 class="text-xl font-semibold text-gray-900">Información de Dirección</h2>
				</div>
			</div>

			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				<div class="space-y-3">
					<div>
						<span class="block text-sm font-medium text-gray-700 mb-1">Dirección</span>
						<div class="flex items-start space-x-2">
							<Icon name="MapPin" size={16} class="text-gray-400 mt-1 flex-shrink-0" />
							<div>
								<p class="text-gray-900 leading-relaxed">{address.address}</p>
								{address.alias && <p class="text-sm text-gray-500 mt-1">({address.alias})</p>}
							</div>
						</div>
					</div>

					<div>
						<span class="block text-sm font-medium text-gray-700 mb-1">ID de Dirección</span>
						<p class="text-gray-900">{address.id}</p>
					</div>

					{address.latitude && address.longitude && (
						<div>
							<span class="block text-sm font-medium text-gray-700 mb-1">Coordenadas</span>
							<div class="text-sm text-gray-600">
								<div>Lat: {address.latitude}</div>
								<div>Lng: {address.longitude}</div>
							</div>
						</div>
					)}
				</div>

				<div class="space-y-3">
					<div>
						<span class="block text-sm font-medium text-gray-700 mb-2">Información de Contacto</span>
						<div class="space-y-2">
							{customer.phones.length > 0 && (
								<div class="flex items-center space-x-2 text-sm text-gray-600">
									<Icon name="Phone" size={14} />
									<span>{customer.phones[0].phone}</span>
								</div>
							)}
							{customer.emails.length > 0 && (
								<div class="flex items-center space-x-2 text-sm text-gray-600">
									<Icon name="Mail" size={14} />
									<span class="break-all">{customer.emails[0].email}</span>
								</div>
							)}
						</div>
					</div>

					<div class="text-sm text-gray-500">
						<div>{customer.phones.length} teléfono(s)</div>
						<div>{customer.emails.length} email(s)</div>
					</div>
				</div>
			</div>
		</div>
	);
}

export function SearchBox(props: { action: string; value: string; placeholder: string }) {
	return (
		<form action={props.action} method="get" class="relative">
			<div class="relative">
				<div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
					<Icon name="Search" size={20} class="text-gray-400" />
				</div>
				<input
					type="text"
					name="q"
					value={props.value}
					placeholder={props.placeholder}
					autofocus
					class="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white shadow-sm"
				/>
				{props.value && (
					<a
						href={props.action}
						class="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-gray-600 transition-colors"
						aria-label="Limpiar búsqueda"
					>
						<Icon name="X" size={20} class="text-gray-400" />
					</a>
				)}
			</div>
		</form>
	);
}

export interface PaginationData {
	page: number;
	limit: number;
	total: number;
	totalPages: number;
}

function visiblePages(current: number, total: number, mobile: boolean): number[] {
	const pages: number[] = [];
	if (mobile) {
		if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
		if (current > 2) {
			pages.push(1);
			if (current > 3) pages.push(-1);
		}
		for (let i = Math.max(1, current - 1); i <= Math.min(total, current + 1); i++) pages.push(i);
		if (current < total - 1) {
			if (current < total - 2) pages.push(-1);
			pages.push(total);
		}
		return pages;
	}
	const delta = 2;
	if (current - delta > 1) {
		pages.push(1);
		if (current - delta > 2) pages.push(-1);
	}
	for (let i = Math.max(1, current - delta); i <= Math.min(total, current + delta); i++) pages.push(i);
	if (current + delta < total) {
		if (current + delta < total - 1) pages.push(-1);
		pages.push(total);
	}
	return pages;
}

export function Pagination(props: { pagination: PaginationData; href: (page: number) => string }) {
	const { page, limit, total, totalPages } = props.pagination;
	const hasPrev = page > 1;
	const hasNext = page < totalPages;
	const nav = 'disabled:opacity-50 disabled:cursor-not-allowed';
	const disabled = 'opacity-50 cursor-not-allowed pointer-events-none';
	return (
		<>
			<div class="hidden md:flex items-center justify-between px-4 py-3 bg-white border border-gray-200 rounded-lg">
				<div class="flex items-center text-sm text-gray-700">
					<span>
						Mostrando <span class="font-medium">{(page - 1) * limit + 1}</span> a{' '}
						<span class="font-medium">{Math.min(page * limit, total)}</span> de <span class="font-medium">{total}</span>{' '}
						resultados
					</span>
				</div>
				<div class={`flex items-center space-x-1 ${nav}`}>
					<a
						href={props.href(page - 1)}
						class={`relative inline-flex items-center px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-l-md hover:bg-gray-50 ${hasPrev ? '' : disabled}`}
					>
						<Icon name="ChevronLeft" size={16} />
						<span class="sr-only">Anterior</span>
					</a>
					{visiblePages(page, totalPages, false).map((p) =>
						p === -1 ? (
							<span class="relative inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300">...</span>
						) : (
							<a
								href={props.href(p)}
								class={`relative inline-flex items-center px-4 py-2 text-sm font-medium ${
									page === p ? 'text-blue-600 bg-blue-50 border-blue-500' : 'text-gray-500 bg-white border-gray-300 hover:bg-gray-50'
								} border`}
							>
								{p}
							</a>
						)
					)}
					<a
						href={props.href(page + 1)}
						class={`relative inline-flex items-center px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-r-md hover:bg-gray-50 ${hasNext ? '' : disabled}`}
					>
						<span class="sr-only">Siguiente</span>
						<Icon name="ChevronRight" size={16} />
					</a>
				</div>
			</div>

			<div class="md:hidden bg-white border border-gray-200 rounded-lg">
				<div class="px-4 py-3 text-center border-b border-gray-200">
					<span class="text-sm text-gray-700">
						<span class="font-medium">{page}</span> de <span class="font-medium">{totalPages}</span> páginas{' '}
						<span class="text-gray-500">({total} resultados)</span>
					</span>
				</div>
				<div class="flex items-center justify-between px-4 py-3">
					<a
						href={props.href(page - 1)}
						class={`flex items-center justify-center px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 min-w-[44px] ${hasPrev ? '' : disabled}`}
					>
						<Icon name="ChevronLeft" size={18} />
						<span class="sr-only">Anterior</span>
					</a>
					<div class="flex items-center space-x-1 flex-1 justify-center">
						{visiblePages(page, totalPages, true).map((p) =>
							p === -1 ? (
								<span class="relative inline-flex items-center px-2 py-2 text-sm font-medium text-gray-700 bg-white">...</span>
							) : (
								<a
									href={props.href(p)}
									class={`relative inline-flex items-center px-2 py-2 text-sm font-medium ${
										page === p
											? 'text-blue-600 bg-blue-50 border border-blue-500'
											: 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
									} rounded min-w-[36px] justify-center`}
								>
									{p}
								</a>
							)
						)}
					</div>
					<a
						href={props.href(page + 1)}
						class={`flex items-center justify-center px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 min-w-[44px] ${hasNext ? '' : disabled}`}
					>
						<Icon name="ChevronRight" size={18} />
						<span class="sr-only">Siguiente</span>
					</a>
				</div>
			</div>
		</>
	);
}
