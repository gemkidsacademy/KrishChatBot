import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { deviceTimeZone } from "../utils/deviceTimeZone";
import "./DemoChatbot.css";

export default function GuestChatbot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isWaiting, setIsWaiting] = useState(false);
  const chatEndRef = useRef(null);

  // True when shown inside another site (the website's chat widget iframe).
  const isEmbedded = (() => {
    try {
      return window.self !== window.top;
    } catch (e) {
      return true; // cross-origin parent blocks access, so we are embedded
    }
  })();

  // Welcome message on first render
  useEffect(() => {
    const welcomeMsg = {
      sender: "bot",
      text: "Hi! I'm Gem AI. Ask me anything about Gem Kids Academy, like where our centres are, holiday camp dates, programs or how to book a free assessment.",
      links: [],
    };
    setMessages([welcomeMsg]);
  }, []);

  // Auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isWaiting]);

  // Escape HTML, then turn **bold**, [text](url) and bare URLs into markup.
  const formatMessageWithLinks = (text) => {
    if (!text) return "";

    const escaped = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

    const link = (url, label) =>
      `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;

    return escaped
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(
        /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g,
        (match, label, mdUrl, bareUrl) =>
          mdUrl ? link(mdUrl, label) : link(bareUrl, bareUrl)
      )
      .replace(/\n/g, "<br />");
  };

  // Handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim()) {
      console.warn("[WARN] Empty input. Ignoring submit.");
      return;
    }

    const userInput = input;
    console.log("==========================================");
    console.log("[EVENT] handleSubmit triggered");
    console.log("[INFO] User input:", userInput);

    setMessages((prev) => [...prev, { sender: "user", text: userInput }]);
    setInput("");
    setIsWaiting(true);

    // Build context (previous 5 interactions)
    const contextMessages = messages.slice(-5).map((msg) => ({
      role: msg.sender === "user" ? "user" : "assistant",
      content: msg.text,
    }));

    console.log("[DEBUG] Context messages sent to backend:", contextMessages);

    const apiUrl = "https://krishbackend-production-9603.up.railway.app/guest-chatbot";

    console.log("[INFO] Sending POST request to backend:", apiUrl);

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: userInput,
          context: contextMessages,
          time_zone: deviceTimeZone(),
        }),
      });

      if (!response.ok) {
        console.error(`[ERROR] Backend returned status ${response.status}`);
        throw new Error(`Backend returned status ${response.status}`);
      }

      let data;
      try {
        data = await response.json();
        console.log("[INFO] Parsed JSON from backend:", data);
      } catch (jsonError) {
        console.error("[ERROR] Failed to parse JSON response:", jsonError);
        const textResponse = await response.text();
        console.error("[DEBUG] Raw text response:", textResponse);
        throw new Error("Invalid JSON format from backend");
      }

      const botMessages = [
        {
          sender: "bot",
          text: data.snippet || "No response",
          links: Array.isArray(data.links) ? data.links : [],
        },
      ];

      setMessages((prev) => [...prev, ...botMessages]);
    } catch (error) {
      console.error("[FATAL ERROR] handleSubmit failed:", error);
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "Sorry, something went wrong while fetching the response.",
          links: [],
        },
      ]);
    } finally {
      setIsWaiting(false);
      console.log("[INFO] Request cycle completed. isWaiting set to false.");
      console.log("==========================================");
    }
  };

  return (
    <div className="chat-container">
      {/* Background images */}
      <div className="bg-img bg-img-1"></div>
      <div className="bg-img bg-img-2"></div>
      <div className="bg-img bg-img-3"></div>
      <div className="bg-img bg-img-4"></div>

      <div className="chat-box">
        {isEmbedded ? (
          // Inside the website's chat widget, which has its own header:
          // show only a slim member login line.
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              padding: "6px 12px",
              borderBottom: "1px solid #f3e1d8",
              background: "#fff",
              flexShrink: 0,
            }}
          >
            <a
              href="/login"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#EC5125", fontSize: "0.85rem", fontWeight: 500 }}
            >
              Existing member? Log in
            </a>
          </div>
        ) : (
          <div
            className="chat-header"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-start",
              gap: "8px",
              background: "linear-gradient(to right, #EC5125, #f97316)",
              padding: "0.75rem 1rem",
            }}
          >
            <div
              style={{
                backgroundColor: "#fff",
                borderRadius: "50%",
                padding: "4px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <img
                src="https://gemkidsacademy.com.au/wp-content/uploads/2024/11/Frame-1707478212.svg"
                alt="Gem Kids Logo"
                style={{ width: "24px", height: "24px" }}
              />
            </div>
            <span style={{ color: "#fff", fontWeight: "bold" }}>Gem AI</span>
            <Link
              to="/login"
              style={{
                marginLeft: "auto",
                color: "#fff",
                fontSize: "0.85rem",
                fontWeight: 500,
                textDecoration: "underline",
                whiteSpace: "nowrap",
              }}
            >
              Existing member? Log in
            </Link>
          </div>
        )}

        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`message ${msg.sender}`}>
              {msg.sender === "bot" ? (
                <div dangerouslySetInnerHTML={{ __html: formatMessageWithLinks(msg.text) }} />
              ) : (
                <div>{msg.text}</div>
              )}
            </div>
          ))}
          {isWaiting && (
            <div className="message bot waiting">
              <div className="spinner"></div>
              <span>Waiting for response...</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <form onSubmit={handleSubmit} className="chat-input">
          <input
            type="text"
            placeholder="Type your query..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" disabled={isWaiting || !input.trim()}>
            {isWaiting ? "Sending..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
