// Small enhancements shared by all pages. Everything works without it.

// 1. Spam-safe email: the address only exists after a real browser runs this,
//    so scrapers reading the HTML never see it.
//    Markup: <a class="js-mail" data-user="info" data-domain="jorienvanrijswijk.nl" data-show="address|label">Email me</a>
document.querySelectorAll(".js-mail").forEach(a => {
  const address = `${a.dataset.user}@${a.dataset.domain}`;
  a.href = `mailto:${address}`;
  if (a.dataset.show === "address") a.textContent = address;
});

// 2. Case study contents: highlight the section in view.
const tocLinks = [...document.querySelectorAll(".toc a")];
if (tocLinks.length && "IntersectionObserver" in window) {
  const byId = new Map(tocLinks.map(a => [a.getAttribute("href").slice(1), a]));
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      tocLinks.forEach(a => a.classList.remove("on"));
      byId.get(e.target.id)?.classList.add("on");
    });
  }, { rootMargin: "-30% 0px -60% 0px" });
  byId.forEach((_, id) => { const s = document.getElementById(id); if (s) observer.observe(s); });
}

// 3. Lightbox for gallery photos, certificates and screenshots.
//    Any button with data-lightbox opens it. Options on the button:
//    data-lightbox="a.png"         one image (or "a.png|b.png" for a small set)
//    data-alt="…"                  alt text ("|"-separated for a set)
//    data-caption="…"              text under the image ("|"-separated for a set)
//    data-gallery="name"           arrow through every button with the same name
//    data-tall                     a full-page screenshot: shown at reading width, scrolls
const openers = [...document.querySelectorAll(".gallery button, [data-lightbox]")];
if (openers.length) {
  let lightbox = document.querySelector(".lightbox");
  if (!lightbox) {
    lightbox = document.createElement("div");
    lightbox.className = "lightbox";
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-label", "Enlarged image");
    lightbox.innerHTML = '<button type="button">Close</button><img alt="">';
    document.body.append(lightbox);
  }
  const close = lightbox.querySelector("button");
  close.classList.add("lb-close");
  const img = lightbox.querySelector("img");
  const fig = document.createElement("figure");
  const cap = document.createElement("p");
  cap.className = "lb-cap";
  img.replaceWith(fig);
  fig.append(img, cap);
  const navButton = (cls, label, text) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = `lb-nav ${cls}`; b.textContent = text; b.setAttribute("aria-label", label);
    lightbox.append(b); return b;
  };
  const prev = navButton("prev", "Previous image", "←");
  const next = navButton("next", "Next image", "→");

  const itemsOf = b => {
    const thumb = b.querySelector("img");
    const srcs = (b.dataset.lightbox ?? thumb.src).split("|");
    const alts = (b.dataset.alt ?? thumb?.alt ?? "").split("|");
    const caps = (b.dataset.caption ?? "").split("|");
    return srcs.map((src, i) => ({ src, alt: alts[i] ?? alts[0], caption: caps[i] ?? "", tall: "tall" in b.dataset, opener: b }));
  };
  let items = [], index = 0, opener = null;
  const show = () => {
    const it = items[index];
    img.src = it.src;
    img.alt = it.alt;
    const count = items.length > 1 ? `${index + 1} / ${items.length}` : "";
    cap.textContent = [it.caption, count].filter(Boolean).join("  ·  ");
    cap.hidden = !cap.textContent;
    prev.hidden = next.hidden = items.length < 2;
    lightbox.classList.toggle("tall", it.tall);
    lightbox.scrollTop = 0;
  };
  const step = d => { index = (index + d + items.length) % items.length; show(); };
  const hide = () => {
    lightbox.classList.remove("open");
    document.documentElement.style.overflow = "";
    opener?.focus();
  };
  openers.forEach(b => b.addEventListener("click", () => {
    const group = b.dataset.gallery ? openers.filter(o => o.dataset.gallery === b.dataset.gallery) : [b];
    items = group.flatMap(itemsOf);
    index = items.findIndex(it => it.opener === b);
    opener = b;
    show();
    lightbox.classList.add("open");
    document.documentElement.style.overflow = "hidden";
    close.focus();
  }));
  close.addEventListener("click", hide);
  prev.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  img.addEventListener("click", () => { if (!lightbox.classList.contains("tall")) hide(); });
  lightbox.addEventListener("click", e => { if (e.target === lightbox) hide(); });
  lightbox.addEventListener("keydown", e => {
    if (e.key === "Escape") hide();
    if (items.length > 1 && e.key === "ArrowRight") step(1);
    if (items.length > 1 && e.key === "ArrowLeft") step(-1);
  });
}
