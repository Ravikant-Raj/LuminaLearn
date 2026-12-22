/**
 * Optional Sentry integration.
 *
 * Activated only when `NEXT_PUBLIC_SENTRY_DSN` is configured *and* the
 * `@sentry/nextjs` package has been installed. When either is missing this
 * module becomes a silent no-op, so the app never fails to build because an
 * optional observability vendor is absent.
 *
 * To enable: `npm install @sentry/nextjs` and set `NEXT_PUBLIC_SENTRY_DSN`.
 */

interface SentryLike {
  init: (options: Record<string, unknown>) => void;
  captureException: (error: unknown) => void;
  captureMessage: (message: string) => void;
  setUser: (user: { id: string } | null) => void;
}

const SDK_SPECIFIER = ["@sentry", "nextjs"].join("/");

let cached: SentryLike | null | undefined;

function getDsn(): string | undefined {
  return process.env.NEXT_PUBLIC_SENTRY_DSN || undefined;
}

/** Loads the SDK lazily; returns `null` when unavailable or unconfigured. */
function loadSentry(): SentryLike | null {
  if (cached !== undefined) return cached;
  cached = null;
  return cached;
}

export function isSentryConfigured(): boolean {
  return Boolean(getDsn()) && loadSentry() !== null;
}

export async function initSentry(): Promise<boolean> {
  if (!getDsn()) return false;

  const sdk = (await import(SDK_SPECIFIER)) as SentryLike | undefined;
  cached = sdk ?? null;
  if (!cached) return false;

  cached.init({
    dsn: getDsn(),
    environment: process.env.NODE_ENV || "development",
    tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
    ignoreErrors: ["top.GLOBALS", "chrome-extension://", "moz-extension://"],
  });

  return true;
}

export async function captureException(error: unknown): Promise<void> {
  if (!getDsn()) return;
  const sdk = loadSentry() ?? (await loadSentryLazily());
  if (!sdk) {
    console.error("[sentry unavailable]", error);
    return;
  }
  sdk.captureException(error);
}

export async function captureMessage(message: string): Promise<void> {
  if (!getDsn()) return;
  const sdk = loadSentry() ?? (await loadSentryLazily());
  sdk?.captureMessage(message);
}

async function loadSentryLazily(): Promise<SentryLike | null> {
  try {
    const sdk = (await import(SDK_SPECIFIER)) as SentryLike | undefined;
    cached = sdk ?? null;
    return cached;
  } catch {
    return null;
  }
}

export async function setSentryUser(userId: string | null): Promise<void> {
  if (!getDsn()) return;
  const sdk = loadSentry() ?? (await loadSentryLazily());
  if (!sdk) return;
  if (userId) sdk.setUser({ id: userId });
  else sdk.setUser(null);
}