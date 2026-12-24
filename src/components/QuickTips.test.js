import { fireEvent, render, screen } from "@testing-library/react";
import QuickTips from "./QuickTips";

test("students are told what they can open, and that parents may be told", () => {
  render(<QuickTips onClose={() => {}} />);
  expect(screen.getByText(/For other terms, ask your question/)).toBeTruthy();
  expect(screen.queryByText(/Request access/)).toBeNull();
  expect(screen.getByText(/escalation to parents/)).toBeTruthy();
});

test("teachers are told how to request a booklet", () => {
  const close = jest.fn();
  render(<QuickTips isTeacher onClose={close} />);
  expect(screen.getByText(/click Request access/)).toBeTruthy();
  expect(screen.queryByText(/escalation to parents/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Close Quick Tips" }));
  expect(close).toHaveBeenCalled();
});
