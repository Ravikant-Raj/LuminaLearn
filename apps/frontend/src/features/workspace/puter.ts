export interface PuterClient {
  auth: {
    isSignedIn: () => boolean;
    signIn: () => Promise<unknown>;
    signOut: () => Promise<void>;
    getUser: () => Promise<{ username?: string; username_display?: string }>;
  };
  ai: {
    chat: (prompt: string) => Promise<string | { message?: { content?: string } }>;
  };
}

declare global {
  interface Window {
    puter?: PuterClient;
  }
}

let puterLoad: Promise<PuterClient> | null = null;

export function loadPuter(): Promise<PuterClient> {
  if (window.puter) return Promise.resolve(window.puter);
  if (puterLoad) return puterLoad;

  puterLoad = new Promise<PuterClient>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-lumina-puter="true"]');
    const script = existing ?? document.createElement("script");
    const onLoad = () => window.puter ? resolve(window.puter) : reject(new Error("Puter did not finish loading."));
    const onError = () => reject(new Error("Puter could not load. Check your connection and try again."));

    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener("error", onError, { once: true });
    if (!existing) {
      script.src = "https://js.puter.com/v2/";
      script.async = true;
      script.dataset.luminaPuter = "true";
      document.body.appendChild(script);
    }
  }).catch((error: unknown) => {
    puterLoad = null;
    throw error;
  });

  return puterLoad!;
}

export function getPuterText(result: Awaited<ReturnType<PuterClient["ai"]["chat"]>>): string {
  return typeof result === "string" ? result : result.message?.content ?? "";
}
