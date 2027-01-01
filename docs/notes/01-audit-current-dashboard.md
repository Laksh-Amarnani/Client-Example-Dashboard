# Notes 01: how the audit was measured

Results are in `AUDIT.md`. No application code changed. Scripts and screenshots were temporary and are not in the repo.

## Repeating the measurements
- Run the app from a virtual environment outside the repo: `pip install streamlit pandas plotly`, then `streamlit run app.py --server.headless true`. It must start from the repo root because `load_data` reads `train.csv` by relative path.
- Script timings: `streamlit.testing.v1.AppTest.from_file("app.py")`; one `run()` for first run, a second for the cached rerun. Setting the Year filter to `[]` reproduces the crash.
- Speed scores: `npx lighthouse <url> --only-categories=performance,accessibility`, three runs, median.
- Phone view: 390x844 browser window. "Throttled" used 1.6 Mbps down, 150 ms latency, 4x CPU slowdown.
- "Charts visible" means the text "Sales by Category" appeared.

## Gotchas
- Cold start: leave the site untouched for 20 minutes and make the browser visit the first request. Any earlier request, including a health check, wakes it.
- Local download size (9.9 MB) is uncompressed and the live one (1.1 MB) is compressed. Do not compare them.
- Check colours with both light and dark system settings. The app looks correct only in dark mode.
- Local Lighthouse performance varied from 17 to 62, so use the median.
