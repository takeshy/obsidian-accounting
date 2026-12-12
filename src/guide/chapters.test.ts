import { expect, it } from "vitest";
import { chapters } from "./chapters";

it("pairs each topic with its own localized screenshot and instructions", () => {
  const filenames = (lang: "ja" | "en") => chapters[lang].map(chapter => {
    expect(chapter.image).toContain(`/${lang}/`);
    expect(chapter.alt.trim()).not.toBe("");
    expect(chapter.steps.length).toBeGreaterThan(0);
    return chapter.image.split("/").pop();
  });
  const ja = filenames("ja");
  expect(ja).toEqual(filenames("en"));
  expect(new Set(ja).size).toBe(ja.length);
});
