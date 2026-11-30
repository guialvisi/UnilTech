"use strict";

// 01. Movimento: a preferência do visitante tem prioridade.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const motionDisabled = () => reducedMotion.matches;
document.getElementById("year").textContent = new Date().getFullYear();

// 02. Menu de celular, com navegação nativa e suporte à tecla Escape.
const menuButton = document.querySelector(".menu-toggle");
const mainNav = document.getElementById("main-nav");
menuButton.hidden = false;
function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  mainNav.classList.toggle("is-open", open);
  if (mobileLayout?.matches) mainNav.inert = !open;
}
menuButton.addEventListener("click", () =>
  setMenu(menuButton.getAttribute("aria-expanded") !== "true"),
);
mainNav
  .querySelectorAll("a")
  .forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    menuButton.getAttribute("aria-expanded") === "true"
  ) {
    setMenu(false);
    menuButton.focus();
  }
});
const mobileLayout = window.matchMedia("(max-width: 960px)");
function syncMenuLayout() {
  setMenu(false);
  mainNav.inert = mobileLayout.matches;
}
mobileLayout.addEventListener("change", syncMenuLayout);
syncMenuLayout();

// 03. Revela as seções uma única vez. Sem JavaScript, tudo continua visível.
const revealElements = document.querySelectorAll(".reveal");
let revealObserver;
function setupReveals() {
  revealObserver?.disconnect();
  revealElements.forEach((element) => element.classList.remove("is-pending"));
  if (motionDisabled() || !("IntersectionObserver" in window)) return;
  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove("is-pending");
        entry.target.dataset.revealed = "true";
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.08 },
  );
  revealElements.forEach((element) => {
    if (element.dataset.revealed || element.getBoundingClientRect().bottom < 0)
      return;
    if (element.parentElement.matches(".process-grid, .work-grid")) {
      const index = [...element.parentElement.children].indexOf(element);
      element.style.setProperty("--delay", `${Math.min(index, 3) * 100}ms`);
    }
    element.classList.add("is-pending");
    revealObserver.observe(element);
  });
}

// 04. Entrada dos títulos por palavra, preservando espaços e marcação semântica.
const textHeadings = document.querySelectorAll(
  ".section-heading h2, .service-intro h2, .contact-title",
);
let textObserver;
function setupHeadings() {
  textObserver?.disconnect();
  textHeadings.forEach((heading) =>
    heading.classList.remove("type-ready", "type-visible"),
  );
  if (motionDisabled() || !("IntersectionObserver" in window)) return;
  textObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("type-visible");
        textObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.1 },
  );
  textHeadings.forEach((heading) => {
    if (!heading.dataset.wordsReady) {
      const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      let index = 0;
      nodes.forEach((node) => {
        const fragment = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            fragment.append(document.createTextNode(part));
            return;
          }
          const word = document.createElement("span");
          word.className = "type-word";
          word.textContent = part;
          word.style.setProperty(
            "--word-delay",
            `${Math.min(index++, 9) * 80}ms`,
          );
          fragment.append(word);
        });
        node.replaceWith(fragment);
      });
      heading.dataset.wordsReady = "true";
    }
    if (heading.getBoundingClientRect().bottom < 0) return;
    heading.classList.add("type-ready");
    textObserver.observe(heading);
  });
}

// 05. Partículas decorativas, sem imagens remotas nem captura do cursor.
const particleLayer = document.querySelector(".hero-particles");
for (let index = 0; index < 22; index++) {
  const particle = document.createElement("span");
  particle.style.left = `${(index * 43 + 9) % 100}%`;
  particle.style.top = `${(index * 29 + 13) % 100}%`;
  particle.style.setProperty("--duration", `${6 + (index % 7)}s`);
  particle.style.setProperty("--delay", `${-(index % 8)}s`);
  particleLayer.append(particle);
}

