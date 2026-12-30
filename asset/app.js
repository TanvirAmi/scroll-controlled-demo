const FRAME_COUNT = 240;
const canvas = document.getElementById('scroll-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const loader = document.getElementById('loader');
const loadPercent = document.getElementById('load-percent');
const progressBar = document.getElementById('progress-bar');

const frames = new Array(FRAME_COUNT);
let loadedCount = 0;
let targetFrame = 0;
let currentFrame = 0;

// Format frame filename inside media directory (e.g. 1 -> "media/ezgif-frame-001.jpg")
function getFrameFilename(index) {
  const paddedIndex = String(index).padStart(3, '0');
  return `media/ezgif-frame-${paddedIndex}.jpg`;
}

// Preload all 240 frame images with real-time progress updates
function preloadFrames() {
  return new Promise((resolve) => {
    let resolved = false;

    function handleFrameLoad(imgIndex) {
      loadedCount++;
      const percent = Math.floor((loadedCount / FRAME_COUNT) * 100);

      if (loadPercent) loadPercent.textContent = `${percent}%`;
      if (progressBar) progressBar.style.width = `${percent}%`;

      // Render initial frame immediately as soon as frame 1 completes loading
      if (imgIndex === 1 || loadedCount === 1) {
        renderFrame(0);
      }

      if (loadedCount >= FRAME_COUNT && !resolved) {
        resolved = true;
        resolve();
      }
    }

    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new Image();

      // Attach handlers BEFORE setting src to handle cached images reliably
      img.onload = () => handleFrameLoad(i);
      img.onerror = () => {
        console.warn(`Frame ${i} failed to load, continuing.`);
        handleFrameLoad(i);
      };

      img.src = getFrameFilename(i);

      frames[i - 1] = img;
    }

    // Safety timeout in case network stalls
    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve();
      }
    }, 4000);
  });
}

// Set up high-DPI canvas dimensions
function resizeCanvas() {
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  renderFrame(Math.round(currentFrame));
}

// Draw frame centered on canvas maintaining cover aspect ratio
function renderFrame(index) {
  if (!canvas || !ctx) return;

  const frameIndex = Math.max(0, Math.min(FRAME_COUNT - 1, index));
  let img = frames[frameIndex];

  // Fallback to nearest loaded frame if target frame isn't ready yet
  if (!img || !img.complete || img.naturalWidth === 0) {
    let nearestImg = null;
    for (let offset = 1; offset < FRAME_COUNT; offset++) {
      const prev = frames[frameIndex - offset];
      const next = frames[frameIndex + offset];
      if (prev && prev.complete && prev.naturalWidth > 0) { nearestImg = prev; break; }
      if (next && next.complete && next.naturalWidth > 0) { nearestImg = next; break; }
    }
    if (nearestImg) {
      img = nearestImg;
    } else {
      return; // Wait for initial frame load
    }
  }

  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;

  if (canvasWidth === 0 || canvasHeight === 0) return;

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  const imgWidth = img.naturalWidth;
  const imgHeight = img.naturalHeight;
  const imgAspect = imgWidth / imgHeight;
  const canvasAspect = canvasWidth / canvasHeight;

  let drawW, drawH, drawX, drawY;

  // Cover mode calculation to fill screen
  if (canvasAspect > imgAspect) {
    drawW = canvasWidth;
    drawH = canvasWidth / imgAspect;
    drawX = 0;
    drawY = (canvasHeight - drawH) / 2;
  } else {
    drawH = canvasHeight;
    drawW = canvasHeight * imgAspect;
    drawX = (canvasWidth - drawW) / 2;
    drawY = 0;
  }

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

// Update target frame index based on window scroll progress
function updateScrollTarget() {
  const scrollTop = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  const scrollFraction = Math.max(0, Math.min(1, scrollTop / maxScroll));
  targetFrame = scrollFraction * (FRAME_COUNT - 1);
}

// Animation loop with Linear Interpolation (Lerp) for smooth motion
function animate() {
  const diff = targetFrame - currentFrame;
  currentFrame += diff * 0.12;

  if (Math.abs(diff) < 0.001) {
    currentFrame = targetFrame;
  }

  renderFrame(Math.round(currentFrame));
  requestAnimationFrame(animate);
}

// Initialize Application
async function init() {
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('scroll', updateScrollTarget, { passive: true });

  resizeCanvas();

  // Preload all frame images
  await preloadFrames();

  // Hide loader when done
  if (loader) {
    loader.classList.add('hidden');
  }

  updateScrollTarget();
  currentFrame = targetFrame;
  renderFrame(Math.round(currentFrame));

  // Start animation loop
  animate();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
