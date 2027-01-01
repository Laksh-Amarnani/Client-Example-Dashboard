# Audit: current Streamlit dashboard

Measured 2027-01-01. "Laptop" is the local Windows machine (Python 3.13, Streamlit 1.69.0, pandas 3.1.2, Plotly 7.3.0). "Live" is https://client-example-dashboard.onrender.com/. "Phone size" is a 390x844 browser window, not a real phone.

## Measurements
| What | Laptop | Live |
|---|---|---|
| Lighthouse mobile performance, median of 3 (runs) | 21 (62, 21, 17) | 25 (28, 25, 23) |
| Lighthouse accessibility | 98 | 98 |
| Largest contentful paint (LCP) | 17.0 s | 7.5 s |
| Total blocking time | 7.7 s | 1.6 s |
| Layout shift (CLS, good is under 0.1) | 0.28 | 0.40 |
| Downloaded | 9.9 MB (uncompressed) | 1.1 MB |
| Phone size, time until chart headings | 10.2 s (18.9 s on throttled network and CPU) | 18.1 s warm, 33.5 s cold (one visit each) |

LCP can be reported before the charts appear, so it understates the wait.

## What a shop owner sees
| Time | Live, cold | Live, warm | Laptop, throttled (1.6 Mbps, 150 ms, 4x slower CPU) |
|---|---|---|---|
| 1 s and 3 s | Render's black "waking up" screen with server log lines, or a 502 error page | Blank or grey placeholder bars | Blank |
| 10 s | Same | Blank page with a "Stop" button | Blank |
| After loading | Charts at 33.5 s, or never | A filter panel covering the page; behind it, headline numbers that are nearly invisible | Same |

## Causes of slowness
| Cause | Finding | Weight |
|---|---|---|
| Render cold start | Two tests, each after 20 idle minutes. Test 1: **502 Bad Gateway** page, no auto-retry, no dashboard within 240 s (a request about 5 minutes later took 17 s). Test 2: Render "waking up" screen, app page at 16.6 s, charts at 33.5 s. Cause of the 502 not determined (no access to Render logs) | High |
| Streamlit itself | Blank shell until scripts download and a live connection runs the Python. Main script file 2.3 MB uncompressed, icon font 375 KB | High |
| Heavy imports (per server start) | Two runs: streamlit 2.5 / 2.2 s, pandas 3.6 / 1.3 s, plotly 0.2 / 0.2 s | Medium |
| Data loading | Read and date conversion: 0.05 s median of 5. **Not a cause** | Low |
| Caching | Data is cached (`app.py:40`). Totals and 5 charts are rebuilt on every filter change: first run 2.55 s, rerun 0.43 s | Low |
| Charts | 5 interactive charts and a table on one page. Their separate browser cost: not measured | Medium |

