"use client";

import { useEffect } from "react";

/** A streamed section may arrive after the browser has resolved the initial fragment. */
export function AccountFragment() {
  useEffect(() => {
    const index = document.getElementById("account-index");
    if (!index) return;
    const sync = () => {
      const target = document.getElementById(window.location.hash.slice(1));
      index.querySelectorAll("[data-current-section]").forEach(element => element.removeAttribute("data-current-section"));
      if (!target?.classList.contains("account-screen") || !index.contains(target)) return;
      target.setAttribute("data-current-section", "");
      target.scrollIntoView({ block: "start" });
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  return null;
}
