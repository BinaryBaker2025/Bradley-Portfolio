const reveals = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("show");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  reveals.forEach((item) => observer.observe(item));
} else {
  reveals.forEach((item) => item.classList.add("show"));
}

const shots = document.querySelectorAll(".shot-grid img");

if (shots.length) {
  const MIN_ZOOM = 1;
  const MAX_ZOOM = 4;
  const ZOOM_STEP = 0.25;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const lightbox = document.createElement("div");
  lightbox.className = "lightbox";
  lightbox.setAttribute("role", "dialog");
  lightbox.setAttribute("aria-modal", "true");
  lightbox.setAttribute("aria-label", "Enlarged project screenshot");
  lightbox.setAttribute("aria-hidden", "true");

  const closeButton = document.createElement("button");
  closeButton.className = "lightbox-close";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close enlarged image");
  closeButton.textContent = "X";

  const toolbar = document.createElement("div");
  toolbar.className = "lightbox-toolbar";

  const zoomOutButton = document.createElement("button");
  zoomOutButton.className = "lightbox-control";
  zoomOutButton.type = "button";
  zoomOutButton.setAttribute("aria-label", "Zoom out");
  zoomOutButton.textContent = "-";

  const zoomValue = document.createElement("span");
  zoomValue.className = "lightbox-zoom-value";
  zoomValue.textContent = "100%";

  const zoomInButton = document.createElement("button");
  zoomInButton.className = "lightbox-control";
  zoomInButton.type = "button";
  zoomInButton.setAttribute("aria-label", "Zoom in");
  zoomInButton.textContent = "+";

  const resetZoomButton = document.createElement("button");
  resetZoomButton.className = "lightbox-control reset";
  resetZoomButton.type = "button";
  resetZoomButton.setAttribute("aria-label", "Reset zoom");
  resetZoomButton.textContent = "Reset";

  toolbar.append(zoomOutButton, zoomValue, zoomInButton, resetZoomButton);

  const stage = document.createElement("div");
  stage.className = "lightbox-stage";

  const lightboxImage = document.createElement("img");
  lightboxImage.className = "lightbox-image";
  lightboxImage.alt = "";
  stage.append(lightboxImage);

  const caption = document.createElement("p");
  caption.className = "lightbox-caption";
  caption.textContent = "";

  lightbox.append(closeButton, toolbar, stage, caption);
  document.body.append(lightbox);

  let lastFocusedShot = null;
  let zoomLevel = MIN_ZOOM;
  let fittedWidth = 0;
  let fittedHeight = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragScrollLeft = 0;
  let dragScrollTop = 0;

  const updateZoomControls = () => {
    zoomValue.textContent = `${Math.round(zoomLevel * 100)}%`;
    zoomOutButton.disabled = zoomLevel <= MIN_ZOOM;
    zoomInButton.disabled = zoomLevel >= MAX_ZOOM;
    resetZoomButton.disabled = zoomLevel === MIN_ZOOM;
    stage.classList.toggle("zoomed", zoomLevel > MIN_ZOOM);
  };

  const applyZoom = () => {
    if (!fittedWidth || !fittedHeight) {
      return;
    }

    lightboxImage.style.width = `${Math.round(fittedWidth * zoomLevel)}px`;
    lightboxImage.style.height = `${Math.round(fittedHeight * zoomLevel)}px`;
    updateZoomControls();
  };

  const setZoom = (nextZoom, anchorX = stage.clientWidth / 2, anchorY = stage.clientHeight / 2) => {
    const boundedZoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
    if (Math.abs(boundedZoom - zoomLevel) < 0.001 || !fittedWidth || !fittedHeight) {
      return;
    }

    const previousWidth = fittedWidth * zoomLevel;
    const previousHeight = fittedHeight * zoomLevel;
    const imageAnchorX = anchorX + stage.scrollLeft;
    const imageAnchorY = anchorY + stage.scrollTop;

    zoomLevel = boundedZoom;
    applyZoom();

    const nextWidth = fittedWidth * zoomLevel;
    const nextHeight = fittedHeight * zoomLevel;
    const maxScrollLeft = Math.max(0, nextWidth - stage.clientWidth);
    const maxScrollTop = Math.max(0, nextHeight - stage.clientHeight);

    if (previousWidth > 0 && previousHeight > 0) {
      stage.scrollLeft = clamp((imageAnchorX / previousWidth) * nextWidth - anchorX, 0, maxScrollLeft);
      stage.scrollTop = clamp((imageAnchorY / previousHeight) * nextHeight - anchorY, 0, maxScrollTop);
    }
  };

  const recalculateFit = () => {
    if (!lightboxImage.naturalWidth || !lightboxImage.naturalHeight) {
      return;
    }

    const maxWidth = Math.min(1100, window.innerWidth * 0.95);
    const maxHeight = Math.min(760, window.innerHeight * 0.78);
    const ratio = Math.min(maxWidth / lightboxImage.naturalWidth, maxHeight / lightboxImage.naturalHeight, 1);

    fittedWidth = lightboxImage.naturalWidth * ratio;
    fittedHeight = lightboxImage.naturalHeight * ratio;
    applyZoom();
  };

  const openLightbox = (img) => {
    lastFocusedShot = img;
    zoomLevel = MIN_ZOOM;
    lightboxImage.src = img.src;
    lightboxImage.alt = img.alt || "Project screenshot";
    caption.textContent = `${img.alt || "Project screenshot"} - use + / - buttons to zoom`;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    closeButton.focus();
  };

  const closeLightbox = () => {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    lightboxImage.removeAttribute("src");
    lightboxImage.style.removeProperty("width");
    lightboxImage.style.removeProperty("height");
    stage.scrollTop = 0;
    stage.scrollLeft = 0;
    fittedWidth = 0;
    fittedHeight = 0;
    zoomLevel = MIN_ZOOM;
    updateZoomControls();

    if (lastFocusedShot) {
      lastFocusedShot.focus();
    }
  };

  lightboxImage.addEventListener("load", () => {
    recalculateFit();
    updateZoomControls();
  });

  zoomInButton.addEventListener("click", () => setZoom(zoomLevel + ZOOM_STEP));
  zoomOutButton.addEventListener("click", () => setZoom(zoomLevel - ZOOM_STEP));
  resetZoomButton.addEventListener("click", () => setZoom(MIN_ZOOM));

  stage.addEventListener(
    "wheel",
    (event) => {
      if (!lightbox.classList.contains("open")) {
        return;
      }

      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        const direction = event.deltaY < 0 ? 1 : -1;
        const stageRect = stage.getBoundingClientRect();
        const anchorX = event.clientX - stageRect.left;
        const anchorY = event.clientY - stageRect.top;
        setZoom(zoomLevel + direction * ZOOM_STEP, anchorX, anchorY);
      }
    },
    { passive: false }
  );

  stage.addEventListener("pointerdown", (event) => {
    if (!lightbox.classList.contains("open") || zoomLevel <= MIN_ZOOM || event.button !== 0) {
      return;
    }

    isDragging = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragScrollLeft = stage.scrollLeft;
    dragScrollTop = stage.scrollTop;
    stage.classList.add("dragging");
    stage.setPointerCapture(event.pointerId);
  });

  stage.addEventListener("pointermove", (event) => {
    if (!isDragging) {
      return;
    }

    stage.scrollLeft = dragScrollLeft - (event.clientX - dragStartX);
    stage.scrollTop = dragScrollTop - (event.clientY - dragStartY);
  });

  const stopDragging = () => {
    isDragging = false;
    stage.classList.remove("dragging");
  };

  stage.addEventListener("pointerup", stopDragging);
  stage.addEventListener("pointercancel", stopDragging);
  stage.addEventListener("pointerleave", stopDragging);

  window.addEventListener("resize", () => {
    if (lightbox.classList.contains("open")) {
      recalculateFit();
    }
  });

  shots.forEach((img) => {
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", `Open larger view: ${img.alt || "project screenshot"}`);
    img.addEventListener("click", () => openLightbox(img));
    img.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLightbox(img);
      }
    });
  });

  closeButton.addEventListener("click", closeLightbox);

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!lightbox.classList.contains("open")) {
      return;
    }

    if (event.key === "Escape") {
      closeLightbox();
      return;
    }

    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      setZoom(zoomLevel + ZOOM_STEP);
      return;
    }

    if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      setZoom(zoomLevel - ZOOM_STEP);
      return;
    }

    if (event.key === "0") {
      event.preventDefault();
      setZoom(MIN_ZOOM);
    }
  });
}
