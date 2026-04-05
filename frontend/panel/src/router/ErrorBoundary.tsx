import {
  useRouteError,
  isRouteErrorResponse,
  useNavigate,
} from "react-router-dom";

export default function AppErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();

  const isRouteError = isRouteErrorResponse(error);

  let title = "خطا";
  let message = "خطا رخ داده است";

  if (isRouteErrorResponse(error)) {
    // title = `${error.status} ${error.statusText}`;
    title = `این مسیر وجود ندارد`;
    message = "";
  }

  const handleAction = () => {
    if (isRouteError) {
      navigate("/admin");
    } else {
      window.location.reload();
    }
  };

  return (
    <div
      style={{
        height: "100vh",
        background: "#0a0a0a",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          background: "#111",
          padding: "2rem",
          borderRadius: "12px",
          border: "1px solid rgb(53 14 81)",
          maxWidth: "480px",
        }}
      >
        <div
          style={{
            color: "rgb(163 54 238)",
            marginBottom: "1rem",
            marginRight: "3.7rem",
          }}
        >
          ارور سیستم
        </div>
        <h1 style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{title}</h1>
        <p style={{ color: "#aaa", margin: "1rem 0" }}>{message}</p>

        <button
          onClick={handleAction}
          style={{
            marginTop: "1rem",
            background: "rgb(53 14 81)",
            padding: "0.6rem 1.2rem",
            borderRadius: "8px",
            border: 0,
            cursor: "pointer",
            color: "#fff",
            marginRight: "1.2rem",
          }}
        >
          {isRouteError ? "بازگشت به داشبورد" : "به‌روزرسانی صفحه"}
        </button>
      </div>
    </div>
  );
}
