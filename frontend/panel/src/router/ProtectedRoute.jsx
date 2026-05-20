import { Navigate, Outlet } from "react-router-dom";

function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    console.log(payload);

    const now = Date.now() / 1000;

    return payload.exp < now;
  } catch (error) {
    return true;
  }
}

export default function ProtectedRoute() {
  const token = localStorage.getItem("api_key");

  if (!token || isTokenExpired(token)) {
    localStorage.removeItem("api_key");
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
