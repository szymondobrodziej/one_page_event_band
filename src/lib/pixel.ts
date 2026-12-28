/** Meta Pixel and the visitor's decision about it. Nothing is requested from Meta before the visitor agrees, which is
 *  also why Meta's <noscript> image is left out: without JavaScript there is no way to agree. */

export const META_PIXEL_ID = "1772065144449861";

const STORAGE_KEY = "a11-cookies";

/** "unknown" is the server and the first client render, before the stored decision can be read. */
export type Consent = "unknown" | "undecided" | "granted" | "denied";

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

let current: Consent = "unknown";
const listeners = new Set<() => void>();

function readStored(): Consent {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "granted" || stored === "denied" ? stored : "undecided";
  } catch {
    return "undecided";
  }
}

export function getConsent(): Consent {
  if (current === "unknown") current = readStored();
  return current;
}

export const getServerConsent = (): Consent => "unknown";

export function subscribeConsent(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** "undecided" reopens the question; until the visitor answers again, the pixel stays off. */
export function setConsent(next: Exclude<Consent, "unknown">) {
  current = next;
  try {
    if (next === "undecided") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage is blocked: the decision holds until the page is closed.
  }
  if (next === "granted") startPixel();
  else stopPixel();
  listeners.forEach((listener) => listener());
}

/** Meta's base code: queue the calls, then load fbevents.js. Safe to call again. */
export function startPixel() {
  if (window.fbq) {
    window.fbq("consent", "grant");
    return;
  }
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  }) as Fbq;
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  window.fbq = fbq;
  window._fbq ??= fbq;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);

  fbq("init", META_PIXEL_ID);
  fbq("track", "PageView");
}

/** A delivered enquiry. Only the fact is reported, none of the form's contents, and only with consent. */
export function trackLead() {
  if (getConsent() === "granted") window.fbq?.("track", "Lead");
}

function stopPixel() {
  window.fbq?.("consent", "revoke");
  // The pixel sets its cookies on the registrable domain, so they are cleared there as well as on the host.
  const domains = ["", `; domain=${location.hostname}`, `; domain=.${location.hostname.split(".").slice(-2).join(".")}`];
  for (const name of ["_fbp", "_fbc"]) {
    for (const domain of domains) document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
}
