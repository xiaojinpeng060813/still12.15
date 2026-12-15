import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
async function login(page: Page) {
  const r = await page.request.post("/api/login", {
    data: { username: "demo_admin", password: process.env.TEST_PASSWORD },
  });
  expect(r.ok()).toBeTruthy();
  await page.addInitScript(
    (token) => sessionStorage.setItem("session", token),
    (await r.json()).token as string,
  );
}
import { pages } from "../src/catalog";
for (const [width, height] of [
  [1440, 960],
  [768, 1024],
  [390, 844],
]) {
  test("navigation " + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await login(page);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (["error", "warning"].includes(m.type())) errors.push(m.text());
    });
    const response = page.waitForResponse((r) =>
      r.url().endsWith("/api/health"),
    );
    const start = Date.now();
    await page.goto("/");
    expect((await response).status()).toBe(200);
    await expect(page.locator(".health")).toHaveText("服务在线");
    console.log("home ready ms", width, Date.now() - start);
    expect(pages.filter((p) => p.management)).toHaveLength(20);
    expect(new Set(pages.map((p) => p.path)).size).toBe(36);
    for (const item of pages) {
      if (["/login", "/register"].includes(item.path)) continue;
      if (item.path === "/") {
        if (width <= 1000) await page.getByLabel("打开导航").click();
        await page.locator('nav:visible .links a[href="/"]').click();
      } else {
        if (item.group === "个人中心") {
          await page.locator(".account summary").click();
          await page.locator('.menu a[href="' + item.path + '"]').click();
        } else {
          if (width <= 1000) await page.getByLabel("打开导航").click();
          const nav = page.locator("nav:visible");
          const link = nav.locator('a[href="' + item.path + '"]').last();
          await expect(nav).toBeVisible();
          await expect(link).toBeAttached();
          if (!(await link.isVisible()))
            await nav
              .locator("summary")
              .filter({ hasText: item.group })
              .click();
          await link.click();
        }
      }
      await expect(page.locator("h1")).toHaveText(item.title);
      await expect(page.locator(".el-drawer:visible")).toHaveCount(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        item.path,
      ).toBeLessThanOrEqual(width);
      if (process.env.CAPTURE && ["/", "/chat", "/admin"].includes(item.path))
        await page.screenshot({
          path: "../../work/" + width + item.title + ".png",
          fullPage: true,
        });
    }
    expect(errors).toEqual([]);
  });
}
test("session and evidence", async ({ page }) => {
  await login(page);
  await page.goto("/");
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() =>
      document.activeElement?.matches(":focus-visible"),
    ),
  ).toBeTruthy();
  await page.locator(".goal").click();
  await page.getByLabel("本次学习目标").fill("测试目标");
  await page.getByRole("button", { name: "确认" }).click();
  await expect(page.locator(".hero h2")).toHaveText("测试目标");
  await page.getByText("开始新问题").click();
  await expect(page.locator(".side a").first()).toBeVisible();
  await page.getByLabel("数学问题", { exact: true }).fill("测试草稿");
  await page.getByLabel(/公式输入/).fill("x^2+".repeat(120) + "1");
  await expect(page.locator(".katex")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.locator(".side button").click();
  await expect(page.locator(".side a").first()).toBeVisible();
  await page.getByText("清空草稿").click();
  await page.getByText("确认清空").click();
  await expect(page.locator("textarea").first()).toHaveValue("");
  await page.goto("/profile");
  await page.getByRole("button", { name: "学习证据详情" }).click();
  await expect(page.getByText("暂无知识点关联记录")).toBeVisible();
});
test("connection failure and retry", async ({ page }) => {
  await page.route("**/api/health", (route) => route.abort(), { times: 1 });
  await page.goto("/");
  await page.getByText("重试连接").click();
  await expect(page.locator(".health")).toHaveText("服务在线");
});
test("draft replacement requires confirmation", async ({ page }) => {
  await login(page);
  await page.goto("/chat");
  await page.locator("textarea").first().fill("临时草稿");
  await page.locator('nav .links a[href="/"]').click();
  await page.getByText("开始新问题").click();
  await page.getByText("清空并开始").click();
  await expect(page.locator("textarea").first()).toHaveValue("");
});
test("student registration and math history", async ({ page }) => {
  const name = "demo" + Date.now();
  await page.goto("/register");
  const form = page.locator("form");
  await form.getByLabel("用户名").fill(name);
  await form
    .locator("input[type=password]")
    .first()
    .fill(process.env.TEST_PASSWORD!);
  await form.getByLabel("确认密码").fill(process.env.TEST_PASSWORD!);
  await form.getByRole("button").click();
  await expect(page.locator("h1")).toHaveText("登录");
  await form.getByLabel("用户名").fill(name);
  await form.getByLabel("密码").fill(process.env.TEST_PASSWORD!);
  await form.getByRole("button").click();
  await page.getByText("开始新问题").click();
  await page
    .locator("textarea")
    .first()
    .fill("测试 $x^2$ $$y^2$$ $\\badcommand$ <b>文字</b>");
  await page.getByText("发送问题").click();
  await expect(page.locator(".bubble")).toHaveCount(2);
  await page.reload();
  await expect(page.locator(".bubble .katex")).toHaveCount(2);
  await expect(page.locator(".mine")).toContainText("<b>文字</b>");
  await expect(page.locator(".mine")).toContainText("badcommand");
  await page.goto("/history");
  await page.locator(".entry a").click();
  await expect(page.locator(".bubble").last()).toContainText("模拟模式");
  await page.goto("/admin/users");
  await expect(page.locator("h1")).toHaveText("学习首页");
  await page.locator(".account summary").click();
  await page.getByText("退出登录").click();
  await expect(page.locator("h1")).toHaveText("登录");
});
test("manage library", async ({ page }) => {
  await login(page);
  await page.goto("/admin/courses");
  const dialog = page.locator(".el-dialog:visible");
  for (const [label, name, next] of [
    ["课程", "演示课程", "查看章节"],
    ["章节", "演示章节", "查看题目"],
    ["题目", "演示题目", ""],
  ]) {
    await page.getByText("新增" + label).click();
    await dialog.locator("textarea").first().fill(name);
    if (label === "课程") await dialog.getByLabel("课程代码").fill("DEMO");
    await dialog.getByText("保存", { exact: true }).click();
    await expect(page.locator(".entry").first()).toContainText(name);
    if (next) await page.getByText(next).first().click();
  }
  await page.getByText("编辑").first().click();
  await dialog.getByLabel("状态").selectOption({ label: "停用" });
  await dialog.getByText("保存", { exact: true }).click();
  await expect(page.locator(".entry").first()).toContainText("已停用");
});

