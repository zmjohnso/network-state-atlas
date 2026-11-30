import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageLoad } from './$types';
import { LEVEL_LABELS, type Community, type WayLevel } from '$lib/types';
import communitiesData from '$lib/data/communities.json';

export const entries: EntryGenerator = () => Object.keys(LEVEL_LABELS).map((level) => ({ level }));

export const load: PageLoad = async ({ params }) => {
	if (!Object.hasOwn(LEVEL_LABELS, params.level)) {
		throw error(404, 'Page not found');
	}

	return { level: params.level as WayLevel, communities: communitiesData as Community[] };
};
