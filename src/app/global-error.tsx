"use client";

/**
 * Last-resort error page when the root layout itself fails. Renders its own document without the
 * app's global styles, so it uses a few inline styles with the Rentivo palette. No error details.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          background: "#f5f6f8",
          color: "#172033",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <title>Something went wrong · Rentivo</title>
        <main role="alert" style={{ maxWidth: 480, padding: 24 }}>
          <p style={{ margin: 0, fontWeight: 600, color: "#14213d" }}>Rentivo</p>
          <h1 style={{ margin: "12px 0 8px", fontSize: 28, color: "#14213d" }}>Something went wrong</h1>
          <p style={{ margin: "0 0 20px", color: "#64748b" }}>Please try again in a moment.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              height: 44,
              padding: "0 20px",
              border: 0,
              borderRadius: 8,
              background: "#2563eb",
              color: "#ffffff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
