import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useLogin, useMe } from "../../lib/queries.js";
import { fieldError } from "../../lib/api.js";
import { TextInput } from "../../components/ui/Field.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Notice, Spinner } from "../../components/ui/Feedback.jsx";

export const Login = () => {
  const { data: user, isLoading } = useMe();
  const login = useLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });

  if (isLoading) return <Spinner className="min-h-dvh" />;
  if (user) return <Navigate to={location.state?.from ?? "/admin"} replace />;

  const handleSubmit = (e) => {
    e.preventDefault();
    login.mutate(form, {
      onSuccess: () => navigate(location.state?.from ?? "/admin", { replace: true }),
    });
  };

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const generalError = login.error && !login.error.details ? login.error : null;

  return (
    <div className="bg-cream flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <p className="text-center text-2xl font-extrabold tracking-wide">TEVENI GO</p>
        <p className="mt-1 text-center text-sm text-neutral-500">Admin panel</p>

        <form
          onSubmit={handleSubmit}
          className="bg-surface mt-8 space-y-4 rounded-2xl border border-neutral-200 p-6 shadow-sm"
        >
          <h1 className="text-lg font-bold">Log in</h1>
          {generalError && <Notice tone="error">{generalError.message}</Notice>}
          <TextInput
            label="Email"
            type="email"
            autoComplete="username"
            required
            value={form.email}
            onChange={set("email")}
            error={fieldError(login.error, "email")}
          />
          <TextInput
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={set("password")}
            error={fieldError(login.error, "password")}
          />
          <Button type="submit" full size="lg" loading={login.isPending}>
            Log in
          </Button>
        </form>
        <p className="mt-4 text-center text-xs text-neutral-500">
          Forgot your password? Ask the shop owner to reset it.
        </p>
      </div>
    </div>
  );
};
