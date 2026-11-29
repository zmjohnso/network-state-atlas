# Ways in: first research pass, 2026-11-28

18 entries checked. 26 routes added to 13 communities. A route was added only where its page was fetched and read. Statuses and `lastUpdated` were not changed.

How pages were read: a page-fetching agent read each one and quoted it. Afterwards, 20 of the 22 distinct source URLs were fetched a second time and searched for the key figures and dates. `twinoaks.org` and `twinoakscommunity.org` refuse that second script, so **spot-check the three Twin Oaks routes**.

## Routes added
| Entry | Routes | URLs read |
|---|---|---|
| network-school | stay | [apply](https://ns.com/apply). Length of stay is not stated, so `stay` is a judgment call |
| edge-esmeralda | try (past, 2026) | [edgeesmeralda.com](https://www.edgeesmeralda.com) |
| edge-city | try (Bhutan, Mar 2027), try (India, past) | [Bhutan](https://www.edgecity.live/bhutan2026), [India](https://www.edgecity.live/india26) |
| vitalist-bay | try (past, May 2026) | [booking](https://bookvitalistbay.vitalismfoundation.org/book) |
| viva-city | stay (past, 2025, 46 days) | [Luma](https://luma.com/viva-frontier-tower) |
| prospera | try, relocate | [visit](https://prospera.co/en/visit) |
| auroville | try, stay, relocate | [guest contribution](https://auroville.org/page/guest-contribution), [joining](https://auroville.org/page/joining-auroville-the-process) |
| findhorn | online, try x3 (one dated Dec 2026) | [findhorn.org](https://www.findhorn.org), [visit](https://www.visitecovillagefindhorn.uk/visit-us), [Experience Week](https://findhorn-foundation.secure.retreat.guru/experience-week-from-i-to-we-dec) |
| damanhur | try x3, relocate | [visit](https://damanhur.org/discover-damanhur/), [campus](https://damanhur.org/community-life-campus/), [New Life](https://damanhur.org/new-life/), [citizenship](https://damanhur.org/becoming-a-citizen-of-damanhur/) |
| christiania | relocate | [vacant homes](https://www.christiania.org/info/ledige-boliger/). Listings change often |
| twin-oaks | try x2, relocate | [home](https://www.twinoaks.org), [visitor program](https://www.twinoakscommunity.org/twinoaks-visits-60/visit-tour/visitor-program) |
| dancing-rabbit | try, relocate | [visit](https://www.dancingrabbit.org/visit/), [residency](https://www.dancingrabbit.org/ecovillage-life/residency-membership/) |
| penadexo | relocate | [contact](https://www.freecommune.org/contact-us/) |

Programmes that repeat several times a year are one undated route naming the sessions. One-off popup editions are dated routes.

## No route added
| Entry | Why |
|---|---|
| zuzalu | Site shows only a "beta" page |
| ipe-city | Fetched page held only its title |
| zuitzerland | Fetched page was empty |
| pop-up-city-asia | Certificate does not match the domain |
| common-ground | Certificate cannot be verified |

The first three may render their content with JavaScript, so a person with a browser may find routes there.

## Seen but not added
- **Edge City New York, May 15 to Jun 12, 2027:** only in a machine summary of the page, not in text that was read.
- **Dancing Rabbit work exchange:** page is headed 2025. Its visit page also keeps session details that match 2026 beside the 2027 dates used here.
- **Peñadexo volunteering:** the call was for summer 2026.
- **Próspera e-residency:** the join instructions mention it, but it was not on the pages read.
- **Damanhur online community, 6-month community programme:** linked pages not read.

## Worth a look
`zuzalu` and `pop-up-city-asia` are still `active` with no readable route. `viva-city` is `forming` but its website returns error 522.

## Second pass, 2026-11-28: the remaining 41

44 routes added to 30 communities. Together with the first pass, 43 of 54 non-inactive communities now have at least one route. Statuses and `lastUpdated` were not changed.

How pages were read: page-fetching agents read and quoted them. Sites that returned an empty JavaScript page (Ipê City, Zuitzerland, Liberland) were rendered in a headless browser. All 40 distinct new source URLs were then fetched again and searched for key words from each summary; Closer's chat link was confirmed separately. For a few pages (for example Afropolitan and Sark accommodation) those words are generic, so that second check is weak.

### What counted as a route
Something a person can do now, or a dated edition. Left out: investor and company routes, newsletter sign-ups, buying a token as an investment, and moves or homes that are announced but not open.

### Routes added
praxis, culdesac, afropolitan, liberland (incl. two dated December 2026 events), city-of-telosa, ipe-city (April 2027 village), infinita, moondao, blue-frontier, montelibero, dont-die, plumia (incl. past May 2026 summit), logos, free-madeira, spectra, cohere, porta-norte, tamera, ciudad-morazan, itana, closer, urbit, vitadao, forma, radicalxchange, free-state-project, liberstad, sark, small-farm-cities, zuitzerland (past May 2025 residency). Each route's source URL is in `communities.json`.

### No route added (11)
| Entry | Why |
|---|---|
| zuzalu | The rendered site is a directory of other spaces, with no stated way to join |
| satoshi-island | Connection fails with a TLS error |
| citydao | Connection refused |
| gelephu-mindfulness-city | Only a volunteer day that has passed |
| embassy-network | Site says it is being rebuilt |
| neom-the-line | Newsletter sign-up only |
| catawba-digital-economic-zone | Company registration only |
| dunia-cyber-city | Partner site does not mention it |
| konza-technopolis | Site visit booking refuses access; website link since removed |
| pop-up-city-asia | Certificate does not match the domain |
| common-ground | Certificate cannot be verified |

### Judgment calls to review
- Judged from thin pages: dont-die (terms unreadable), closer (a chat aimed at village founders), forma (no year, and "coming soon"), ciudad-morazan and montelibero's relocation page (undated or from 2022), small-farm-cities (no year).
- Liberstad's standard membership is under "Try it" because it offers visits and only "residency eligibility".
- Infinita's yearly pass is under "Stay a while".
- Cohere's summary notes that contributing members can be issued securities.

### Site problems found
- **Konza's website (`konza.go.ke`) is treated as compromised** and its link was removed. On 2026-11-28 its homepage source held links to gambling sites positioned off screen, which a visitor would not see. Do not fetch it again until the maintainer has cleared it.

### Data to revisit (not changed)
- moondao lists "5,000+ members"; its join page shows about 267 citizens.
- forma's location omits the residency in Bath, England.
- itana's own pages give both 2026 and 2027 for first residents.
- infinita's description was corrected: stays in the city are still offered.
