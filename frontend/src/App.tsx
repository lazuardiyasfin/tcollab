import { Link, Navigate, Route, Routes } from "react-router";
import { LoginForm } from "./features/auth/LoginForm";
import { RegisterForm } from "./features/auth/RegisterForm";

function LoginPage() {
  return (
    <main>
      <h1>Log In</h1>
      <LoginForm />
      <p>
        Don&apos;t have an account? <Link to="/register">Register</Link>
      </p>
    </main>
  )
}

function RegisterPage() {
  return (
    <main>
      <h1>Create Account</h1>
      <RegisterForm />
      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </main>
  )
}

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
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
    </Routes>
  );
}