# Search pages for people looking for a way to act

## Intent

Bring in people searching for a way to act, such as visiting or moving to a community, and put routes in front of them. This is the atlas's difference from plain directories, and more of the right visitors is the base for earning money later.

Today the home page has no heading and about 33 words of text, one page covers all four kinds of commitment, and unknown addresses return the home page as if it exists.

## Goals

- A page for each commitment level, built from existing route data.
- Titles, headings and descriptions that say what a visitor can do.
- A home page that leads into the routes.
- A real "not found" page.
- A described GitHub repository.

## Non-goals

- Pages by kind of community or year. An ecovillage page is the first candidate once Search Console shows demand.
- New routes or community text, link building, or a plan for regular outreach.
- Any promise about ranking.

## Anti-goals

It has failed if a page claims more than the data shows, offers inactive communities or ended editions as ways in, or makes the map unusable on a phone.

## Approaches

1. **Sharpen existing pages.** Least work, but one Ways Out page has to answer four different needs.
2. **Also add a page per commitment level (chosen).** Matches intent, needs no extra upkeep and uses what sets the atlas apart. People may search by kind of place more than commitment.
3. **Also add pages by kind and year.** Closest to likely wording, but several would be thin and dated pages need upkeep.

Home page: **a strip above the map (chosen)**, over a closable card (covers the map) or content below the map (easily missed).

## Home page

A strip between the header and the map, in the prerendered HTML:

- Heading: `Find a way out`
- Text: `Network states, popup cities and intentional communities, with sourced routes into them.`
- Four links with counts: `Join online (n)`, `Try it (n)`, `Stay a while (n)`, `Relocate (n)`, each to its level page.

Counts come from the data: routes of communities that are not inactive, leaving out ended editions. Like the other dates on the site, they use the build date until the browser supplies today's.

The same wording appears on phones and computers, with links wrapping. (The mockup showed shorter phone wording; one version is simpler.) The map fills the rest of the screen without page scrolling at normal text size. On short screens or with large text, the map keeps a usable height and the page scrolls.

- Title: `Network State Atlas: find a way into a new community`
- Description: `Find a way out: sourced routes into network states, popup cities and intentional communities.`

## Level pages

| Address | Heading | Title, followed by ` \| Network State Atlas` |
|---|---|---|
| `/ways-out/online` | Communities you can join online | Join a network state or digital community online |
| `/ways-out/try` | Communities you can visit or try | Visit popup cities and intentional communities |
| `/ways-out/stay` | Places to stay for longer than six weeks | Longer stays in popup cities and intentional communities |
| `/ways-out/relocate` | Communities you can move to | Move to an intentional community or charter city |

Each shows its level's existing hint, the same route cards in the same order as Ways Out (ended editions last and labelled), and links to the other levels and to Ways Out. An empty level says `Nothing mapped here yet.` Each has its own description and canonical address and is in the sitemap.

Ways Out keeps all routes, and each section heading links to its level page. Level headings on community profiles do the same. Clicks on route links are recorded as they are now.

## Community profiles

A community with at least one route that has not ended gets the title `{name}: ways to join | Network State Atlas` and the description `Ways into {name}: {its open level names}. {tagline}`. Others keep today's title and description.

## Not found

An unknown address returns status 404 with a page in the site's style saying it was not found, linking to the home page, Ways Out and the Directory. Real pages are unaffected.

## GitHub

- Description: `A map of ways into network states, popup cities and intentional communities.`
- Topics: `network-states`, `popup-cities`, `charter-cities`, `intentional-communities`, `ecovillages`, `open-data`, `sveltekit`

Set after the site change is merged.

## Done when

- Browser checks cover the four pages, home counts and links (ended and inactive left out), profile titles, the strip and map at phone width and large text, and the not-found page.
- Built pages and the sitemap include the four addresses.
- `npm run validate`, `npm test`, `npm run check` and `npm run build` pass.
- After release: the four pages load, an unknown address returns 404 on the live site, and the owner submits the sitemap in Search Console.

## Left to the builder

File layout, how the not-found page is produced, styling, the map's minimum height, and level page description wording, which must not claim more than the data shows.