// 06. As miniaturas são composições HTML locais, não projetos de clientes.
const thumbnails = document.querySelectorAll(".thumbnail");
// As dimensões visuais são calculadas sem deixar os 900 px internos alargarem o card.
function previewDimensions(width, naturalHeight, virtualWidth) {
  if (width <= 0 || naturalHeight <= 0 || virtualWidth <= 0) return null;
  const scale = width / virtualWidth;
  return { scale, height: Math.ceil(naturalHeight * scale) };
}
function setStyleIfChanged(element, property, value) {
  if (element.style.getPropertyValue(property) !== value)
    element.style.setProperty(property, value);
}
function scaleThumbnails() {
  const layouts = [...thumbnails].map((thumbnail) => {
    const sample = thumbnail.querySelector(".concept-site");
    return {
      thumbnail,
      size: previewDimensions(
        thumbnail.clientWidth,
        sample?.offsetHeight || 540,
        900,
      ),
    };
  });
  layouts.forEach(({ thumbnail, size }) => {
    if (!size) return;
    setStyleIfChanged(thumbnail, "--sample-scale", String(size.scale));
    setStyleIfChanged(thumbnail, "--sample-height", `${size.height}px`);
  });
}
let thumbnailFrame = 0;
function scheduleThumbnails() {
  if (!thumbnailFrame)
    thumbnailFrame = requestAnimationFrame(() => {
      thumbnailFrame = 0;
      scaleThumbnails();
    });
}
scaleThumbnails();
if ("ResizeObserver" in window) {
  const thumbnailObserver = new ResizeObserver(scheduleThumbnails);
  thumbnails.forEach((thumbnail) => {
    thumbnailObserver.observe(thumbnail);
    thumbnailObserver.observe(thumbnail.querySelector(".concept-site"));
  });
} else {
  window.addEventListener("resize", scheduleThumbnails);
}
document.fonts?.ready.then(scheduleThumbnails);

// 07. Prévia em modal: teclado, fechamento nativo e alternância de dispositivo.
const conceptDialog = document.getElementById("concept-dialog");
const conceptTitle = document.getElementById("concept-title");
const deviceFrame = document.getElementById("device-frame");
const deviceStatus = document.getElementById("device-status");
const deviceButtons = document.querySelectorAll(".device-controls button");
const conceptNames = {
  forma: "Forma — arquitetura",
  pulse: "Pulse — plataforma digital",
  mov: "Mov. — estúdio criativo",
};
let openingButton;
let deviceAnimation;
let deviceFitFrame = 0;
const phoneScreen = window.matchMedia("(max-width: 600px)");
function fitDevicePreview() {
  if (deviceFrame.dataset.device === "mobile") {
    deviceFrame.style.removeProperty("height");
    deviceFrame.style.removeProperty("--device-scale");
    return;
  }
  const sample = deviceFrame.firstElementChild;
  const size = previewDimensions(
    deviceFrame.clientWidth,
    sample?.offsetHeight || 0,
    960,
  );
  if (!size) return;
  setStyleIfChanged(deviceFrame, "--device-scale", String(size.scale));
  setStyleIfChanged(deviceFrame, "height", `${size.height + 2}px`);
}
function scheduleDeviceFit() {
  if (!deviceFitFrame)
    deviceFitFrame = requestAnimationFrame(() => {
      deviceFitFrame = 0;
      fitDevicePreview();
    });
}
let previewObserver;
if ("ResizeObserver" in window) {
  previewObserver = new ResizeObserver(scheduleDeviceFit);
  previewObserver.observe(deviceFrame);
}
window.addEventListener("resize", scheduleDeviceFit);
window.visualViewport?.addEventListener("resize", scheduleDeviceFit);
document.fonts?.ready.then(scheduleDeviceFit);
function setDevice(device, animate = true) {
  if (!["desktop", "mobile"].includes(device)) return;
  const changed = deviceFrame.dataset.device !== device;
  deviceFrame.dataset.device = device;
  deviceButtons.forEach((button) =>
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.device === device),
    ),
  );
  deviceStatus.textContent = `${device === "mobile" ? "Visualização no celular" : "Visualização no computador"}. Conceito ilustrativo, sem vínculo com clientes.`;
  deviceAnimation?.cancel();
  fitDevicePreview();
  scheduleDeviceFit();
  if (changed && animate && !motionDisabled() && deviceFrame.animate) {
    deviceAnimation = deviceFrame.animate(
      [
        { opacity: 0.4, transform: "translateY(18px) scale(.98)" },
        { opacity: 1, transform: "translateY(0) scale(1)" },
      ],
      { duration: 650, easing: "cubic-bezier(.16,1,.3,1)" },
    );
  }
}
function openConcept(key, trigger) {
  const template = document.getElementById(`concept-${key}`);
  if (!template || !conceptNames[key]) return;
  openingButton = trigger;
  conceptTitle.textContent = conceptNames[key];
  deviceFrame.replaceChildren(template.content.cloneNode(true));
  conceptDialog.showModal();
  setDevice(phoneScreen.matches ? "mobile" : "desktop", false);
  if (deviceFrame.firstElementChild)
    previewObserver?.observe(deviceFrame.firstElementChild);
  document.body.classList.add("dialog-open");
  conceptDialog.scrollTop = 0;
}
document.querySelectorAll(".work-open").forEach((button) => {
  button.addEventListener("click", () =>
    openConcept(button.dataset.concept, button),
  );
});
deviceButtons.forEach((button) =>
  button.addEventListener("click", () => setDevice(button.dataset.device)),
);
conceptDialog
  .querySelector(".dialog-close")
  .addEventListener("click", () => conceptDialog.close());
