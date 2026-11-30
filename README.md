# Network State Atlas

An interactive map and directory of network states, charter cities, intentional communities, and other emerging communities around the world.

## Tech Stack

- SvelteKit 2 / Svelte 5
- Leaflet with marker clustering
- TypeScript

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Data

Community data lives in `src/lib/data/communities.json`. Each community includes location coordinates, category, status, and links.

## License

- Community data, `src/lib/data/communities.json`, is licensed under [CC BY 4.0](src/lib/data/LICENSE).
- Everything else is licensed under [MIT](LICENSE), apart from what is listed below.

When you reuse the data, credit it like this and say if you changed it:

> Data from Network State Atlas (https://networkstateatlas.com), CC BY 4.0

Not included in either license:

- The Network State Atlas name, `static/favicon.ico` and `static/og-image.png`.
- Community names, logos and quoted words, including taglines, which belong to their owners.
- Map tiles, which come from [OpenStreetMap](https://www.openstreetmap.org/copyright).

Contributions to the data or code are accepted under the same terms.
