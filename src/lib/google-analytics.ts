// Google Analytics is loaded only after the visitor accepts (cookie nm_consent=granted).
// Nothing is requested from Google before that.
export const GA_MEASUREMENT_ID = "G-62DJNGTDWT";

type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; [k: string]: unknown };

export function loadGoogleAnalytics(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as W;
  if (w.__nmGaLoaded) return false;
  w.__nmGaLoaded = true;
  w[`ga-disable-${GA_MEASUREMENT_ID}`] = false;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params -- gtag.js needs the Arguments object
    w.dataLayer!.push(arguments);
  };
  w.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  w.gtag("js", new Date());
  w.gtag("config", GA_MEASUREMENT_ID, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(s);
  return true;
}

/** Names of GA cookies present in a cookie string. */
export function gaCookieNames(cookie: string): string[] {
  return cookie
    .split(";")
    .map((c) => c.trim().split("=")[0] ?? "")
    .filter((n) => n === "_ga" || n.startsWith("_ga_"));
}

export function disableGoogleAnalytics() {
  if (typeof window === "undefined") return;
  (window as unknown as W)[`ga-disable-${GA_MEASUREMENT_ID}`] = true;
  const host = location.hostname;
  const domains = ["", `;domain=${host}`, `;domain=.${host}`, ";domain=.nm-insight.com"];
  for (const name of gaCookieNames(document.cookie)) {
    for (const d of domains) {
      document.cookie = `${name}=;path=/;max-age=0;expires=Thu, 01 Jan 1970 00:00:00 GMT${d}`;
    }
  }
}
