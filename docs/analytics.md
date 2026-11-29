# Analytics

The site records page views and clicks on links to communities with [Umami Cloud](https://umami.is). Only visits on `networkstateatlas.com` and `www.networkstateatlas.com` are counted.

## Exclude your own visits

In the browser console on each of those two addresses, in each browser and device you use:

```js
localStorage.setItem('umami.disabled', 1)
```

## Save history monthly

The free plan keeps 6 months of history, so export it before it disappears.

1. In Umami's data settings, export a range covering the previous month. If only "last 30 days" is offered, export at least every 30 days. When combining exports that overlap, drop repeated rows by these columns:
   - `website_event.csv`: `event_id`
   - `event_data.csv`: `event_id` and `data_key` together, since one click has a row for each detail
   - `session_data.csv`: `session_id` and `data_key` together
2. Save `website_event.csv`, `session_data.csv` and `event_data.csv` in a dated folder in private storage.

Never commit these files to this repo. `website_event.csv` includes visitors' country, city and browser.

## Count clicks per community

In `event_data.csv`, take the rows where `event_name` is `outbound-click` and `data_key` is `community`, and count them by `string_value`.

The rows for `kind` (which link) and `level` (a route's commitment) share the click's `event_id`.
