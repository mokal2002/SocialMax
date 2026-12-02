import { zodResolver } from "@hookform/resolvers/zod";
import {
  LoginInputSchema,
  RegisterInputSchema,
  type HealthResponse,
  type LoginInput,
  type RegisterInput,
} from "@socialmax/shared";
import { AlertCircle, ArrowRight, Database, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ApiClientError, loginAccount, registerAccount } from "../../lib/api";
import { useAuth } from "./useAuth";

interface AuthPageProps {
  health?: HealthResponse;
}

export function AuthPage({ health }: AuthPageProps) {
  const { applySession } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [serverError, setServerError] = useState<string | null>(null);

  const loginForm = useForm<LoginInput>({
    resolver: zodResolver(LoginInputSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterInput>({
    resolver: zodResolver(RegisterInputSchema),
    defaultValues: { name: "", email: "", password: "", workspaceName: "" },
  });

  const onLoginSubmit = async (values: LoginInput) => {
    setServerError(null);
    try {
      const session = await loginAccount(values);
      applySession(session);
    } catch (error) {
      setServerError(
        error instanceof ApiClientError ? error.message : "Unable to sign in right now.",
      );
    }
  };

  const onRegisterSubmit = async (values: RegisterInput) => {
    setServerError(null);
    try {
      const payload: RegisterInput = {
        ...values,
        workspaceName: values.workspaceName?.trim() || undefined,
      };
      const session = await registerAccount(payload);
      applySession(session);
    } catch (error) {
      setServerError(
        error instanceof ApiClientError ? error.message : "Unable to create account right now.",
      );
    }
  };

  const mongoDisconnected = health?.dependencies.mongodb.status === "disconnected";

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-slate-950 px-4 py-10 text-slate-100 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg font-bold text-white shadow-lg">
            SM
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">
            {mode === "login" ? "Sign in to SocialMax" : "Create your SocialMax account"}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Multi-tenant AI social media workspace with server-enforced access control.
          </p>
        </div>

        {mongoDisconnected ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-amber-800/70 bg-amber-950/50 p-4 text-xs text-amber-200"
          >
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <div>
              <div className="font-semibold">MongoDB is currently disconnected</div>
              <p className="mt-1 text-amber-200/80">
                Registration and login require MongoDB. Start it locally with{" "}
                <code className="rounded bg-amber-900/60 px-1 py-0.5">docker compose up -d</code>.
              </p>
            </div>
          </div>
        ) : null}

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setServerError(null);
              }}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                mode === "login"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setServerError(null);
              }}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                mode === "register"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Register
            </button>
          </div>

          {serverError ? (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-800/70 bg-rose-950/60 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          ) : null}

          {mode === "login" ? (
            <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-slate-300">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  {...loginForm.register("email")}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  placeholder="you@company.com"
                />
                {loginForm.formState.errors.email ? (
                  <p className="mt-1 text-xs text-rose-400">
                    {loginForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-300"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  {...loginForm.register("password")}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  placeholder="••••••••"
                />
                {loginForm.formState.errors.password ? (
                  <p className="mt-1 text-xs text-rose-400">
                    {loginForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={loginForm.formState.isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <span>{loginForm.formState.isSubmitting ? "Signing in..." : "Sign In"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <form
              onSubmit={registerForm.handleSubmit(onRegisterSubmit)}
              className="space-y-4"
              noValidate
            >
              <div>
                <label htmlFor="reg-name" className="block text-xs font-medium text-slate-300">
                  Full name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  {...registerForm.register("name")}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  placeholder="Alex Rivera"
                />
                {registerForm.formState.errors.name ? (
                  <p className="mt-1 text-xs text-rose-400">
                    {registerForm.formState.errors.name.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-slate-300">
                  Work email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  {...registerForm.register("email")}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  placeholder="alex@studio.com"
                />
                {registerForm.formState.errors.email ? (
                  <p className="mt-1 text-xs text-rose-400">
                    {registerForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-xs font-medium text-slate-300">
                  Password (min 8 chars)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  {...registerForm.register("password")}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  placeholder="At least 8 characters"
                />
                {registerForm.formState.errors.password ? (
                  <p className="mt-1 text-xs text-rose-400">
                    {registerForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="reg-workspace" className="block text-xs font-medium text-slate-300">
                  Initial workspace name (optional)
                </label>
                <input
                  id="reg-workspace"
                  type="text"
                  {...registerForm.register("workspaceName")}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  placeholder="Acme Marketing"
                />
              </div>

              <button
                type="submit"
                disabled={registerForm.formState.isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <span>
                  {registerForm.formState.isSubmitting ? "Creating account..." : "Create Account"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-indigo-400" aria-hidden="true" />
          <span>HTTP-only cookie sessions + CSRF protection</span>
          {health ? (
            <StatusBadge tone={health.status === "ok" ? "success" : "warning"}>
              API {health.status}
            </StatusBadge>
          ) : null}
        </div>
      </div>
    </div>
  );
}
