import { chromium, devices, webkit } from "playwright";
import { expect, it } from "vitest";
import { BASE, Client, SEED_PASSWORD, resetRateLimits } from "./helpers.ts";

const matrix = [
  ["Desktop Chrome", "Desktop Chrome", chromium],
  ["Android Chrome", "Pixel 7", chromium],
  ["LINE webview simulation", "Pixel 7", chromium],
  ...(process.env.TEST_WEBKIT === "1" ? [["iPhone Safari", "iPhone 13", webkit], ["iPad Safari", "iPad (gen 7)", webkit]] as const : []),
] as const;

for (const [name, device, engine] of matrix) {
  it(`opens learner destinations without overflow in ${name} emulation`, async () => {
    await resetRateLimits();
    const learner = new Client();
    await learner.login("learner@upskill.test", SEED_PASSWORD);
    const browser = await engine.launch();
    try {
      const preset = devices[device]!;
      expect(preset).toBeDefined();
      const page = await browser.newPage({ ...preset, userAgent: preset.userAgent + (name.startsWith("LINE") ? " Line/14.0.0" : "") });
      await page.context().addCookies([...learner.cookies].map(([key, value]) => ({ name: key, value, url: BASE })));
      for (const path of ["/my-courses", "/certificates", "/me#notifications"]) {
        const response = await page.goto(BASE + path);
        expect(response?.status()).toBe(200);
        expect(page.url()).not.toContain("/login");
        await page.locator(path.startsWith("/me") ? "#notifications" : "main").first().waitFor({ timeout: 8000 });
        expect(await page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), path).toBe(true);
      }
    } finally {
      await browser.close();
    }
  });
}
