import type { Community, Way, WayLevel } from './types';

export type Timing = 'now' | 'upcoming' | 'undated' | 'past';

export interface Route {
	community: Community;
	way: Way;
}

// Dates are YYYY-MM-DD strings, which sort correctly as text. Parsing them into
// Date objects would shift days across time zones.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The visitor's calendar day. */
export function localDate(now: Date): string {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function timingOf(way: Way, today: string): Timing {
	if (!way.start || !way.end) return 'undated';
	if (way.end < today) return 'past';
	return way.start > today ? 'upcoming' : 'now';
}

function compareRoutes(a: Route, b: Route, today: string): number {
	// Current and upcoming editions, then undated routes, then ended editions
	const rank = ({ way }: Route) => {
		if (!way.start) return 1;
		return timingOf(way, today) === 'past' ? 2 : 0;
	};
	const group = rank(a);
	const byRank = group - rank(b);
	if (byRank !== 0) return byRank;

	let byDate = 0;
	if (group === 0) byDate = a.way.start!.localeCompare(b.way.start!);
	if (group === 2) byDate = b.way.end!.localeCompare(a.way.end!);
	return byDate || a.community.name.localeCompare(b.community.name);
}

/** Routes of communities that are not inactive, grouped by level and put in display order. */
export function groupRoutes(communities: Community[], today: string): Record<WayLevel, Route[]> {
	const groups: Record<WayLevel, Route[]> = { online: [], try: [], stay: [], relocate: [] };

	for (const community of communities) {
		if (community.status === 'inactive') continue;
		for (const way of community.ways ?? []) groups[way.level].push({ community, way });
	}
	for (const routes of Object.values(groups)) routes.sort((a, b) => compareRoutes(a, b, today));

	return groups;
}

/** The grouped routes that can still be taken: those without ended editions. */
export function openRoutes(communities: Community[], today: string): Record<WayLevel, Route[]> {
	const groups = groupRoutes(communities, today);
	for (const level of Object.keys(groups) as WayLevel[]) {
		groups[level] = groups[level].filter(({ way }) => timingOf(way, today) !== 'past');
	}
	return groups;
}

export function unmappedCommunities(communities: Community[]): Community[] {
	return communities
		.filter((c) => c.status !== 'inactive' && !c.ways?.length)
		.sort((a, b) => a.name.localeCompare(b.name));
}

/** True when a claim was checked more than 12 months before today. */
export function isStale(checked: string, today: string): boolean {
	const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
	return checked < yearAgo;
}

function dateParts(iso: string) {
	const [year, month, day] = iso.split('-').map(Number);
	return { year, month: MONTHS[month - 1], day };
}

export function formatDate(iso: string): string {
	const { year, month, day } = dateParts(iso);
	return `${month} ${day}, ${year}`;
}

export function formatDateRange(start: string, end: string): string {
	if (start === end) return formatDate(start);

	const from = dateParts(start);
	const to = dateParts(end);
	if (from.year !== to.year) return `${formatDate(start)} to ${formatDate(end)}`;

	const endText = from.month === to.month ? `${to.day}` : `${to.month} ${to.day}`;
	return `${from.month} ${from.day} to ${endText}, ${to.year}`;
}

export function lastHeld(end: string): string {
	const { year, month } = dateParts(end);
	return `Last held ${month} ${year}`;
}
