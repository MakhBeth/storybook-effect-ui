import { expect, test } from "@playwright/test";

test("a case story starts from the case's Model and takes args from the URL", async ({ page }) => {
  const errors: Array<Error> = [];
  page.on("pageerror", (error) => errors.push(error));

  await page.goto("/?path=/story/greeting--from-model&args=name:Storybook");

  const greeting = page.frameLocator("#storybook-preview-iframe").getByRole("button");

  await expect(greeting).toHaveText("Hello, Storybook! Clicked 3 times");
  await greeting.click();
  await expect(greeting).toHaveText("Hello, Storybook! Clicked 4 times");

  expect(errors).toEqual([]);
});

test("a case story sends the case's messages", async ({ page }) => {
  await page.goto("/?path=/story/greeting--from-messages");

  await expect(page.frameLocator("#storybook-preview-iframe").getByRole("button")).toHaveText(
    "Hello, World! Clicked 1 times",
  );
});
