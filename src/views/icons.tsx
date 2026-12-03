import { raw } from 'hono/html';
import * as lucide from 'lucide-static';

export type IconName =
	| 'Users'
	| 'Wrench'
	| 'FileText'
	| 'ClipboardList'
	| 'Settings'
	| 'House'
	| 'User'
	| 'Mail'
	| 'Search'
	| 'X'
	| 'ChevronLeft'
	| 'ChevronRight'
	| 'Eye'
	| 'Calendar'
	| 'MapPin'
	| 'Phone'
	| 'Hash'
	| 'CreditCard'
	| 'ArrowLeft'
	| 'CircleAlert'
	| 'Package'
	| 'Calculator'
	| 'Tag'
	| 'Shield'
	| 'Zap'
	| 'Droplets'
	| 'Activity'
	| 'CircleCheck'
	| 'CircleX'
	| 'Clipboard'
	| 'Globe';

const ICONS: Record<IconName, string> = {
	Users: lucide.Users,
	Wrench: lucide.Wrench,
	FileText: lucide.FileText,
	ClipboardList: lucide.ClipboardList,
	Settings: lucide.Settings,
	House: lucide.House,
	User: lucide.User,
	Mail: lucide.Mail,
	Search: lucide.Search,
	X: lucide.X,
	ChevronLeft: lucide.ChevronLeft,
	ChevronRight: lucide.ChevronRight,
	Eye: lucide.Eye,
	Calendar: lucide.Calendar,
	MapPin: lucide.MapPin,
	Phone: lucide.Phone,
	Hash: lucide.Hash,
	CreditCard: lucide.CreditCard,
	ArrowLeft: lucide.ArrowLeft,
	CircleAlert: lucide.CircleAlert,
	Package: lucide.Package,
	Calculator: lucide.Calculator,
	Tag: lucide.Tag,
	Shield: lucide.Shield,
	Zap: lucide.Zap,
	Droplets: lucide.Droplets,
	Activity: lucide.Activity,
	CircleCheck: lucide.CircleCheck,
	CircleX: lucide.CircleX,
	Clipboard: lucide.Clipboard,
	Globe: lucide.Globe
};

const cache = new Map<string, string>();

export function Icon(props: { name: IconName; size?: number; class?: string }) {
	const size = props.size ?? 24;
	const key = `${props.name}|${size}|${props.class ?? ''}`;
	let svg = cache.get(key);
	if (!svg) {
		svg = ICONS[props.name]
			.trim()
			.replace(/\s*\n\s*/g, ' ')
			.replace(/width="24"/, `width="${size}"`)
			.replace(/height="24"/, `height="${size}"`)
			.replace(/class="([^"]*)"/, `class="$1 ${props.class ?? ''}" aria-hidden="true"`);
		cache.set(key, svg);
	}
	return raw(svg);
}
