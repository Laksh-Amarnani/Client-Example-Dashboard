import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import * as XLSX from "xlsx";

const fixture = (name: string) => `tests/fixtures/${name}`;
const csv = (name: string, text: string) => ({ name, mimeType: "text/csv", buffer: Buffer.from(text) });
const upload = (page: Page, file: Parameters<ReturnType<Page["locator"]>["setInputFiles"]>[0]) =>
  page.locator("#file").setInputFiles(file);

let problems: string[];
test.beforeEach(async ({ page }) => {
  problems = [];
  // A blocked request or inline style shows up here.
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto("/");
});
test.afterEach(() => expect(problems).toEqual([]));

test("shows the sample without scripts", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("#cards")).toContainText("$2,261,537");
  await expect(page.locator("#charts svg.trend")).toBeVisible();
  await context.close();
});

test("fits a phone, filters and downloads", async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await expect(page.locator("#filters")).toBeHidden();
  await page.click("#filters-toggle");
  await page.selectOption('#filters select[name="region"]', "West");
  await expect(page.locator("#cards")).toContainText("$710,220");
  const download = page.waitForEvent("download");
  await page.click("#export");
  const lines = readFileSync(await (await download).path(), "utf8").trim().split("\r\n");
  expect(lines).toHaveLength(3140 + 1);
  await page.fill('input[name="from"]', "2030-01-01");
  await expect(page.locator("#nothing")).toBeVisible();
  await page.click("#clear");
  await expect(page.locator("#cards")).toContainText("$2,261,537");
});

test("retail sales file", async ({ page }) => {
  await upload(page, "train.csv");
  await expect(page.locator("#source")).toHaveText("Your file: train.csv");
  await expect(page.locator("#cards")).toContainText("$2,261,537");
  await expect(page.locator("#cards")).toContainText("4,922");
  await expect(page.locator("#page")).toContainText("9,800 rows");
});

test("messy file, as csv and as a two sheet workbook", async ({ page }) => {
  await upload(page, fixture("messy.csv"));
  await expect(page.locator("#cards")).toContainText("₹1,23,707");
  await page.click("#yours summary");
  await expect(page.locator("#notes")).toContainText("1 total row was left out");
  await expect(page.locator("#notes")).toContainText("1 repeated row was removed");
  await expect(page.locator("#notes")).toContainText("1 row with a blank or unreadable amount was left out");
  await page.check("#repeats");
  await expect(page.locator("#cards")).toContainText("₹1,23,907");

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Item", "Sales"], ["Rice", 120], ["Soap", 30]]), "April");
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Item", "Sales"], ["Oil", 7]]), "May");
  await upload(page, { name: "shop.xlsx", mimeType: "application/octet-stream", buffer: XLSX.write(book, { type: "buffer" }) });
  await page.selectOption("#sheet", "April");
  await expect(page.locator("#cards")).toContainText("$150");
});

test("file with no dates", async ({ page }) => {
  await upload(page, fixture("no-dates.csv"));
  await expect(page.locator("#cards")).toContainText("$550");
  await expect(page.locator("#charts")).not.toContainText("Sales over time");
  await page.click("#filters-toggle");
  await expect(page.locator('#filters select[name="category"]')).toBeVisible();
  await expect(page.locator('input[name="from"]')).toBeHidden();
});

test("unusual headings can be corrected", async ({ page }) => {
  await upload(page, fixture("odd-names.csv"));
  await expect(page.locator("#cards")).toContainText("$550");
  await page.click("#yours summary");
  await page.selectOption('#columns select[name="sales"]', "Daam Rate");
  await expect(page.locator("#cards")).toContainText("$350");
  await page.selectOption('#columns select[name="sales"]', "");
  await expect(page.locator("#cards")).toContainText("Rows");
});

