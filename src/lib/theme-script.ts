export const THEME_KEY = "mac-theme";

/**
 * Runs in <head> before first paint (see layout.tsx) so the right theme is on
 * <html> before anything renders: no flash, no hydration mismatch.
 */
export const themeInitScript = `(function(){try{var p=localStorage.getItem("${THEME_KEY}");if(p!=="light"&&p!=="dark"&&p!=="system")p="system";var d=p==="dark"||(p==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;e.dataset.theme=d?"dark":"light";e.dataset.themePref=p;e.style.colorScheme=d?"dark":"light"}catch(_){}})()`;
