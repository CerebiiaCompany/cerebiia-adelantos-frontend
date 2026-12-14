import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { SupportLink } from "@/features/support";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { useLogin } from "../model/useLogin";
import { rememberedCredentialsStorage } from "../model/rememberedCredentialsStorage";
import { pendingLoginCredentialsStorage } from "../model/pendingLoginCredentialsStorage";
import {
  loginSchema,
  type LoginFormValues,
} from "@/shared/validations/auth.schema";
import { EMAIL_MAX_LENGTH } from "@/shared/validations/register.schema";
import { ROUTES } from "@/shared/config/routes";
import { env } from "@/shared/config/env";
import { ApiError } from "@/shared/api";
import type { RememberedCredentials } from "../model/rememberedCredentialsStorage";
import type { PendingLoginCredentials } from "../model/pendingLoginCredentialsStorage";

const LOGIN_BOOTSTRAP_MS = 450;

type LoginType = LoginFormValues["loginType"];

function LoginSkeleton() {
  return (
    <div className="w-full max-w-[420px] animate-pulse space-y-6 lg:p-10">
      <div className="space-y-3">
        <div className="h-7 w-48 rounded-lg bg-secondary" />
        <div className="h-4 w-full max-w-xs rounded-md bg-secondary/70" />
      </div>
      <div className="space-y-4">
        <div className="h-11 rounded-xl bg-secondary/80" />
        <div className="h-11 rounded-xl bg-secondary/80" />
        <div className="h-4 w-40 rounded-md bg-secondary/60" />
        <div className="h-11 rounded-xl bg-secondary" />
      </div>
    </div>
  );
}

function getDefaultValues(loginType: LoginType): LoginFormValues {
  if (loginType === "empresa") {
    return {
      loginType: "empresa",
      email: "",
      password: "",
      rememberMe: false,
    };
  }

  return {
    loginType: "empleado",
    documento: "",
    password: "",
    rememberMe: false,
  };
}

