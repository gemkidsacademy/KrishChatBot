import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import GuestChatbot from "./GuestChatbot";

jest.mock(
  "react-router-dom",
  () => ({ Link: ({ children }) => <a href="/login">{children}</a> }),
  { virtual: true }
);

const askAndGetRequest = async () => {
  render(<GuestChatbot />);
  fireEvent.change(screen.getByPlaceholderText("Type your query..."), {
    target: { value: "When is the next camp?" },
  });
  fireEvent.click(screen.getByText("Send"));
  await screen.findByText("In January.");
  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
  return JSON.parse(global.fetch.mock.calls[0][1].body);
};

beforeEach(() => {
  window.HTMLElement.prototype.scrollIntoView = () => {};
  jest.spyOn(console, "log").mockImplementation(() => {});
  global.fetch = jest.fn(() =>
    Promise.resolve({ ok: true, json: () => Promise.resolve({ snippet: "In January." }) })
  );
});

afterEach(() => jest.restoreAllMocks());

test.each(["America/Chicago", "Australia/Melbourne"])(
  "sends the device's time zone (%s) with the question",
  async (timeZone) => {
    jest
      .spyOn(Intl, "DateTimeFormat")
      .mockImplementation(() => ({ resolvedOptions: () => ({ timeZone }) }));
    const body = await askAndGetRequest();
    expect(body.query).toBe("When is the next camp?");
    expect(body.time_zone).toBe(timeZone);
  }
);

test("still sends the question when the browser can't tell its time zone", async () => {
  jest.spyOn(Intl, "DateTimeFormat").mockImplementation(() => {
    throw new Error("not supported");
  });
  const body = await askAndGetRequest();
  expect(body.query).toBe("When is the next camp?");
  expect(body.time_zone).toBeNull();
});
