export default function HydrateFallback() {
  return (
    <div
      style={{
        height: "100vh",
        background: "#0f0f0f",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: "1rem",
      }}
    >
      <div
        style={{
          width: "48px",
          height: "48px",
          borderRadius: "50%",
          border: "4px solid #333",
          borderTopColor: "#4dd0e1",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <div>Loading ...</div>

      <style>
        {`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to   { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
}
