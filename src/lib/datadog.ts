/**
 * Optional DataDog browser RUM + log-forwarding integration.
 *
 * Activated only when the `@datadog/browser-rum` package is installed and both
 * `NEXT_PUBLIC_DATADOG_APPLICATION_ID` and `NEXT_PUBLIC_DATADOG_CLIENT_TOKEN`
 * are set. Otherwise `initDatadog` no-ops so the app builds and runs without
 * the optional observability vendor.
 *
 * To enable: `npm install @datadog/browser-rum @datadog/browser-logs`.
 */

const RUM_SPECIFIER = ["@datadog", "browser-rum"].join("/");
const LOGS_SPECIFIER = ["@datadog", "browser-logs"].join("/");

interface DatadogRumLike {
  init: (options: Record<string, unknown>) => void;
  startSessionReplayRecording: () => void;
}

interface DatadogLogsLike {
  init: (options: Record<string, unknown>) => void;
  logger: { info: (message: string) => void };
}

function isConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_DATADOG_APPLICATION_ID &&
      process.env.NEXT_PUBLIC_DATADOG_CLIENT_TOKEN
  );
}

export function isDatadogConfigured(): boolean {
  return isConfigured();
}

export async function initDatadog(): Promise<boolean> {
  if (typeof window === "undefined" || !isConfigured()) return false;

  try {
    const rumModule = (await import(RUM_SPECIFIER)) as { datadogRum?: DatadogRumLike };
    const logsModule = (await import(LOGS_SPECIFIER)) as { datadogLogs?: DatadogLogsLike };

    const { datadogRum } = rumModule;
    const { datadogLogs } = logsModule;
    if (!datadogRum || !datadogLogs) return false;

    const site = "datadoghq.eu";
    const service = "luminalearn";
    const env = process.env.NODE_ENV || "development";

    datadogRum.init({
      applicationId: process.env.NEXT_PUBLIC_DATADOG_APPLICATION_ID,
      clientToken: process.env.NEXT_PUBLIC_DATADOG_CLIENT_TOKEN,
      site,
      service,
      env,
      version: "1.0.0",
      sessionSampleRate: 100,
      sessionReplaySampleRate: 20,
      trackUserInteractions: true,
      trackResources: true,
      trackLongTasks: true,
      defaultPrivacyLevel: "mask-user-input",
    });
    datadogRum.startSessionReplayRecording();

    datadogLogs.init({
      applicationId: process.env.NEXT_PUBLIC_DATADOG_APPLICATION_ID,
      clientToken: process.env.NEXT_PUBLIC_DATADOG_CLIENT_TOKEN,
      site,
      service,
      env,
      forwardErrorsToLogs: true,
      sessionSampleRate: 100,
    });

    datadogLogs.logger.info("DataDog initialized");
    return true;
  } catch {
    // SDK not installed — monitoring stays disabled.
    return false;
  }
}