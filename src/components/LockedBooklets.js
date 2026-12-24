import { useState } from "react";

// Booklets from other terms that a teacher found but may not open yet, each
// with a button that asks their centre admins for access.
export default function LockedBooklets({ booklets, server }) {
  const [statuses, setStatuses] = useState({});

  const requestAccess = async (fileId) => {
    const show = (status) => setStatuses((prev) => ({ ...prev, [fileId]: status }));
    show("sending");
    try {
      const response = await fetch(`${server}/booklet-access-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ file_id: fileId }),
      });
      if (!response.ok) throw new Error(`Request refused: ${response.status}`);
      show((await response.json()).status);
    } catch (err) {
      console.error(err);
      show("failed");
    }
  };

  return (
    <div className="pdf-links">
      {booklets.map(({ file_id: fileId, name, status: firstStatus }) => {
        const status = statuses[fileId] || firstStatus;
        return (
          <div key={fileId} className="locked-booklet">
            <div className="locked-booklet-name">🔒 {name}</div>
            {status === "pending" && (
              <span role="status">Access requested. Waiting for your centre admin.</span>
            )}
            {status === "approved" && (
              <span role="status">You have access now. Ask for this booklet again to open it.</span>
            )}
            {!["pending", "approved"].includes(status) && (
              <>
                <button
                  type="button"
                  className="request-access-btn"
                  disabled={status === "sending"}
                  onClick={() => requestAccess(fileId)}
                >
                  {status === "sending" ? "Requesting..." : "Request access"}
                </button>
                {status === "failed" && (
                  <p role="alert">The request wasn't sent. Please try again.</p>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