function buildFormValuesForLoginType(
  loginType: LoginType,
  /** Las recordadas solo traen usuario; las pendientes (tras activar cuenta) también contraseña. */
  savedCredentials: RememberedCredentials | PendingLoginCredentials | null,
  options?: { rememberMe?: boolean },
): LoginFormValues {
  const rememberMe = options?.rememberMe ?? true;

  if (
    savedCredentials &&
    savedCredentials.loginType === loginType
  ) {
    if (loginType === "empresa") {
      return {
        loginType: "empresa",
        email: savedCredentials.identifier,
        password: "password" in savedCredentials ? savedCredentials.password : "",
        rememberMe,
      };
    }

    return {
      loginType: "empleado",
      documento: savedCredentials.identifier,
      password: "password" in savedCredentials ? savedCredentials.password : "",
      rememberMe,
    };
  }

  return getDefaultValues(loginType);
}

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [loginType, setLoginType] = useState<LoginType>("empleado");
  const [savedCredentials, setSavedCredentials] =
    useState<RememberedCredentials | null>(null);
  const [pendingCredentials, setPendingCredentials] =
    useState<PendingLoginCredentials | null>(null);
  const { mutate: login, isPending, error } = useLogin();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: getDefaultValues("empleado"),
  });

  useEffect(() => {
    let cancelled = false;

    async function bootstrapForm() {
      const [saved] = await Promise.all([
        rememberedCredentialsStorage.load(),
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, LOGIN_BOOTSTRAP_MS);
        }),
      ]);

      if (cancelled) return;

      // Tras activar cuenta: prefill una vez. No marca "Recordarme" hasta que el usuario lo elija.
      const pending = pendingLoginCredentialsStorage.consume();
      const credentialsForForm = pending ?? saved;
      const rememberMeChecked = Boolean(saved) && !pending;

      setSavedCredentials(saved);
      setPendingCredentials(pending);

      const initialLoginType = credentialsForForm?.loginType ?? "empleado";
      setLoginType(initialLoginType);
      form.reset(
        buildFormValuesForLoginType(initialLoginType, credentialsForForm, {
          rememberMe: rememberMeChecked,
        }),
      );
      form.clearErrors();

      setIsReady(true);
    }

    void bootstrapForm();

    return () => {
      cancelled = true;
    };
  }, [form]);

  function handleLoginTypeChange(nextType: LoginType) {
    if (nextType === loginType) return;

    setLoginType(nextType);
    setShowPassword(false);

    const pendingMatch =
      pendingCredentials && pendingCredentials.loginType === nextType
        ? pendingCredentials
        : null;
    const savedMatch =
      savedCredentials && savedCredentials.loginType === nextType
        ? savedCredentials
        : null;
    const credentialsForForm = pendingMatch ?? savedMatch;

    form.reset(
      buildFormValuesForLoginType(nextType, credentialsForForm, {
        rememberMe: Boolean(savedMatch) && !pendingMatch,
      }),
    );
    form.clearErrors();
  }

  function onSubmit(values: LoginFormValues) {
    login({
      ...values,
      loginType,
    });
  }

  if (!isReady) {
    return (
      <div className="glass-card glow-border auth-card-flat mx-auto w-full max-w-[420px] overflow-hidden rounded-xl">
        <div className="loading-bar">
          <div className="animate-shimmer h-full w-full" />
        </div>
        <LoginSkeleton />
      </div>
    );
  }

  return (
    <div className="animate-scale-in mx-auto w-full max-w-[420px]">
      <div
        className={cn(
          "login-card auth-card-flat relative overflow-hidden rounded-2xl border border-border/70 bg-card p-7 sm:p-9 [@media(max-height:760px)]:p-6 [@media(max-height:760px)]:sm:p-7",
          isPending && "pointer-events-none opacity-90",
        )}
      >
        {isPending && (
          <div className="loading-bar" aria-hidden="true">
            <div className="animate-shimmer h-full w-full" />
          </div>
        )}

        <div className="animate-stagger-up mb-6 space-y-1.5 text-left [@media(max-height:760px)]:mb-4">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Bienvenido de nuevo
          </h2>
          <p className="text-sm text-muted-foreground">
            {loginType === "empleado"
              ? "Ingresa con tu documento y contraseña"
              : "Ingresa con el correo de tu empresa"}
          </p>
        </div>

        <div className="animate-stagger-up mb-6 grid grid-cols-2 gap-2 rounded-xl border border-border/80 bg-muted/30 p-1 [@media(max-height:760px)]:mb-4">
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleLoginTypeChange("empleado")}
            className={cn(
              "login-type-tab max-lg:min-h-11",
              loginType === "empleado" && "login-type-tab-active",
            )}
          >
            Soy empleado
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleLoginTypeChange("empresa")}
            className={cn(
              "login-type-tab max-lg:min-h-11",
              loginType === "empresa" && "login-type-tab-active",
            )}
          >
            Soy empresa
          </button>
        </div>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-5 [@media(max-height:760px)]:space-y-3.5"
            noValidate
          >
            <FormField
              control={form.control}
              name="loginType"
              render={({ field }) => (
                <input type="hidden" {...field} value={loginType} />
              )}
            />

            {loginType === "empleado" ? (
              <FormField
                control={form.control}
                name="documento"
                render={({ field }) => (
                  <FormItem className="animate-stagger-up stagger-1">
                    <FormLabel className="text-foreground/80">
                      Número de documento
                    </FormLabel>
                    <FormControl>
                      <div className="login-field relative rounded-xl">
                        <User className="field-icon pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          placeholder="12345678"
                          type="text"
                          inputMode="numeric"
                          autoComplete="username"
                          disabled={isPending}
                          className="h-12 rounded-xl border-border/80 lg:h-11 bg-background/80 pl-10 transition-all duration-300 focus-visible:ring-primary/30 disabled:opacity-60"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="animate-stagger-up stagger-1">
                    <FormLabel className="text-foreground/80">
                      Correo electrónico
                    </FormLabel>
                    <FormControl>
                      <div className="login-field relative rounded-xl">
                        <Mail className="field-icon pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          placeholder="correo@empresa.com"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          maxLength={EMAIL_MAX_LENGTH}
                          disabled={isPending}
                          className="h-12 rounded-xl border-border/80 lg:h-11 bg-background/80 pl-10 transition-all duration-300 focus-visible:ring-primary/30 disabled:opacity-60"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem className="animate-stagger-up stagger-2">
                  <div className="flex items-center justify-between">
                    <FormLabel className="text-foreground/80">
                      Contraseña
                    </FormLabel>
                    {loginType === "empresa" ? (
                      <Link
                        to={ROUTES.forgotPassword}
                        className="link-hover text-xs font-medium text-primary hover:text-primary/80"
                      >
                        ¿Olvidaste tu contraseña?
                      </Link>
                    ) : null}
                  </div>
                  <FormControl>
                    <div className="login-field relative rounded-xl">
                      <Lock className="field-icon pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        autoComplete="current-password"
                        disabled={isPending}
                        className="h-12 rounded-xl border-border/80 lg:h-11 bg-background/80 pl-10 pr-11 transition-all duration-300 focus-visible:ring-primary/30 disabled:opacity-60"
                        {...field}
                      />
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-muted-foreground transition-all duration-300 hover:scale-110 hover:text-foreground disabled:opacity-50"
                        aria-label={
                          showPassword
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                        }
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="rememberMe"
              render={({ field }) => (
                <FormItem className="animate-stagger-up stagger-3 flex items-center gap-2 space-y-0">
                  <FormControl>
                    <Checkbox
                      id="remember"
                      checked={field.value}
                      onCheckedChange={(checked) =>
                        field.onChange(checked === true)
                      }
                      disabled={isPending}
                    />
                  </FormControl>
                  <FormLabel
                    htmlFor="remember"
                    className="cursor-pointer text-sm font-normal text-muted-foreground transition-colors duration-300 hover:text-foreground"
                  >
                    Recordarme en este dispositivo
                  </FormLabel>
                </FormItem>
              )}
            />

            {error && (
              <div
                role="alert"
                className="animate-shake rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              >
                {error instanceof ApiError
                  ? error.message
                  : "Credenciales incorrectas. Verifica tus datos e intenta de nuevo."}
              </div>
            )}

            <Button
              type="submit"
              disabled={isPending}
              className={cn(
                "btn-login animate-stagger-up stagger-4 h-12 w-full lg:h-11 rounded-xl bg-gradient-primary text-base font-semibold text-primary-foreground shadow-md",
                isPending && "animate-pulse-glow",
              )}
            >
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Validando credenciales...
                </span>
              ) : (
                <>
                  Ingresar
                  <ArrowRight className="btn-arrow h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </Form>

        {loginType === "empleado" ? (
          env.selfRegistrationEnabled ? (
          <div className="animate-stagger-up stagger-5 mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center [@media(max-height:760px)]:mt-4">
            <p className="text-sm text-muted-foreground">¿Primera vez aquí?</p>
            <Button
              variant="outline"
              asChild
              disabled={isPending}
              className="auth-outline-btn h-9 rounded-xl px-6 font-medium transition-all duration-300"
            >
              <Link to={`${ROUTES.register}?activar=1`}>Activa tu cuenta</Link>
            </Button>
          </div>
          ) : null
        ) : (
          <div className="animate-stagger-up stagger-5 mt-6 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground [@media(max-height:760px)]:mt-4">
            <Building2 className="h-4 w-4 text-primary" />
            Acceso exclusivo para cuentas de empresa
          </div>
        )}

        <SupportLink
          className="animate-stagger-up stagger-6 mt-4"
          contexto="login"
          pregunta="¿Problemas para ingresar?"
          titulo="Problemas para ingresar"
          placeholder="Ej.: Escribo mi documento y contraseña y me dice que no son válidos."
        />

        {isPending && (
          <div
            className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/20 backdrop-blur-[1px]"
            aria-hidden="true"
          >
            <div className="flex items-center gap-2 rounded-full bg-background/90 px-4 py-2 text-sm font-medium text-muted-foreground shadow-lg ring-1 ring-border/50">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
              Conectando con el servidor...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