## Flaws
| # | Problem | Evidence | Effect on the client | Fix | Priority |
|---|---|---|---|---|---|
| 1 | First visit shows an error page or a hosting company's log screen | Cold tests above (502 in 1 of 2) | Leaves at once, thinks it is broken or unfinished | Static site, no server | High |
| 2 | Headline numbers invisible on light-mode phones | `app.py:24-32` targets `metric-container`, which matches 0 elements; `app.py:35` forces a dark background. Readable only in dark mode | The main value cannot be read | Own light theme, fixed colours | High |
| 3 | Filter panel covers the screen on phones | `app.py:11`; seen at phone size | First thing seen is filter boxes, not sales | Filters closed or in the page | High |
| 4 | App crashes when all years are removed | `app.py:87`, `ValueError: attempt to get argmax of an empty sequence`. Other filters feed the same line | Red error in a sales demo | Empty-result message | High |
| 5 | Slow first view | Measurements above | Gone after 3 s | Pre-built sample page | High |
| 6 | Only one dataset, no upload | `app.py:42`, fixed column names throughout | Cannot see their own sales, so no reason to pay | Upload and column detection | High |
| 7 | Chart labels unreadable; product names missing | Phone-size view in light mode: axis and product labels dark on dark; `app.py:161` also cuts names at 45 characters | Charts mean nothing | Light theme, readable labels | High |
| 8 | Subtitle and credit text nearly invisible | `app.py:80`, `67-68` | Looks unfinished | Contrast 4.5:1 | Medium |
| 9 | Page jumps while loading | CLS 0.40 live | Mis-taps | Fixed chart heights | Medium |
| 10 | Technical wording and an untrue claim | "Python & Streamlit", "Real-time" (`app.py:80`, `68`, `258`); the data is a fixed file | Confuses, lowers trust | Plain words | Medium |
| 11 | Green up-arrows that mean nothing | `app.py:91-97` use `delta` for plain labels | Reads as "sales are up" | Remove | Medium |
| 12 | Too much on one phone screen | 5 charts, table, 4 filters; page is 3,706 px tall | Overwhelms | 4 charts, plain cards | Medium |
| 13 | Chart toolbars clutter the screen | Seen over each chart at phone size | Accidental zooming | No toolbars | Medium |
| 14 | Currency and date order are fixed | `app.py:43-44`, `91`, `95`, `126` | Wrong for an Indian client | Config file and date detection | Medium |
| 15 | Sample data is old and names customers | 2015 to 2018; `app.py:251` shows `Customer Name` | Looks stale; privacy doubt | Drop names; decide on dates | Medium |
| 16 | Versions not fixed | `requirements.txt` lists 3 names only | A redeploy can break the look, as in flaw 2 | Lock versions | Medium |
| 17 | No README or tests | Repo has 3 files | Hard to hand over | Add both | Low |

## Not measured
- A real phone or mobile network.
- Render's logs, plan and server memory.
- Why the first visit returned 502, and the "up to 2 minutes" you reported.
- Live server time versus browser time.

## Options
| | (a) Improve Streamlit | (b) Static in-browser app |
|---|---|---|
| Server errors and cold start | Remain on a sleeping server; a paid plan may help | Gone |
| First view | Still waits for scripts and a connection | Numbers are in the page itself |
| Client files | Sent to your server | Stay on the device |
| Effort | Low for flaws 2, 3, 4 | Higher: a rebuild |
| Lighthouse 90+ | Unlikely from these figures (not tested) | Realistic (not yet proven) |

**Recommendation: (b).** Nothing found argues against it. Its limit is that very large files depend on the client's device.

Flaws 2, 3 and 4 are small edits to `app.py` that would improve the live link while the new app is built. That is outside this plan and needs your yes.

## Short build plan
1. Set up branch `instant-dashboard`, hook and empty static site.
2. Data engine: read, clean, detect columns, totals and insights, with tests.
3. Instant sample dashboard with light theme and branding file.
4. Upload for CSV and Excel with sheet and column choosers.
5. Meet speed targets, test 5 files, write README, push the branch.

**Stopped here for your approval.**

## After the rebuild
Measured the same day on the laptop, serving the production build with its headers. The new site is not deployed, so there are no live figures.

| What | Before (laptop) | Before (live) | After (laptop) | Target |
|---|---|---|---|---|
| Lighthouse mobile performance, median of 3 | 21 | 25 | 100 | 90+ met |
| Lighthouse accessibility | 98 | 98 | 100 | 90+ met |
| Largest contentful paint | 17.0 s | 7.5 s | 0.97 s | under 2.5 s met |
| Layout shift | 0.28 | 0.40 | 0.00 | under 0.1 met |
| Downloaded on first view | 9.9 MB | 1.1 MB | 12 KB | |
| Charts visible on the throttled phone size | 18.9 s | not measured | 0.76 s | |
| 50,000 rows shown / filtered | not possible | not possible | 1.1 s / 48 ms | under 10 s / 500 ms met |

- The first filter on the throttled phone size took 1.8 s, because the sample rows download then.
- Still not measured: a real phone, a live host, browsers other than Chrome.
- The 50,000 row file had six columns; wider files will be slower.
