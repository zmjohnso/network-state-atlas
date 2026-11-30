import type { WayLevel } from './types';

/** Wording for the page of each level. Titles are shown with the site name after them. */
export const LEVEL_PAGES: Record<WayLevel, { heading: string; title: string; description: string }> = {
	online: {
		heading: 'Communities you can join online',
		title: 'Join a network state or digital community online',
		description:
			'Routes for taking part online in network states, digital communities and more, each with its source and check date.'
	},
	try: {
		heading: 'Communities you can visit or try',
		title: 'Visit popup cities and intentional communities',
		description:
			'Ways to visit or try popup cities, intentional communities and more for up to six weeks, each with its source and check date.'
	},
	stay: {
		heading: 'Places to stay for longer than six weeks',
		title: 'Longer stays in popup cities and intentional communities',
		description: 'Routes for living in a community for longer than six weeks, each with its source and check date.'
	},
	relocate: {
		heading: 'Communities you can move to',
		title: 'Move to an intentional community or charter city',
		description:
			'Routes for moving to an intentional community, charter city or other new community, each with its source and check date.'
	}
};
