// Modul Cropper Gambar Manual untuk Admin Bandeng Presto H. Tatang
// Mendukung drag kotak crop, resize 4 sudut, zoom, putar 90 derajat, dan kompresi adaptif.

const MIN_CROP_SIZE = 44;

function exportCanvasToDataUrl(canvas, maxBytes = 280000) {
  let quality = 0.86;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);

  while (dataUrl.length * 0.75 > maxBytes && quality > 0.52) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }

  return {
    dataUrl,
    width: canvas.width,
    height: canvas.height,
    sizeKB: Math.round((dataUrl.length * 0.75) / 1024)
  };
}

function loadImageElement(source) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let objectUrl = null;

    if (source instanceof File || source instanceof Blob) {
      objectUrl = URL.createObjectURL(source);
      img.src = objectUrl;
    } else if (typeof source === "string") {
      if (/^https?:\/\//i.test(source) && !source.startsWith(window.location.origin)) {
        img.crossOrigin = "anonymous";
      }
      img.src = source;
    } else {
      reject(new Error("Sumber gambar tidak valid."));
      return;
    }

    img.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      reject(new Error("Gagal memuat gambar. Pastikan file berupa JPG, PNG, atau WebP."));
    };
  });
}

function createRotatedCanvas(img, rotationDeg) {
  const rad = ((rotationDeg % 360) * Math.PI) / 180;
  const swap = Math.abs(rotationDeg % 180) === 90;
  const w = swap ? img.naturalHeight : img.naturalWidth;
  const h = swap ? img.naturalWidth : img.naturalHeight;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.translate(w / 2, h / 2);
  ctx.rotate(rad);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  return canvas;
}

