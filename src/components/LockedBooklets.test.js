import { fireEvent, render, screen } from "@testing-library/react";
import LockedBooklets from "./LockedBooklets";

const booklet = { file_id: "f1", name: "Year 2, Term 3: Week 1.pdf", status: "none" };

const open = (status = "none") =>
  render(<LockedBooklets server="https://server" booklets={[{ ...booklet, status }]} />);

const serverAnswers = (ok, body = {}) => {
  global.fetch = jest.fn(() =>
    Promise.resolve({ ok, status: ok ? 200 : 500, json: () => Promise.resolve(body) })
  );
};

test("a teacher asks for access to one booklet", async () => {
  serverAnswers(true, { status: "pending" });
  open();
  fireEvent.click(screen.getByRole("button", { name: "Request access" }));
  expect(await screen.findByText(/Waiting for your centre admin/)).toBeTruthy();
  const [url, options] = global.fetch.mock.calls[0];
  expect(url).toBe("https://server/booklet-access-requests");
  expect(JSON.parse(options.body)).toEqual({ file_id: "f1" });
  expect(screen.queryByRole("button")).toBeNull();
});

test("a booklet that was already requested can't be requested twice", () => {
  open("pending");
  expect(screen.getByText(/Access requested/)).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

test("a failed request says so and can be tried again", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  serverAnswers(false);
  open();
  fireEvent.click(screen.getByRole("button", { name: "Request access" }));
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Request access" }).disabled).toBe(false);
});
