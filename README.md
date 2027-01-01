# Sales dashboard

A sales dashboard that opens at once with sample data and builds one from your own CSV or Excel file. Everything happens in the browser; the file is never uploaded.

**Live link:** _add after deploying_

| Phone | Own file | Desktop |
|---|---|---|
| ![Sample on a phone](docs/screenshots/sample-phone.png) | ![Own file on a phone](docs/screenshots/own-file-phone.png) | ![Sample on a desktop](docs/screenshots/sample-desktop.png) |

## Run
Needs Node 22.

```
npm ci
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run test:e2e   # browser tests, needs Chrome
npm run build      # output in dist/
```

## Set up for a new client
1. Edit `src/brand.config.ts`: `clientName`, `mainColor`, `currency` (for example `INR`), `locale` (`en-IN` gives lakh grouping), `dayFirst`, `credit`, `siteUrl`. Replace `public/preview.png` (1200×630), the picture shown when the link is shared.
2. Replace `public/logo.svg`, or add another file and name it in `logo`.
3. To change the sample, replace `train.csv` (keep the headings listed in `build/plugin.ts`), run `python scripts/check-totals.py`, and update the figures in `tests/e2e/dashboard.spec.ts`. The build shifts the sample dates forward by 7 years.
4. `npm run build`, then check with `node scripts/serve.mjs` at http://localhost:4179.

A colour too pale to read stops the build.

## Deploy
- **Netlify (recommended):** build command `npm run build`, publish folder `dist`. Not yet tried: if the host tries to install `requirements.txt` and fails, deploy the `dist` folder by hand.
- **Vercel:** same settings, but copy the headers in `public/_headers` into a `vercel.json`.
- **GitHub Pages:** set `BASE_PATH=/<repo-name>/`. It cannot send the security headers, so the browser-enforced block on outgoing data is lost.

## Limits
`.csv` and `.xlsx` up to 50 MB and 200,000 rows. Headings must be in the first row. Numbers written as `1.234,56` are not read. Tested in Chrome only.

The original Streamlit version is `app.py` (`pip install -r requirements.txt`, then `streamlit run app.py`).
