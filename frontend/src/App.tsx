import { Link, Navigate, Route, Routes } from "react-router";
import { AuthPage } from "./features/auth/AuthPage";

function DashboardPage() {
  const hasToken = Boolean(localStorage.getItem('accessToken'));

  return (
    <main>
      <h1>Dashboard</h1>
      <p>Access token in localStorage: {hasToken ? 'Found' : 'Missing'}</p>
      <Link to="/login">Back to login</Link>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
    </Routes>
  );
}