test("maintenance screens and persisted settings", async ({ page }) => {
  test.setTimeout(150000);
  await login(page);
  await page.goto("/help");
  await page.getByLabel("反馈内容").fill("合成课堂反馈");
  await page.getByRole("button", { name: "提交反馈" }).click();
  await expect(page.getByText("合成课堂反馈")).toBeVisible();
  await page.goto("/admin/settings");
  await page.getByLabel("处理状态").selectOption({ label: "已处理" });
  await page.getByLabel("内部备注").fill("合成内部文字");
  await page.getByText("保存处理").click();
  await expect(page.getByText("处理记录已保存")).toBeVisible();
  await page.getByLabel("登录后首页公告").fill("合成公告");
  await page.getByLabel("变更说明").fill("合成验收");
  await page.getByText("保存新版本").click();
  await expect(page.getByText("查看历史")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("合成公告")).toBeVisible();
  await page.goto("/help");
  await expect(page.getByText("已处理")).toBeVisible();
  await expect(page.getByText("合成内部文字")).toHaveCount(0);
  await page.goto("/admin/cases");
  await page.locator(".editor input").first().fill("复合函数");
  await page.getByLabel("案例内容").fill("合成教学案例");
  await page.getByLabel("变更说明").fill("首次录入");
  await page.getByText("保存新版本").click();
  await expect(page.getByText("查看历史")).toBeVisible();
  await page.reload();
  await page.getByLabel("案例标题").fill("复合");
  await page.getByRole("button", { name: "查询", exact: true }).click();
  await expect(page.locator("article h3")).toContainText("复合函数");
  await page.goto("/admin/hints");
  await page.getByLabel("策略状态").selectOption({ label: "启用自定义上限" });
  await page
    .locator(".editor select")
    .last()
    .selectOption({ label: "H5 · 完整示范" });
  await page.getByLabel("变更说明").fill("验证默认上限");
  await page.getByText("保存新版本").click();
  await expect(page.getByText("查看历史")).toBeVisible();
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    for (const path of [
      "/admin/settings",
      "/admin/usage",
      "/admin/cases",
      "/admin/hints",
      "/mistakes",
      "/help",
      "/",
    ]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.getByText("正在处理…")).toHaveCount(0);
      await expect(page.locator("[role=alert]")).toHaveCount(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path + " " + width,
      ).toBeLessThanOrEqual(width);
    }
  }
});