export async function openImageCropper(source, options = {}) {
  const {
    aspectRatio: initialRatio = 4 / 3,
    maxWidth = 960,
    maxHeight = 720,
    title = "Potong & Atur Foto"
  } = options;

  const modal = document.getElementById("cropper-modal");
  const titleEl = document.getElementById("cropper-title");
  const stageEl = document.getElementById("cropper-stage");
  const canvasEl = document.getElementById("cropper-canvas");
  const boxEl = document.getElementById("cropper-box");
  const zoomInput = document.getElementById("cropper-zoom");
  const zoomValueEl = document.getElementById("cropper-zoom-value");
  const rotateBtn = document.getElementById("cropper-rotate-btn");
  const resetBtn = document.getElementById("cropper-reset-btn");
  const cancelBtn = document.getElementById("cropper-cancel-btn");
  const closeBtn = document.getElementById("cropper-close-btn");
  const skipBtn = document.getElementById("cropper-skip-btn");
  const applyBtn = document.getElementById("cropper-apply-btn");
  const ratioButtons = Array.from(document.querySelectorAll("[data-crop-ratio]"));

  const img = await loadImageElement(source);

  return new Promise((resolve) => {
    let rotation = 0;
    let zoom = 1;
    let aspectRatio = initialRatio;
    let sourceCanvas = createRotatedCanvas(img, rotation);

    let stageW = 0;
    let stageH = 0;
    let imgRect = { x: 0, y: 0, w: 0, h: 0 };
    let crop = { x: 0, y: 0, w: 100, h: 75 };
    let dragState = null;

    titleEl.textContent = title;
    zoomInput.value = "100";
    zoomValueEl.textContent = "100%";

    function setActiveRatioButton(val) {
      ratioButtons.forEach((btn) => {
        const r = btn.getAttribute("data-crop-ratio");
        const isMatch =
          (val === null && r === "free") ||
          (val !== null && Math.abs(Number(r) - val) < 0.01);
        btn.classList.toggle("is-active", isMatch);
      });
    }

    function fitImageToStage() {
      const rect = stageEl.getBoundingClientRect();
      stageW = Math.max(260, Math.floor(rect.width));
      stageH = Math.max(220, Math.floor(rect.height));
      canvasEl.width = stageW;
      canvasEl.height = stageH;

      const baseScale = Math.min(stageW / sourceCanvas.width, stageH / sourceCanvas.height) * 0.92;
      const drawW = sourceCanvas.width * baseScale * zoom;
      const drawH = sourceCanvas.height * baseScale * zoom;

      imgRect = {
        x: (stageW - drawW) / 2,
        y: (stageH - drawH) / 2,
        w: drawW,
        h: drawH
      };
    }

    function resetCropBox() {
      const bound = getCropBounds();
      let w = bound.w * 0.82;
      let h = aspectRatio ? w / aspectRatio : bound.h * 0.82;

      if (h > bound.h * 0.86) {
        h = bound.h * 0.86;
        w = aspectRatio ? h * aspectRatio : w;
      }

      crop = {
        x: bound.x + (bound.w - w) / 2,
        y: bound.y + (bound.h - h) / 2,
        w,
        h
      };
    }

    function getCropBounds() {
      const x1 = Math.max(0, imgRect.x);
      const y1 = Math.max(0, imgRect.y);
      const x2 = Math.min(stageW, imgRect.x + imgRect.w);
      const y2 = Math.min(stageH, imgRect.y + imgRect.h);
      return {
        x: x1,
        y: y1,
        w: Math.max(MIN_CROP_SIZE, x2 - x1),
        h: Math.max(MIN_CROP_SIZE, y2 - y1)
      };
    }

    function clampCrop() {
      const b = getCropBounds();
      crop.w = Math.max(MIN_CROP_SIZE, Math.min(crop.w, b.w));
      crop.h = Math.max(MIN_CROP_SIZE, Math.min(crop.h, b.h));
      crop.x = Math.max(b.x, Math.min(crop.x, b.x + b.w - crop.w));
      crop.y = Math.max(b.y, Math.min(crop.y, b.y + b.h - crop.h));
    }

    function render() {
      const ctx = canvasEl.getContext("2d");
      ctx.clearRect(0, 0, stageW, stageH);
      ctx.drawImage(sourceCanvas, imgRect.x, imgRect.y, imgRect.w, imgRect.h);

      boxEl.style.left = `${crop.x}px`;
      boxEl.style.top = `${crop.y}px`;
      boxEl.style.width = `${crop.w}px`;
      boxEl.style.height = `${crop.h}px`;
    }

    function onPointerDown(e) {
      const handle = e.target.closest("[data-handle]");
      const mode = handle ? handle.getAttribute("data-handle") : "move";
      e.preventDefault();
      boxEl.setPointerCapture(e.pointerId);
      dragState = {
        pointerId: e.pointerId,
        mode,
        startX: e.clientX,
        startY: e.clientY,
        startCrop: { ...crop }
      };
    }

    function onPointerMove(e) {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const s = dragState.startCrop;
      const b = getCropBounds();

      if (dragState.mode === "move") {
        crop.x = Math.max(b.x, Math.min(s.x + dx, b.x + b.w - s.w));
        crop.y = Math.max(b.y, Math.min(s.y + dy, b.y + b.h - s.h));
        render();
        return;
      }

      let nx = s.x;
      let ny = s.y;
      let nw = s.w;
      let nh = s.h;

      if (dragState.mode.includes("e")) nw = s.w + dx;
      if (dragState.mode.includes("s")) nh = s.h + dy;
      if (dragState.mode.includes("w")) {
        nw = s.w - dx;
        nx = s.x + dx;
      }
      if (dragState.mode.includes("n")) {
        nh = s.h - dy;
        ny = s.y + dy;
      }

      if (nw < MIN_CROP_SIZE) {
        if (dragState.mode.includes("w")) nx -= MIN_CROP_SIZE - nw;
        nw = MIN_CROP_SIZE;
      }
      if (nh < MIN_CROP_SIZE) {
        if (dragState.mode.includes("n")) ny -= MIN_CROP_SIZE - nh;
        nh = MIN_CROP_SIZE;
      }

      if (aspectRatio) {
        if (Math.abs(dx) >= Math.abs(dy)) {
          const targetH = nw / aspectRatio;
          if (dragState.mode.includes("n")) ny += nh - targetH;
          nh = targetH;
        } else {
          const targetW = nh * aspectRatio;
          if (dragState.mode.includes("w")) nx += nw - targetW;
          nw = targetW;
        }
      }

      crop = { x: nx, y: ny, w: nw, h: nh };
      clampCrop();
      render();
    }

    function onPointerUp(e) {
      if (dragState && e.pointerId === dragState.pointerId) {
        dragState = null;
      }
    }

    function onZoomChange() {
      zoom = Number(zoomInput.value) / 100;
      zoomValueEl.textContent = `${zoomInput.value}%`;
      fitImageToStage();
      clampCrop();
      render();
    }

    function onRotate() {
      rotation = (rotation + 90) % 360;
      sourceCanvas = createRotatedCanvas(img, rotation);
      fitImageToStage();
      resetCropBox();
      render();
    }

    function onReset() {
      rotation = 0;
      zoom = 1;
      zoomInput.value = "100";
      zoomValueEl.textContent = "100%";
      sourceCanvas = createRotatedCanvas(img, rotation);
      fitImageToStage();
      resetCropBox();
      render();
    }

    function onRatioClick(e) {
      const val = e.currentTarget.getAttribute("data-crop-ratio");
      aspectRatio = val === "free" ? null : Number(val);
      setActiveRatioButton(aspectRatio);
      resetCropBox();
      render();
    }

    function cleanup() {
      modal.classList.add("hidden");
      boxEl.removeEventListener("pointerdown", onPointerDown);
      boxEl.removeEventListener("pointermove", onPointerMove);
      boxEl.removeEventListener("pointerup", onPointerUp);
      zoomInput.removeEventListener("input", onZoomChange);
      rotateBtn.removeEventListener("click", onRotate);
      resetBtn.removeEventListener("click", onReset);
      cancelBtn.removeEventListener("click", handleCancel);
      closeBtn.removeEventListener("click", handleCancel);
      skipBtn.removeEventListener("click", handleSkip);
      applyBtn.removeEventListener("click", handleApply);
      ratioButtons.forEach((b) => b.removeEventListener("click", onRatioClick));
    }

    function handleCancel() {
      cleanup();
      resolve(null);
    }

    function handleSkip() {
      try {
        const scale = Math.min(1, maxWidth / sourceCanvas.width, maxHeight / sourceCanvas.height);
        const outW = Math.max(1, Math.round(sourceCanvas.width * scale));
        const outH = Math.max(1, Math.round(sourceCanvas.height * scale));
        const out = document.createElement("canvas");
        out.width = outW;
        out.height = outH;
        out.getContext("2d").drawImage(sourceCanvas, 0, 0, outW, outH);
        const result = exportCanvasToDataUrl(out);
        cleanup();
        resolve(result);
      } catch (err) {
        cleanup();
        resolve(null);
      }
    }

    function handleApply() {
      try {
        const scaleX = sourceCanvas.width / imgRect.w;
        const scaleY = sourceCanvas.height / imgRect.h;

        const sx = Math.max(0, (crop.x - imgRect.x) * scaleX);
        const sy = Math.max(0, (crop.y - imgRect.y) * scaleY);
        const sw = Math.min(sourceCanvas.width - sx, crop.w * scaleX);
        const sh = Math.min(sourceCanvas.height - sy, crop.h * scaleY);

        const outScale = Math.min(1, maxWidth / sw, maxHeight / sh);
        const outW = Math.max(1, Math.round(sw * outScale));
        const outH = Math.max(1, Math.round(sh * outScale));

        const out = document.createElement("canvas");
        out.width = outW;
        out.height = outH;
        out.getContext("2d").drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, outW, outH);

        const result = exportCanvasToDataUrl(out);
        cleanup();
        resolve(result);
      } catch (err) {
        cleanup();
        resolve(null);
      }
    }

    modal.classList.remove("hidden");
    setActiveRatioButton(aspectRatio);
    requestAnimationFrame(() => {
      fitImageToStage();
      resetCropBox();
      render();
    });

    boxEl.addEventListener("pointerdown", onPointerDown);
    boxEl.addEventListener("pointermove", onPointerMove);
    boxEl.addEventListener("pointerup", onPointerUp);
    zoomInput.addEventListener("input", onZoomChange);
    rotateBtn.addEventListener("click", onRotate);
    resetBtn.addEventListener("click", onReset);
    cancelBtn.addEventListener("click", handleCancel);
    closeBtn.addEventListener("click", handleCancel);
    skipBtn.addEventListener("click", handleSkip);
    applyBtn.addEventListener("click", handleApply);
    ratioButtons.forEach((b) => b.addEventListener("click", onRatioClick));
  });
}
