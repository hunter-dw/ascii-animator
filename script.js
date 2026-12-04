/* -------------------------------------------------------------
   ASCII‑аниматор с покадровой синхронизацией видео
   ------------------------------------------------------------- */

const CHARS = '@%#*+=-:. ';
const fileInput  = document.getElementById('fileInput');
const playBtn    = document.getElementById('playBtn');
const asciiOut   = document.getElementById('output');
const colsInput  = document.getElementById('cols');
const colorMode  = document.getElementById('colorMode');

let canvas  = document.createElement('canvas');
let ctx     = canvas.getContext('2d');
let videoObj = null;
let isPlaying = false;

function luminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function pixelToChar(lum) {
  const idx = Math.floor(lum / 255 * (CHARS.length - 1));
  return CHARS[idx];
}

function processFrame(source, cols) {
  const naturalW = source.naturalWidth || source.videoWidth;
  const naturalH = source.naturalHeight || source.videoHeight;
  if (!naturalW || !naturalH) return;

  const ratio = naturalH / naturalW;
  const rows = Math.round(cols * ratio * 0.55);

  canvas.width = cols;
  canvas.height = rows;
  ctx.drawImage(source, 0, 0, cols, rows);

  const imgData = ctx.getImageData(0, 0, cols, rows).data;
  const isColor = colorMode.value === 'color';

  if (!isColor) {
    let ascii = '';
    for (let i = 0; i < imgData.length; i += 4) {
      const lum = luminance(imgData[i], imgData[i+1], imgData[i+2]);
      ascii += pixelToChar(lum);
      if ((i / 4 + 1) % cols === 0) ascii += '\n';
    }
    asciiOut.textContent = ascii;
    return;
  }

  // Оптимизированный рендер цветных строк через innerHTML (без накопления истории)
  let html = '';
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const r = imgData[i];
      const g = imgData[i+1];
      const b = imgData[i+2];
      const lum = luminance(r, g, b);
      const char = pixelToChar(lum);

      // Используем кодирование пробела для корректного отображения в HTML
      const displayChar = char === ' ' ? '&nbsp;' : char;
      line += `<span style="color:rgb(${r},${g},${b})">${displayChar}</span>`;
    }
    html += line + '\n';
  }
  asciiOut.innerHTML = html;
}

function clearAnimation() {
  isPlaying = false;
  if (videoObj) {
    videoObj.pause();
    videoObj.currentTime = 0;
    videoObj = null;
  }
  asciiOut.innerHTML = '';
}

function start() {
  clearAnimation();
  const file = fileInput.files[0];
  if (!file) return;

  const url = URL.createObjectURL(file);
  const cols = parseInt(colsInput.value, 10);

  if (file.type.startsWith('image/')) {
    const img = new Image();
    img.onload = () => {
      processFrame(img, cols);
    };
    img.src = url;
  } else if (file.type.startsWith('video/')) {
    videoObj = document.createElement('video');
    videoObj.src = url;
    videoObj.muted = true;
    videoObj.playsInline = true;
    videoObj.loop = true;

    videoObj.addEventListener('loadeddata', () => {
      videoObj.play();
      isPlaying = true;
      requestAnimationFrame(renderVideoLoop);
    });
  }
}

// Покадровый рендеринг видео как в Python (замена содержимого без истории)
function renderVideoLoop() {
  if (!isPlaying || !videoObj || videoObj.paused || videoObj.ended) return;

  processFrame(videoObj, parseInt(colsInput.value, 10));

  // Синхронизация по кадрам видео (аналог time.sleep / fps в python)
  requestAnimationFrame(renderVideoLoop);
}

fileInput.addEventListener('change', () => {
  playBtn.disabled = !fileInput.files.length;
});

playBtn.addEventListener('click', start);
