// Unlocks a page made with tools/lock-page.mjs: decrypts the content of <main> with the visitor's password.
// The password is kept for this browser session only, so reloading or coming back doesn't ask again.
(() => {
  const payload = JSON.parse(document.getElementById("locked").textContent);
  const main = document.querySelector("main");
  const form = main.querySelector(".lock-form");
  const input = main.querySelector("#lock-pw");
  const error = main.querySelector(".lock-error");
  const KEY = "unlock:" + location.pathname;
  // site.js sits next to this file; it adds the lightbox, contents highlight and email link once the content is in
  const SITE_JS = document.currentScript.src.replace(/lock\.js(\?.*)?$/, "site.js");
  const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

  async function decrypt(password) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: bytes(payload.salt), iterations: payload.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(payload.iv) }, key, bytes(payload.data));
    return new TextDecoder().decode(plain);
  }

  function show(html) {
    main.innerHTML = html;
    const s = document.createElement("script");
    s.src = SITE_JS;
    document.body.append(s);
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    else main.querySelector("h1")?.focus?.();
  }

  async function tryUnlock(password, remember) {
    try {
      const html = await decrypt(password);
      if (remember) { try { sessionStorage.setItem(KEY, password); } catch {} }
      show(html);
      return true;
    } catch { return false; }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    error.hidden = true;
    form.querySelector("button").disabled = true;
    const ok = await tryUnlock(input.value, true);
    if (!ok) { error.hidden = false; input.select(); form.querySelector("button").disabled = false; }
  });

  let saved = null;
  try { saved = sessionStorage.getItem(KEY); } catch {}
  if (saved) tryUnlock(saved, false);
  else input.focus();
})();
