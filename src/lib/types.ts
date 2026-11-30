export type CategoryType =
	| 'network-state'
	| 'network-city'
	| 'popup-city'
	| 'charter-city'
	| 'intentional-community'
	| 'digital-community'
	| 'special-economic-zone';

export type StatusType = 'concept' | 'forming' | 'active' | 'inactive';

export interface CommunityLocation {
	hasPhysical: boolean;
	coordinates?: [number, number]; // [lat, lng]
	label: string;
}

export interface CommunityLinks {
	website?: string;
	twitter?: string;
	discord?: string;
	telegram?: string;
	github?: string;
}

export type WayLevel = 'online' | 'try' | 'stay' | 'relocate';

/** One route into a community, grouped by the commitment it asks. */
export interface Way {
	level: WayLevel;
	summary: string;
	url: string; // supports the claim and is where to act
	checked: string; // YYYY-MM-DD the page was read
	start?: string;
	end?: string;
	place?: string;
}

export interface Community {
	slug: string;
	name: string;
	category: CategoryType;
	tagline: string;
	description: string;
	founded: number;
	status: StatusType;
	location: CommunityLocation;
	focus: string[];
	size: string;
	links: CommunityLinks;
	joinInfo: string;
	lastUpdated: string;
	ways?: Way[];
}

// Keys are in level order, from least to most commitment
export const LEVEL_LABELS: Record<WayLevel, string> = {
	online: 'Join online',
	try: 'Try it',
	stay: 'Stay a while',
	relocate: 'Relocate'
};

export const LEVEL_HINTS: Record<WayLevel, string> = {
	online: 'Take part without going anywhere',
	try: 'Visit for up to six weeks',
	stay: 'Live there for longer than six weeks',
	relocate: 'Move with no end date'
};

export const CATEGORY_LABELS: Record<CategoryType, string> = {
	'network-state': 'Network State',
	'network-city': 'Network City',
	'popup-city': 'Popup City',
	'charter-city': 'Charter City',
	'intentional-community': 'Intentional Community',
	'digital-community': 'Digital Community',
	'special-economic-zone': 'Special Economic Zone'
};

export const CATEGORY_COLORS: Record<CategoryType, string> = {
	'network-state': '#3b82f6',
	'network-city': '#8b5cf6',
	'popup-city': '#f59e0b',
	'charter-city': '#10b981',
	'intentional-community': '#ec4899',
	'digital-community': '#6366f1',
	'special-economic-zone': '#14b8a6'
};

export const STATUS_LABELS: Record<StatusType, string> = {
	concept: 'Concept',
	forming: 'Forming',
	active: 'Active',
	inactive: 'Inactive'
};
