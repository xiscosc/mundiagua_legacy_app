import type { Child } from 'hono/jsx';
import { Icon, type IconName } from './icons.tsx';

const NAVIGATION: { name: string; href: string; icon: IconName }[] = [
	{ name: 'Dashboard', href: '/', icon: 'House' },
	{ name: 'Clientes', href: '/customers', icon: 'Users' },
	{ name: 'Averías', href: '/interventions', icon: 'ClipboardList' },
	{ name: 'Presupuestos', href: '/quotes', icon: 'FileText' },
	{ name: 'Reparaciones', href: '/repairs', icon: 'Wrench' },
	{ name: 'Reparaciones de Motor', href: '/engine-repairs', icon: 'Settings' }
];

const isCurrent = (path: string, href: string) => (href === '/' ? path === '/' : path.startsWith(href));

export function Layout(props: { title: string; path: string; children: Child }) {
	return (
		<html lang="es">
			<head>
				<meta charset="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<meta name="robots" content="noindex, nofollow" />
				<link rel="icon" href="/favicon.ico" />
				<link rel="stylesheet" href="/styles.css" />
				<title>{props.title}</title>
			</head>
			<body class="min-h-screen">
				<div class="min-h-screen bg-gray-50">
					<input type="checkbox" id="mobile-menu" class="peer hidden" />

					<label for="mobile-menu" class="lg:hidden fixed inset-0 z-50 bg-black/50 hidden peer-checked:block"></label>

					<div class="fixed inset-y-0 left-0 z-50 w-64 bg-white lg:bg-white/80 lg:backdrop-blur-sm shadow-lg border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 -translate-x-full peer-checked:translate-x-0">
						<div class="flex flex-col h-full">
							<div class="flex items-center justify-between p-6 border-b border-gray-200">
								<div class="flex items-center space-x-3">
									<div class="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
										<span class="text-white font-bold text-sm">M</span>
									</div>
									<div>
										<h1 class="text-lg font-semibold text-gray-900">Mundiagua</h1>
										<p class="text-xs text-gray-500">Área de Gestión</p>
									</div>
								</div>
								<label for="mobile-menu" class="lg:hidden p-2 cursor-pointer" aria-label="Cerrar menú">
									<Icon name="X" size={24} />
								</label>
							</div>

							<nav class="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
								<a
									href="http://gmail.mundiaguabalear.com"
									target="_blank"
									rel="noopener noreferrer"
									class="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700 text-xs font-medium hover:bg-red-100 transition-colors"
								>
									<Icon name="Mail" size={14} class="shrink-0" />
									<span>Gmail Mundiagua</span>
								</a>
								{NAVIGATION.map((item) => (
									<a
										href={item.href}
										class={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
											isCurrent(props.path, item.href) ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
										}`}
									>
										<Icon name={item.icon} size={18} />
										<span>{item.name}</span>
									</a>
								))}
							</nav>

						</div>
					</div>

					<div class="lg:pl-64">
						<div class="lg:hidden bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
							<label for="mobile-menu" class="p-2 rounded-lg hover:bg-gray-100 cursor-pointer" aria-label="Abrir menú">
								<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
								</svg>
							</label>
							<div class="flex items-center space-x-2">
								<div class="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
									<span class="text-white font-bold text-xs">M</span>
								</div>
								<span class="font-semibold text-gray-900">Mundiagua</span>
							</div>
							<div class="w-10"></div>
						</div>

						<main class="p-4 lg:p-8">{props.children}</main>
					</div>
				</div>
			</body>
		</html>
	);
}
