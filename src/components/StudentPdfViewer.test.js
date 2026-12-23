import { render, screen, fireEvent } from "@testing-library/react";
import StudentPdfViewer from "./StudentPdfViewer";

jest.mock(
  "react-router-dom",
  () => ({
    useSearchParams: () => [
      new URLSearchParams("student_id=test.student&file_id=abc&page=22"),
    ],
  }),
  { virtual: true }
);

jest.mock("../authToken", () => ({ withAccessToken: (url) => url }));

const backendAnswers = (status, body = {}) => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: status === 200,
      status,
      json: () => Promise.resolve(body),
    })
  );
};

beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

test("shows the page when the booklet opens", async () => {
  backendAnswers(200, { total_pages: 40 });
  render(<StudentPdfViewer />);
  expect(await screen.findByText("Page 22 of 40")).toBeInTheDocument();
  expect(screen.getByAltText("Booklet page 22")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).toBeNull();
});

test.each([
  [401, /log in again/],
  [403, /isn't available for your current class and term/],
  [404, /isn't available for your current class and term/],
  [500, /couldn't load this booklet/],
])("explains a %s instead of showing a broken page", async (status, message) => {
  backendAnswers(status);
  render(<StudentPdfViewer />);
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.queryByAltText("Booklet page 22")).toBeNull();
  expect(screen.queryByText(/Page 22 of/)).toBeNull();
});

test("explains a page image that fails to load", async () => {
  backendAnswers(200, { total_pages: 40 });
  render(<StudentPdfViewer />);
  await screen.findByText("Page 22 of 40");
  fireEvent.error(screen.getByAltText("Booklet page 22"));
  expect(screen.getByRole("alert")).toHaveTextContent(/couldn't load/);
});
