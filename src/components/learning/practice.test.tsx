// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useSettings } from "@/stores/settings";
import { usePractice, readPractice, recordId } from "@/stores/practice";
import { LearningLayers } from "./LearningLayers";
import { pcaContent } from "@/data/learning/pca";
import { useState } from "react";

function Example() {
  const [focused, focus] = useState(false);
  return (
    <>
      <div hidden={focused}>EXACT ANSWER</div>
      <LearningLayers content={pcaContent} target="pca:quiet" focused={focused} focus={focus} />
    </>
  );
}
const click = (name: string) => fireEvent.click(screen.getByText(name, { exact: true }));
afterEach(() => {
  cleanup();
  useSettings.getState().setLang("en");
  usePractice.getState().clear();
});
it("keeps the draft across languages, distinguishes assisted and fresh attempts, and restores and clears only practice", () => {
  window.history.replaceState(null, "", "?mode=quiet&layer=reconstruct");
  localStorage.setItem("mim.library.v1", "sentinel");
  localStorage.setItem("mim.progress.v1", "sentinel");
  render(<Example />);
  click("Try without hints");
  expect(screen.getByText("EXACT ANSWER").hidden).toBe(true);
  expect(screen.queryByText("Show reasoning")).toBeNull();
  click("Hint 1");
  click("Hint 2");
  click("Show reasoning");
  click("Hide hints");
  fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "99" } });
  act(() => useSettings.getState().setLang("zh"));
  expect((screen.getByLabelText("你的答案") as HTMLTextAreaElement).value).toBe("99");
  click("提交");
  click("重试");
  fireEvent.change(screen.getByLabelText("你的答案"), { target: { value: "50" } });
  click("提交");
  expect(readPractice().records[recordId("pca:quiet", 0, 0)]).toMatchObject({
    seen: true,
    hint: true,
    independent: false,
    attempts: 2,
  });
  fireEvent.click(screen.getByText(/换一个例子/));
  fireEvent.change(screen.getByLabelText("你的答案"), { target: { value: "50" } });
  click("提交");
  expect(readPractice().records[recordId("pca:quiet", 1, 0)].independent).toBe(true);
  click("退出聚焦");
  expect(screen.getByText("EXACT ANSWER").hidden).toBe(false);
  act(() => usePractice.getState().clear());
  expect(readPractice().records).toEqual({});
  expect(localStorage.getItem("mim.library.v1")).toBe("sentinel");
  expect(localStorage.getItem("mim.progress.v1")).toBe("sentinel");
});
it("only shows optional layers when configured", () => {
  window.history.replaceState(null, "", "?layer=bad");
  render(<LearningLayers content={pcaContent} />);
  expect(screen.getAllByRole("tab")).toHaveLength(5);
  const first = screen.getAllByRole("tab")[0];
  fireEvent.keyDown(first, { key: "ArrowRight" });
  expect(screen.getAllByRole("tab")[1].getAttribute("aria-selected")).toBe("true");
});
