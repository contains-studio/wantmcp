// Screenshots of mock.html, light and dark: node shoot.mjs (run where @playwright/test is installed, e.g. from apps/web).
import { chromium } from "@playwright/test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
const here = dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch();
for (const theme of ["light", "dark"]) {
  const page = await b.newPage({ viewport: { width: 1300, height: 1000 }, deviceScaleFactor: 2, colorScheme: theme });
  await page.goto(pathToFileURL(join(here, "mock.html")).href);
  await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
  for (const id of ["product", "selection", "saved"]) await page.locator(`#${id}`).screenshot({ path: join(here, `${id}-${theme}.png`) });
  await page.close();
}
await b.close();
