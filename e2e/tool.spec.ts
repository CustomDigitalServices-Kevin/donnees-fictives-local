import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import * as XLSX from "xlsx";
import { accessible, fits, openApp } from "./helpers";

async function download(page: Page, index = 0) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByTestId("download").nth(index).click(),
  ]);
  return { name: file.suggestedFilename(), content: await readFile(await file.path()) };
}

for (const language of ["fr", "en"] as const) {
  test("FICHE: exports 100, 500 and 2,000 linked rows, " + language, async ({ page }) => {
    await openApp(page, language);
    await page.getByTestId("year").fill("2025");
    await page.getByTestId("count-Customers").fill("100");
    await page.getByTestId("count-Orders").fill("500");
    await page.getByTestId("count-OrderLines").fill("2 000");
    await expect(page.getByTestId("links")).toContainText(/4.500/);
    const { name, content } = await download(page);
    expect(name).toBe(`commerce-${language === "fr" ? "FR" : "GB"}-2025.xlsx`);
    const book = XLSX.read(content);
    const sizes = book.SheetNames.map((sheet) => {
      const found = book.Sheets[sheet];
      return found ? XLSX.utils.sheet_to_json(found).length : 0;
    });
    expect(sizes).toEqual([100, 40, 500, 2000]);
    await page.getByTestId("show-Orders").click();
    await accessible(page);
    await fits(page);
    await page.screenshot({
      path: `test-results/filled-${language}-${String(page.viewportSize()?.width)}.png`,
      fullPage: true,
    });
  });
}

test("shows the six domains and exports every other format", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openApp(page);
  for (const domain of ["commerce", "hr", "finance", "support", "logistics", "training"]) {
    await page.getByTestId("domain").selectOption(domain);
    await expect(page.getByTestId("links")).toBeVisible();
  }
  // Chromium drops downloads that follow each other too fast: one per format.
  for (const format of ["csv", "json", "sql", "powerapps"]) {
    await page.getByTestId("format").selectOption(format);
    expect((await download(page)).content.length).toBeGreaterThan(100);
  }
  await page.getByTestId("copy").click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(/^ClearCollect\(Formations;/);
  await page.getByTestId("separator-comma").click();
  await page.getByTestId("copy").click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toMatch(/^ClearCollect\(Formations,/);
  await page.getByTestId("format").selectOption("sql");
  await page.getByTestId("dialect-standard").click();
  expect((await download(page)).content.toString()).toContain('CREATE TABLE "Formations"');
});

test("hides a column, explains problems and stays usable at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page);
  await page.getByTestId("columns-Customers").click();
  await expect(page.getByTestId("column-Customers-CustomerId")).toBeDisabled();
  await page.getByTestId("column-Customers-Phone").uncheck();
  await expect(page.getByTestId("preview")).not.toContainText("Telephone");
  await page.getByTestId("count-OrderLines").fill("10");
  await expect(page.locator("#count-OrderLines-note")).toContainText("Commandes");
  await expect(page.getByTestId("preview")).toHaveCount(0);
  await page.getByTestId("count-OrderLines").fill("500");
  await expect(page.getByTestId("preview")).toBeVisible();
  await page.getByTestId("seed").fill("abc");
  await expect(page.locator("#seed-note")).toContainText("999");
  await page.getByTestId("shuffle").click();
  await expect(page.getByTestId("preview")).toBeVisible();
  await accessible(page);
  await fits(page);
});
