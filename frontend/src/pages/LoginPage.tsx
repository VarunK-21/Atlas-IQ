import { AxiosError } from "axios";
import { Eye, Lock, Mail, User } from "lucide-react";
import { FormEvent, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../auth/useAuth";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";

type AuthMode = "login" | "register";

export function LoginPage() {
  const { isAuthenticated, login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const destination = location.state?.from?.pathname ?? "/";

  if (isAuthenticated) {
    return <Navigate replace to="/" />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register({ username, email, password });
      }

      navigate(destination, { replace: true });
    } catch (error) {
      const message =
        error instanceof AxiosError
          ? error.response?.data?.detail ?? "Authentication failed"
          : "Authentication failed";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(123,208,255,0.13),transparent_34rem)]" />
      <Card className="relative z-10 w-full max-w-md rounded-[var(--radius-panel)] p-8">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl border border-white/10 bg-white/[0.04] text-primary shadow-[0_0_36px_rgba(123,208,255,0.12)]">
            <User className="h-8 w-8" />
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-primary">
            AtlasIQ
          </h1>
          <p className="mt-2 text-sm text-primary-muted/65">
            Enterprise AI Knowledge Hub
          </p>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-black/25 p-1">
          {(["login", "register"] as const).map((item) => (
            <button
              className={
                mode === item
                  ? "rounded-xl bg-white text-background py-2 text-sm font-semibold"
                  : "rounded-xl py-2 text-sm font-semibold text-primary-muted/65 transition hover:text-primary"
              }
              key={item}
              onClick={() => setMode(item)}
              type="button"
            >
              {item === "login" ? "Login" : "Register"}
            </button>
          ))}
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {mode === "register" ? (
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-primary-muted">
                Username
              </span>
              <Input
                autoComplete="username"
                minLength={3}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="varun"
                required
                value={username}
              />
            </label>
          ) : null}

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-primary-muted">
              Email
            </span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                autoComplete="email"
                className="pl-11"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@company.com"
                required
                type="email"
                value={email}
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-primary-muted">
              Password
            </span>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className="pl-11 pr-12"
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label="Toggle password visibility"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-outline transition hover:text-primary"
                onClick={() => setShowPassword((value) => !value)}
                type="button"
              >
                <Eye className="h-4 w-4" />
              </button>
            </div>
          </label>

          <Button className="w-full py-3" disabled={isSubmitting} type="submit">
            {isSubmitting
              ? mode === "login"
                ? "Signing in"
                : "Creating account"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