conceptDialog.addEventListener("click", (event) => {
  if (event.target !== conceptDialog) return;
  const bounds = conceptDialog.getBoundingClientRect();
  if (
    event.clientX < bounds.left ||
    event.clientX > bounds.right ||
    event.clientY < bounds.top ||
    event.clientY > bounds.bottom
  )
    conceptDialog.close();
});
conceptDialog.addEventListener("close", () => {
  document.body.classList.remove("dialog-open");
  deviceAnimation?.cancel();
  if (deviceFrame.firstElementChild)
    previewObserver?.unobserve(deviceFrame.firstElementChild);
  deviceFrame.replaceChildren();
  deviceFrame.style.removeProperty("height");
  deviceFrame.style.removeProperty("--device-scale");
  openingButton?.focus({ preventScroll: true });
});

// 08. Acordeão de serviços: uma especialidade por vez, sem limitar as dúvidas.
const serviceItems = document.querySelectorAll(".service-item");
serviceItems.forEach((item) =>
  item.addEventListener("toggle", () => {
    if (item.open)
      serviceItems.forEach((other) => {
        if (other !== item) other.open = false;
      });
  }),
);

// 09. Luz e inclinação nos cards com ponteiro fino.
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
document.querySelectorAll(".work-open").forEach((card) => {
  const art = card.querySelector(".work-art");
  if (!art) return;

  let pointerFrame = 0;
  function resetTilt() {
    cancelAnimationFrame(pointerFrame);
    art.style.removeProperty("transform");
  }

  card.addEventListener("pointermove", (event) => {
    if (
      motionDisabled() ||
      !finePointer.matches ||
      event.pointerType === "touch"
    ) return;

    cancelAnimationFrame(pointerFrame);
    pointerFrame = requestAnimationFrame(() => {
      const bounds = art.getBoundingClientRect();
      art.style.setProperty("--light-x", `${event.clientX - bounds.left}px`);
      art.style.setProperty("--light-y", `${event.clientY - bounds.top}px`);

      const rect = card.getBoundingClientRect();
      const rotY = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
      const rotX = -((event.clientY - rect.top) / rect.height - 0.5) * 12;
      art.style.transform = `rotateY(${rotY}deg) rotateX(${rotX}deg)`;
    });
  });
  card.addEventListener("pointerleave", resetTilt);
  card.addEventListener("pointercancel", resetTilt);
  reducedMotion.addEventListener("change", resetTilt);
  finePointer.addEventListener("change", resetTilt);
});
document.querySelectorAll(".button").forEach((button) =>
  button.addEventListener("click", (event) => {
    if (motionDisabled()) return;
    const bounds = button.getBoundingClientRect();
    const ripple = document.createElement("span");
    ripple.className = "click-ripple";
    ripple.setAttribute("aria-hidden", "true");
    ripple.style.left = `${event.detail ? event.clientX - bounds.left : bounds.width / 2}px`;
    ripple.style.top = `${event.detail ? event.clientY - bounds.top : bounds.height / 2}px`;
    button.append(ripple);
    ripple.addEventListener("animationend", () => ripple.remove(), {
      once: true,
    });
  }),
);

