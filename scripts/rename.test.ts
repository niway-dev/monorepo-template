/// <reference types="@types/bun" />
import { describe, expect, test } from "bun:test";
import { projectNameError, renameText } from "./rename";

describe("renameText", () => {
  test.each([
    ['import x from "@monorepo-template/domain"', 'import x from "@my-app/domain"'],
    ['"name": "monorepo-template-web-hono"', '"name": "my-app-web-hono"'],
    ["title: Monorepo Template", "title: My App"],
    ['MONOREPO_TEMPLATE_TABLE_PREFIX = "monorepo_template"', 'MY_APP_TABLE_PREFIX = "my_app"'],
    ["com.monorepotemplate.mobile", "com.myapp.mobile"],
  ])("%s", (before, after) => {
    expect(renameText(before, "my-app")).toBe(after);
  });

  test("a name that contains the template's own name is replaced once", () => {
    expect(renameText("@monorepo-template/x", "my-monorepo-template")).toBe(
      "@my-monorepo-template/x",
    );
  });

  test("links to the template's own repository stay valid", () => {
    const link = "https://github.com/niway-dev/monorepo-template/pull/33";
    expect(renameText(link, "my-app")).toBe(link);
  });
});

describe("projectNameError", () => {
  test.each(["my-app", "app2", "a"])("accepts %s", (name) => {
    expect(projectNameError(name)).toBeNull();
  });

  test.each([
    "",
    "My App",
    "my_app",
    "-app",
    "app-",
    "a--b",
    "9lives",
    "a/b",
    "../x",
    "a".repeat(41),
    "web-hono", // the root package and an app would share it
  ])("rejects %p", (name) => {
    expect(projectNameError(name)).toBeString();
  });
});
