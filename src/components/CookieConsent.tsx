"use client";

import { useEffect, useSyncExternalStore } from "react";
import { cookies } from "@/content/site";
import { getConsent, getServerConsent, setConsent, startPixel, subscribeConsent } from "@/lib/pixel";

/** The question about the Meta Pixel. Both answers look the same on purpose: refusing has to be as easy as agreeing. */
export function CookieConsent() {
  const consent = useSyncExternalStore(subscribeConsent, getConsent, getServerConsent);

  // A returning visitor who agreed earlier.
  useEffect(() => {
    if (getConsent() === "granted") startPixel();
  }, []);

  if (consent !== "undecided") return null;

  return (
    <section
      aria-label={cookies.label}
      className="fixed inset-x-0 bottom-0 z-[45] border-t border-rule-strong bg-ink px-5 pt-5 pb-[calc(20px+env(safe-area-inset-bottom))] text-ivory md:right-auto md:bottom-6 md:left-6 md:w-[420px] md:border md:p-6"
    >
      <p className="text-[15px] leading-[1.6] text-ivory-dim">
        {cookies.body}{" "}
        <a href="/polityka-prywatnosci#cookies" className="link-quiet text-ivory underline">
          {cookies.more}
        </a>
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setConsent("denied")} className="btn btn-ivory min-h-12 px-4">
          {cookies.deny}
        </button>
        <button type="button" onClick={() => setConsent("granted")} className="btn btn-ivory min-h-12 px-4">
          {cookies.allow}
        </button>
      </div>
    </section>
  );
}

/** Withdraws the current decision and asks again. */
export function CookieSettings({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => setConsent("undecided")} className={className}>
      {cookies.settings}
    </button>
  );
}