// 10. Progresso de leitura, atualizado no máximo uma vez por quadro.
const pageProgress = document.createElement("div");
pageProgress.className = "page-progress";
pageProgress.setAttribute("aria-hidden", "true");
document.body.prepend(pageProgress);
let progressFrame = 0;
function updateProgress() {
  progressFrame = 0;
  const available = document.documentElement.scrollHeight - window.innerHeight;
  const progress =
    available > 0 ? Math.min(1, Math.max(0, window.scrollY / available)) : 0;
  pageProgress.style.transform = `scaleX(${progress})`;
}
function scheduleProgress() {
  if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
}
window.addEventListener("scroll", scheduleProgress, { passive: true });
window.addEventListener("resize", scheduleProgress);
if ("ResizeObserver" in window)
  new ResizeObserver(scheduleProgress).observe(document.body);

// 11. Respeita a configuração de movimento reduzido do dispositivo.
function applyMotionState() {
  document.documentElement.dataset.motion = motionDisabled()
    ? "paused"
    : "active";
  if (motionDisabled()) {
    deviceAnimation?.cancel();
    document
      .querySelectorAll(".click-ripple")
      .forEach((ripple) => ripple.remove());
  }
  setupReveals();
  setupHeadings();
}
reducedMotion.addEventListener("change", applyMotionState);
applyMotionState();
updateProgress();

// 12. Fitas de luz no fundo da página.
const canvas = document.getElementById("bg-canvas");
const ctx = canvas?.getContext("2d");
if (ctx) {
  let width, height;
  let canvasFrame = 0;
  let elapsed = 0;
  let previousTime;

  const strands = Array.from({ length: 30 }, (_, index) => ({
    period1: 8 + Math.random() * 6,
    period2: 8 + Math.random() * 6,
    lineWidth: 0.6 + Math.random() * 1.2,
    color: `rgba(${index % 6 === 0 ? "5, 185, 239" : "23, 96, 255"}, ${0.05 + Math.random() * 0.2})`,
  }));

  function resizeCanvas() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "lighter";
  }

  function drawCanvas(now) {
    if (previousTime !== undefined) {
      elapsed += Math.min(now - previousTime, 50) * 0.0006;
    }
    previousTime = now;
    ctx.clearRect(0, 0, width, height);

    const count = width < 960 ? 15 : strands.length;
    for (let index = 0; index < count; index++) {
      const strand = strands[index];
      const sin = Math.sin(elapsed / strand.period1);
      const cos = Math.cos(elapsed / strand.period2);
      ctx.beginPath();
      ctx.moveTo(-200 + (index * width) / count + sin * 100, height + 200);
      ctx.bezierCurveTo(
        width * 0.2 + cos * 200,
        height * 0.8,
        width * 0.8 + sin * 200,
        height * 0.2,
        width + 200,
        -200 + cos * 100,
      );
      ctx.lineWidth = strand.lineWidth;
      ctx.strokeStyle = strand.color;
      ctx.stroke();
    }
    canvasFrame = requestAnimationFrame(drawCanvas);
  }

  function updateCanvasMotion() {
    cancelAnimationFrame(canvasFrame);
    previousTime = undefined;
    if (motionDisabled()) {
      ctx.clearRect(0, 0, width, height);
    } else {
      canvasFrame = requestAnimationFrame(drawCanvas);
    }
  }

  window.addEventListener("resize", resizeCanvas);
  reducedMotion.addEventListener("change", updateCanvasMotion);
  resizeCanvas();
  updateCanvasMotion();
}