for (const width of [375, 768, 1024, 1440]) {
  test(`layout holds at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const check = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      // A figure without spaces must sit on one line, inside its card.
      expect(
        await page.locator("#cards dd:not(.spark)").evaluateAll((all) =>
          all.filter((dd) => {
            const lines = dd.getBoundingClientRect().height / parseFloat(getComputedStyle(dd).lineHeight);
            return dd.scrollWidth > dd.clientWidth || (!dd.textContent!.includes(" ") && lines > 1.5);
          }).map((dd) => dd.textContent),
        ),
      ).toEqual([]);
    };
    await check();
    if (width < 768) await page.click("#filters-toggle");
    else {
      await expect(page.locator("#filters-toggle")).toBeHidden();
      const tops = await page.locator("#filters input, #filters select").evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top)));
      expect(new Set(tops).size).toBe(1);
    }
    const order = await page.locator("#cards, #charts > .panel, #table").evaluateAll((all) => all.map((el) => el.querySelector("h2")?.textContent ?? el.id));
    expect(order.slice(0, 3)).toEqual(["cards", "What stands out", "Sales over time"]);
    expect(order.at(-1)).toBe("table");
    expect(await page.locator(".scale span").count()).toBeGreaterThanOrEqual(3);
    expect(await page.locator(".scale span").count()).toBeLessThanOrEqual(4);

    const month = page.locator(".trend g").last();
    await month.hover();
    await expect(page.locator("#tip")).toContainText("Dec");
    await page.locator("h2").first().click();
    await expect(page.locator("#tip")).toBeHidden();
    await month.tap();
    await expect(page.locator("#tip")).toContainText("$");

    // Large rupee figures are the widest the cards have to hold.
    await upload(page, csv("crore.csv", "Order ID,Product,Category,Sales\nA,Pen,Stationery,₹12345678901\nB,Ink,Stationery,₹5"));
    await expect(page.locator("#title")).toHaveText("Your Sales Dashboard");
    await expect(page.locator("#cards")).toContainText("₹12,34,56,78,906");
    await check();
  });
}

test("the chart can be read from the keyboard", async ({ page }) => {
  // Tab from the control before it, as a keyboard user would.
  await page.locator('.trend').evaluate((el) => (el as unknown as HTMLElement).focus({ focusVisible: true } as FocusOptions));
  await expect(page.locator("#tip")).toHaveText("Dec 2025: $83,030");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#tip")).toHaveText("Nov 2025: $117,938");
  await page.keyboard.press("Home");
  await expect(page.locator("#tip")).toContainText("Jan 2022");
  await page.keyboard.press("Escape");
  await expect(page.locator("#tip")).toBeHidden();
  // A tap must show the tapped month, not jump to the latest.
  await page.locator(".trend g").first().tap();
  await expect(page.locator("#tip")).toContainText("Jan 2022");
});

test("the title can be renamed and comes back for the sample", async ({ page }) => {
  const demo = await page.locator("#title").textContent();
  await upload(page, fixture("messy.csv"));
  await expect(page.locator("#title")).toHaveText("Your Sales Dashboard");
  await page.locator("#title").fill("Corner Shop");
  await page.locator("#title").press("Enter");
  await expect(page).toHaveTitle("Corner Shop");
  await page.click("#back");
  await expect(page.locator("#title")).toHaveText(demo!);
});

const big = () =>
  csv("big.csv", ["Order Date,Order ID,Product,Category,Region,Sales"]
    .concat(Array.from({ length: 50_000 }, (_, i) => `${(i % 28) + 1}/${(i % 12) + 1}/2026,O${i},Item ${i % 800},Cat ${i % 6},R${i % 4},10`))
    .join("\n"));

test("50,000 rows, and cancel keeps the sample", async ({ page }) => {
  await upload(page, big());
  await page.click("#cancel");
  await expect(page.locator("#cards")).toContainText("$2,261,537");

  let start = Date.now();
  await upload(page, big());
  await expect(page.locator("#cards")).toContainText("$500,000", { timeout: 20_000 });
  console.log(`50,000 rows shown in ${Date.now() - start} ms`);
  await page.click("#filters-toggle");
  start = Date.now();
  await page.selectOption('#filters select[name="region"]', "R1");
  await expect(page.locator("#cards")).toContainText("$125,000");
  console.log(`50,000 rows filtered in ${Date.now() - start} ms`);
});

test("bad files say why and keep the current view", async ({ page }) => {
  for (const [file, message] of [
    [csv("a.pdf", "x"), "Please choose a CSV or Excel"],
    [csv("a.csv", ""), "no rows"],
    [csv("a.csv", "only,headings\n"), "no rows"],
    [csv("a.xlsx", "not a workbook"), "could not be opened"],
  ] as const) {
    await upload(page, file);
    await expect(page.locator("#message")).toContainText(message);
    await expect(page.locator("#cards")).toContainText("$2,261,537");
  }
});

test("nothing from the file leaves the browser", async ({ page, context }) => {
  const requests: string[] = [];
  context.on("request", (r) => requests.push(`${r.method()} ${new URL(r.url()).origin} ${r.url().includes("?")} ${r.postData() ?? ""}`));
  await upload(page, csv("private.csv", "Item,Sales\nSECRET-ITEM,5\nOther,2"));
  await expect(page.locator("#charts")).toContainText("SECRET-ITEM");
  for (const line of requests) expect(line).toBe("GET http://localhost:4179 false ");
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0);
  // The host header makes the browser refuse to send anything.
  expect(await page.evaluate(() => fetch("/").then(() => "sent", () => "blocked"))).toBe("blocked");
  problems = problems.filter((p) => !p.includes("Content Security Policy"));
});
