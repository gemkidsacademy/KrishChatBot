// One-click login for teachers coming from the Gem AI portal.
//
// The portal opens /teacher in a new tab. This page tells the portal that it is
// ready, and the portal answers with the teacher's login token. Browser messages
// are used so that the token never appears in an address or browsing history.
// The other half is openChatbot.js in unified-parent-url.

const PORTAL_ORIGINS = [
  "https://gemai.gemkidsacademy.com.au",
  "https://gemai.gemkidsacademy.com",
];

// Calls onToken once if the portal sends a login. Returns a function that stops
// listening.
export function listenForPortalLogin(onToken) {
  const portal = window.opener;
  if (!portal) return () => {};

  const handleMessage = (event) => {
    if (event.source !== portal || !PORTAL_ORIGINS.includes(event.origin)) return;
    if (event.data?.type !== "gemkids-teacher-login" || !event.data.token) return;
    window.removeEventListener("message", handleMessage);
    onToken(event.data.token);
  };

  window.addEventListener("message", handleMessage);
  // Holds nothing private, so any opener may see it.
  portal.postMessage({ type: "gemkids-chatbot-ready" }, "*");
  return () => window.removeEventListener("message", handleMessage);
}
