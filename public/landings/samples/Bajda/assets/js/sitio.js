// Interacciones de la landing. Sin dependencias; sin JavaScript el contenido se ve completo.
(() => {
  const todos = (s, d = document) => [...d.querySelectorAll(s)];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  // En pantallas chicas, el botón abre el menú.
  const boton = document.querySelector(".hamburguesa");
  const menu = document.getElementById("menu");
  const abrir = (si) => { boton.setAttribute("aria-expanded", si); menu.classList.toggle("abierto", si); };
  boton?.addEventListener("click", () => abrir(boton.getAttribute("aria-expanded") !== "true"));
  menu?.addEventListener("click", (e) => { if (e.target.closest("a")) abrir(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && boton) abrir(false); });

  // Catálogo: pestañas.
  const pestanas = todos('[role="tab"]');
  const elegir = (tab) => pestanas.forEach((t) => {
    const si = t === tab;
    t.setAttribute("aria-selected", si);
    t.tabIndex = si ? 0 : -1;
    const panel = document.getElementById(t.getAttribute("aria-controls"));
    if (panel) panel.hidden = !si;
  });
  pestanas.forEach((t, i) => {
    t.addEventListener("click", () => elegir(t));
    t.addEventListener("keydown", (e) => {
      const paso = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!paso) return;
      const otra = pestanas[(i + paso + pestanas.length) % pestanas.length];
      elegir(otra); otra.focus();
    });
  });
  if (pestanas[0]) elegir(pestanas[0]);

  // Ingeniería: cada ítem muestra su foto y su explicación.
  const ing = document.querySelector(".ingenieria");
  if (ing) {
    const items = todos("[data-item]", ing);
    const activar = (n) => {
      ing.dataset.activo = n;
      items.forEach((b) => b.setAttribute("aria-expanded", b.dataset.item === String(n)));
    };
    items.forEach((b) => b.addEventListener("click", () => activar(b.dataset.item)));
  }

  // Obras: flechas del carrusel.
  const carrusel = document.querySelector(".carrusel");
  if (carrusel) {
    const flechas = todos("[data-mover]");
    const estado = () => flechas.forEach((f) => {
      f.disabled = f.dataset.mover === "-1" ? carrusel.scrollLeft < 4 : carrusel.scrollLeft + carrusel.clientWidth > carrusel.scrollWidth - 4;
    });
    flechas.forEach((f) => f.addEventListener("click", () => {
      const ancho = carrusel.firstElementChild?.getBoundingClientRect().width ?? carrusel.clientWidth;
      carrusel.scrollBy({ left: ancho * Number(f.dataset.mover), behavior: quieto ? "auto" : "smooth" });
    }));
    carrusel.addEventListener("scroll", estado, { passive: true });
    addEventListener("resize", estado);
    estado();
  }

  // Formulario: mientras no tenga destino, no finge que envió.
  const form = document.querySelector(".formulario");
  form?.addEventListener("submit", (e) => {
    if (form.getAttribute("action")) return;
    e.preventDefault();
    const aviso = form.querySelector(".aviso");
    if (aviso) aviso.hidden = false;
  });

})();
