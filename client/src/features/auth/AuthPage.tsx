import { zodResolver } from "@hookform/resolvers/zod";
import {
  LoginInputSchema,
  RegisterInputSchema,
  type HealthResponse,
  type LoginInput,
  type RegisterInput,
} from "@socialmax/shared";
import {
  AlertCircle,
  ArrowRight,
  Database,
  Layers,
  Moon,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription } from "../../components/ui/alert";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { useTheme } from "../../hooks/useTheme";
import { ApiClientError, loginAccount, registerAccount } from "../../lib/api";
import { useAuth } from "./useAuth";

interface AuthPageProps {
  health?: HealthResponse;
  initialMode?: "login" | "register";
}

export function AuthPage({ health, initialMode = "login" }: AuthPageProps) {
  const { applySession } = useAuth();
  const { isGlass, isIos, setTheme } = useTheme();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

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
    if (values.workspaceName?.trim() && values.workspaceName.trim() === values.password) {
      setServerError("Workspace name cannot be the same as your password.");
      return;
    }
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
    <div className="grid min-h-dvh bg-background lg:grid-cols-2">
      <div className="relative flex flex-col justify-center px-4 py-10 text-foreground sm:px-8 lg:px-12">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setTheme(isIos ? "dark" : isGlass ? "ios" : "glass")}
          aria-pressed={isGlass || isIos}
          className="absolute top-4 right-4 h-8 gap-1.5 rounded-full text-xs"
        >
          {isIos ? (
            <>
              <Layers className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>iOS Backdrop (New)</span>
            </>
          ) : isGlass ? (
            <>
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Glass (Exp)</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Try Glass</span>
            </>
          )}
        </Button>
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-base font-bold text-primary-foreground shadow-sm ring-4 ring-primary/15">
              SM
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">
              {mode === "login" ? "Sign in to SocialMax" : "Create your SocialMax account"}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Unified AI publishing, scheduling, and analytics for modern teams.
            </p>
          </div>

          {mongoDisconnected ? (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <Database
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <div>
                <div className="font-semibold">MongoDB is currently disconnected</div>
                <p className="mt-1 opacity-90">
                  Start MongoDB locally with{" "}
                  <code className="rounded bg-black/10 px-1 py-0.5 dark:bg-white/10">
                    docker compose up -d
                  </code>{" "}
                  before signing in.
                </p>
              </div>
            </div>
          ) : null}

          <Card className="shadow-md">
            <CardContent className="p-6">
              <Tabs
                value={mode}
                onValueChange={(val) => {
                  setMode(val as "login" | "register");
                  setServerError(null);
                }}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login">Sign In</TabsTrigger>
                  <TabsTrigger value="register">Register</TabsTrigger>
                </TabsList>

                {serverError ? (
                  <Alert variant="destructive" className="mt-4">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    <AlertDescription>{serverError}</AlertDescription>
                  </Alert>
                ) : null}

                <TabsContent value="login" className="mt-5">
                  <form
                    key="login-form"
                    onSubmit={loginForm.handleSubmit(onLoginSubmit)}
                    className="space-y-4"
                    noValidate
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="login-email">Email address</Label>
                      <Input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@company.com"
                        {...loginForm.register("email")}
                      />
                      {loginForm.formState.errors.email ? (
                        <p className="text-xs text-destructive">
                          {loginForm.formState.errors.email.message}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="login-password">Password</Label>
                      <Input
                        id="login-password"
                        type="password"
                        autoComplete="current-password"
                        placeholder="••••••••"
                        {...loginForm.register("password")}
                      />
                      {loginForm.formState.errors.password ? (
                        <p className="text-xs text-destructive">
                          {loginForm.formState.errors.password.message}
                        </p>
                      ) : null}
                    </div>

                    <Button
                      type="submit"
                      className="w-full"
                      disabled={loginForm.formState.isSubmitting}
                    >
                      <span>{loginForm.formState.isSubmitting ? "Signing in..." : "Sign In"}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="register" className="mt-5">
                  <form
                    key="register-form"
                    onSubmit={registerForm.handleSubmit(onRegisterSubmit)}
                    className="space-y-4"
                    noValidate
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-name">Full name</Label>
                      <Input
                        id="reg-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Alex Rivera"
                        {...registerForm.register("name")}
                      />
                      {registerForm.formState.errors.name ? (
                        <p className="text-xs text-destructive">
                          {registerForm.formState.errors.name.message}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="reg-email">Work email</Label>
                      <Input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        placeholder="alex@studio.com"
                        {...registerForm.register("email")}
                      />
                      {registerForm.formState.errors.email ? (
                        <p className="text-xs text-destructive">
                          {registerForm.formState.errors.email.message}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="reg-workspace">Initial workspace name (optional)</Label>
                      <Input
                        id="reg-workspace"
                        type="text"
                        autoComplete="organization"
                        placeholder="Acme Marketing"
                        {...registerForm.register("workspaceName")}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="reg-password">Password (min 8 chars)</Label>
                      <Input
                        id="reg-password"
                        type="password"
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                        {...registerForm.register("password")}
                      />
                      {registerForm.formState.errors.password ? (
                        <p className="text-xs text-destructive">
                          {registerForm.formState.errors.password.message}
                        </p>
                      ) : null}
                    </div>

                    <Button
                      type="submit"
                      className="w-full"
                      disabled={registerForm.formState.isSubmitting}
                    >
                      <span>
                        {registerForm.formState.isSubmitting
                          ? "Creating account..."
                          : "Create Account"}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground lg:justify-start">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Encrypted HTTP-only sessions</span>
            {health ? (
              <Badge variant={health.status === "ok" ? "success" : "warning"}>
                API {health.status}
              </Badge>
            ) : null}
          </div>
        </div>
      </div>

      <div className="relative hidden flex-col justify-between overflow-hidden border-l border-border/70 bg-muted/40 p-12 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 50% at 25% 25%, rgba(255, 109, 90, 0.14) 0%, transparent 70%), radial-gradient(55% 55% at 80% 80%, rgba(91, 70, 232, 0.16) 0%, transparent 70%)",
          }}
        />
        <div className="relative z-10 flex items-center gap-2.5 text-sm font-semibold">
          <span className="h-2 w-2 rounded-full bg-primary" />
          <span>SocialMax Command</span>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <Badge variant="accent">Multi-Tenant SaaS</Badge>
          <h2 className="text-3xl font-semibold tracking-tight text-foreground">
            Create, approve, schedule, and measure every channel from one workspace.
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Built with encrypted OAuth credential storage, role-based approval gates, AI-assisted
            drafting tailored to your brand voice, and real-time publishing telemetry.
          </p>
          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            <div className="rounded-xl border border-border/70 bg-card/70 p-4 backdrop-blur-xs">
              <div className="text-xs font-semibold text-primary">AI Composer</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Generate captions, hashtags, CTAs, and per-platform variants without leaving your
                draft.
              </p>
            </div>
            <div className="rounded-xl border border-border/70 bg-card/70 p-4 backdrop-blur-xs">
              <div className="text-xs font-semibold text-primary">RBAC &amp; Audit</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Workspace isolation, approval workflows, and auditable publishing pipelines.
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-muted-foreground">
          SocialMax Platform powered by shadcn/ui &amp; Tailwind CSS v4.
        </p>
      </div>
    </div>
  );
}
