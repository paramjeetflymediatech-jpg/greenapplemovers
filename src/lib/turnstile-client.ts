"use client";

export interface TurnstileRenderOptions {
  sitekey: string;
  theme?: "light" | "dark" | "auto";
  size?: "normal" | "compact" | "flexible";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
}

export interface TurnstileApi {
  render: (container: HTMLElement | string, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
  getResponse: (widgetId?: string) => string | undefined;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
    __gamTurnstileLoader?: Promise<TurnstileApi>;
  }
}

const SCRIPT_ID = "cf-turnstile-script";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export function loadTurnstileApi(): Promise<TurnstileApi> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Turnstile can only load in the browser"));
  }
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (window.__gamTurnstileLoader) {
    return window.__gamTurnstileLoader;
  }

  window.__gamTurnstileLoader = new Promise<TurnstileApi>((resolve, reject) => {
    const finish = () => {
      if (window.turnstile) {
        resolve(window.turnstile);
      } else {
        window.__gamTurnstileLoader = undefined;
        reject(new Error("Cloudflare Turnstile API failed to initialize"));
      }
    };

    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (window.turnstile) {
        resolve(window.turnstile);
        return;
      }
      existing.addEventListener("load", finish, { once: true });
      existing.addEventListener(
        "error",
        () => {
          window.__gamTurnstileLoader = undefined;
          reject(new Error("Failed to load Cloudflare Turnstile script"));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener("load", finish, { once: true });
    script.addEventListener(
      "error",
      () => {
        window.__gamTurnstileLoader = undefined;
        reject(new Error("Failed to load Cloudflare Turnstile script"));
      },
      { once: true }
    );
    document.head.appendChild(script);
  });

  return window.__gamTurnstileLoader;
}
