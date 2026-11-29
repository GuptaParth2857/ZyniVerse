# Growth data-insight draft

This file is a **template**, not a report. Every value must be pasted from a
real console or server export before it is shared. Do not estimate, round up,
or invent numbers.

| Question | Metric to collect | Real source | Value | Owner | Cadence |
| --- | --- | --- | --- | --- | --- |
| Are installs turning into tracked anime? | First list add within 24h of install | Play Console / in-app event export | `TBD` | TBD | Weekly |
| Does import reduce the switching gap? | Import completions / import screen opens | Server list-import records | `TBD` | TBD | Weekly |
| Dub-first positioning working? | Dub Hub opens / active users | In-app event export | `TBD` | TBD | Weekly |
| Social loop working? | Hot takes posted / feed opens | Local + server feed export | `TBD` | TBD | Weekly |
| Communities sticky? | Community joins / Community Hub opens | Local club records (privacy-safe aggregate) | `TBD` | TBD | Weekly |
| Website converts to app? | Native deep-link opens / website sessions | Website analytics | `TBD` | TBD | Weekly |
| Review prompt healthy? | Prompt shown / rate tapped / never asked | AsyncStorage counters (on-device only) | `TBD` | TBD | Monthly |
| Ads not hurting experience? | Impressions, clicks, revenue, session length after ad | Ad network + Play Console | `TBD` | TBD | Weekly |

## Notes to fill after verification

- **Dub Drop**: record which Dub Hub entry points are tapped after the new Home
  card ships. Do not name a "most popular dub" until the data exists.
- **Switch moment**: measure `Sign in → Import → Community join → First hot take`
  as a funnel once events are available.
- **Play listing**: only use screenshots from this build and captions from
  `docs/growth/play-store-listing.md`.
- **Adsterra**: use the dashboard export, not memory, for any reported number.
- **Privacy**: do not export raw local hot takes or private club data; export
  counts only.

Nothing in this file should be published while a value still says `TBD`.
