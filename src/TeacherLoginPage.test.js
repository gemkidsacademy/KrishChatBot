import { render, screen, waitFor, act } from "@testing-library/react";
import TeacherLoginPage from "./TeacherLoginPage";
import { getAccessToken } from "./authToken";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({ useNavigate: () => mockNavigate }), {
  virtual: true,
});
jest.mock("axios", () => ({}));

const PORTAL = "https://gemai.gemkidsacademy.com.au";
const teacher = { name: "Tom Teacher", role: "TEACHER" };
let portal;
let setDoctorData;

const portalSends = (origin, source = portal) =>
  act(async () => {
    window.dispatchEvent(
      new MessageEvent("message", {
        origin,
        source,
        data: { type: "gemkids-teacher-login", token: "a.b.c" },
      })
    );
  });

const openPage = (status = 200) => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: status === 200,
      status,
      json: () => Promise.resolve({ user: teacher }),
    })
  );
  setDoctorData = jest.fn();
  render(
    <TeacherLoginPage
      setDoctorData={setDoctorData}
      setIsLoggedIn={() => {}}
      setSessionToken={() => {}}
    />
  );
};

beforeEach(() => {
  window.localStorage.clear();
  mockNavigate.mockClear();
  jest.spyOn(console, "error").mockImplementation(() => {});
  // Any window will do as the portal's tab
  const frame = document.createElement("iframe");
  document.body.appendChild(frame);
  portal = frame.contentWindow;
  portal.postMessage = jest.fn();
  window.opener = portal;
});

afterEach(() => {
  window.opener = null;
  jest.restoreAllMocks();
});

test("logs in a teacher who comes from the portal", async () => {
  openPage();
  expect(portal.postMessage).toHaveBeenCalledWith({ type: "gemkids-chatbot-ready" }, "*");
  await portalSends(PORTAL);
  await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/ChatBot"));
  expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe("Bearer a.b.c");
  expect(setDoctorData).toHaveBeenCalledWith(teacher);
  expect(getAccessToken()).toBe("a.b.c");
});

test("ignores a login sent by any other website or window", async () => {
  openPage();
  await portalSends("https://example.com");
  await portalSends(PORTAL, window);
  expect(global.fetch).not.toHaveBeenCalled();
});

test("falls back to the login form when the login is refused", async () => {
  openPage(401);
  await portalSends(PORTAL);
  expect(await screen.findByText(/log in with your teacher ID/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Login" })).toBeEnabled();
  expect(getAccessToken()).toBeNull();
  expect(mockNavigate).not.toHaveBeenCalled();
});