// 13. A intro abre a primeira tela enquanto o ícone segue para o cabeçalho.
const introLayer = document.getElementById("intro-layer");
const squircle = document.getElementById("intro-squircle");
const introLogo = document.getElementById("intro-logo");
const introTarget = document.querySelector(".site-header .brand");
const hero = document.querySelector(".hero");
if (introLayer && squircle?.animate && introLogo && introTarget && !motionDisabled()) {
  introLayer.hidden = false;
  hero?.classList.add("is-intro-pending");
  const animations = [];
  const introTimer = window.setTimeout(openIntro, 480);

  function closeIntro() {
    window.clearTimeout(introTimer);
    introLayer.hidden = true;
    hero?.classList.remove("is-intro-pending");
    animations.forEach((animation) => animation.cancel());
    reducedMotion.removeEventListener("change", closeIntro);
    document.removeEventListener("focusin", closeIntro);
  }

  function openIntro() {
    const target = introTarget.getBoundingClientRect();
    const start = squircle.getBoundingClientRect();
    const size = target.height;
    const x = target.left + size / 2 - (start.left + start.width / 2);
    const y = target.top + size / 2 - (start.top + start.height / 2);
    const timing = {
      duration: 960,
      easing: "cubic-bezier(0.76, 0, 0.24, 1)",
      fill: "forwards",
    };
    const startShape = {
      width: `${start.width}px`,
      height: `${start.height}px`,
      borderRadius: "0px",
      transform: "translate(0, 0)",
    };
    const endShape = {
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: "12px",
      transform: `translate(${x}px, ${y}px)`,
    };
    const fade = introLayer.animate([{ opacity: 1 }, { opacity: 0 }], {
      delay: timing.duration - 160,
      duration: 370,
      easing: "ease",
      fill: "forwards",
    });

    animations.push(
      fade,
      squircle.animate([startShape, endShape], timing),
      introLogo.animate([
        { width: "80px", height: "80px", borderRadius: "16px" },
        { width: `${size}px`, height: `${size}px`, borderRadius: "8px" },
      ], timing),
    );
    hero?.classList.remove("is-intro-pending");
    fade.addEventListener("finish", closeIntro, { once: true });
  }

  reducedMotion.addEventListener("change", closeIntro);
  document.addEventListener("focusin", closeIntro);
}

// Envia o orçamento e só confirma depois de o servidor salvar os dados.
const quoteForm = document.getElementById("quote-form");
const quoteStatus = document.getElementById("quote-status");
const quoteSubmit = quoteForm.querySelector('button[type="submit"]');

quoteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (quoteSubmit.disabled) return;
  quoteSubmit.disabled = true;
  quoteStatus.textContent = "Enviando…";
  try {
    const response = await fetch(quoteForm.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new URLSearchParams(new FormData(quoteForm)),
    });
    const result = await response.json();
    quoteStatus.textContent = result.message;
    if (response.ok) quoteForm.reset();
  } catch {
    quoteStatus.textContent = "O envio falhou. Tente novamente em instantes.";
  } finally {
    quoteSubmit.disabled = false;
  }
});

// Anima cada prévia na primeira vez em que ela aparece.
if ("IntersectionObserver" in window) {
  const scenes = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
      if (!isIntersecting || intersectionRatio < 0.55) return;
      target.classList.add("gallery-entered");
      scenes.unobserve(target);
    });
  }, { threshold: 0.55 });
  document.querySelectorAll(".showcase-grid .gallery-scene")
    .forEach((scene) => scenes.observe(scene));
}
