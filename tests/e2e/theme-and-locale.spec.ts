import { expect, test } from "@playwright/test"

const LOCALES = [
  { code: "en", expectedLang: "en", heroSnippet: "Trusted medical care" },
  { code: "am", expectedLang: "am", heroSnippet: "ታማኝ የሕክምና አገልግሎት" },
  { code: "om", expectedLang: "om", heroSnippet: "tajaajila fayyaa amanamaa" },
] as const

const ROUTES = ["/", "/doctors", "/health-articles", "/auth/login", "/auth/sign-up"]

test.describe("Theme and Multi-Language persistence & layout gates", () => {
  test("switches language and persists across reload", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("html")).toHaveAttribute("lang", "en")

    await page.getByTestId("language-switcher").click()
    await page.getByTestId("language-option-am").click()
    await expect(page.locator("html")).toHaveAttribute("lang", "am")
    await expect(page.getByRole("heading", { level: 1 })).toContainText("ታማኝ የሕክምና አገልግሎት")

    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("lang", "am")

    await page.getByTestId("language-switcher").click()
    await page.getByTestId("language-option-om").click()
    await expect(page.locator("html")).toHaveAttribute("lang", "om")
    await expect(page.getByRole("heading", { level: 1 })).toContainText("tajaajila fayyaa amanamaa")

    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("lang", "om")
  })

  test("switches theme between Light and Dark and persists across reload", async ({ page }) => {
    await page.goto("/doctors")

    await page.getByTestId("theme-toggle").click()
    await page.getByTestId("theme-option-dark").click()
    await expect(page.locator("html")).toHaveClass(/dark/)

    await page.reload()
    await expect(page.locator("html")).toHaveClass(/dark/)

    await page.getByTestId("theme-toggle").click()
    await page.getByTestId("theme-option-light").click()
    await expect(page.locator("html")).not.toHaveClass(/dark/)
  })

  for (const loc of LOCALES) {
    for (const theme of ["light", "dark"] as const) {
      for (const width of [360, 1280] as const) {
        test(`${loc.code} + ${theme} at ${width}px has zero horizontal overflow across public routes`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height: 800 })
          await page.addInitScript(
            ({ t }) => {
              window.localStorage.setItem("theme", t)
            },
            { t: theme },
          )
          await page.context().addCookies([
            {
              name: "tanacare_locale",
              value: loc.code,
              domain: "127.0.0.1",
              path: "/",
            },
          ])

          for (const route of ROUTES) {
            await page.goto(route)
            await expect(page.locator("html")).toHaveAttribute("lang", loc.expectedLang)
            if (theme === "dark") {
              await expect(page.locator("html")).toHaveClass(/dark/)
            }
            const overflow = await page.evaluate(
              () => document.documentElement.scrollWidth > window.innerWidth,
            )
            expect(overflow, `${route} overflowed at ${width}px in ${loc.code}/${theme}`).toBe(false)
          }
        })
      }
    }
  }

  test("preserves language and theme after login when test credentials are provided", async ({ page }) => {
    const email = process.env.E2E_TEST_EMAIL
    const password = process.env.E2E_TEST_PASSWORD
    test.skip(!email || !password, "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to verify authenticated DB persistence")

    await page.goto("/auth/login")
    await page.getByLabel(/Email|ኢሜይል|Imeelii/).fill(email!)
    await page.getByLabel(/Password|የይለፍ ቃል|Jecha Iccitii/).fill(password!)
    await page.getByRole("button", { name: /Sign In|ግባ|Seeni/ }).click()
    await page.waitForURL("**/dashboard")

    await page.getByTestId("language-switcher").click()
    await page.getByTestId("language-option-am").click()
    await page.getByTestId("theme-toggle").click()
    await page.getByTestId("theme-option-dark").click()

    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("lang", "am")
    await expect(page.locator("html")).toHaveClass(/dark/)
  })
})
