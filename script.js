/* -------------------------------------------------------------
   ASCII‑аниматор с поддержкой цвета
   ------------------------------------------------------------- */

const CHARS = ' .:-=+*#%@';
const fileInput  = document.getElementById('fileInput');
const playBtn    = document.getElementById('playBtn');
const asciiOut   = document.getElementById('output');
const colsInput  = document.getElementById('cols');
const colorMode  = document.getElementById('colorMode');

let canvas  = document.createElement('canvas');
let ctx     = canvas.getContext('2d');
let animationRequest = null;
let videoObj = null;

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
  const ratio = naturalH / naturalW;
  const rows = Math.round(cols * ratio * 0.5); // 0.5 для компенсации пропорций шрифта

  canvas.width = cols;
  canvas.height = rows;
  ctx.drawImage(source, 0, 0, cols, rows);

  const imgData = ctx.getImageData(0, 0, cols, rows).data;
  const isColor = colorMode.value === 'color';

  asciiOut.innerHTML = '';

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

  // Цветной режим через HTML структуру (спанчики с цветом для каждого пикселя)
  let fragment = document.createDocumentFragment();

  for (let y = 0; y < rows; y++) {
    let lineDiv = document.createElement('div');
    lineDiv.style.lineHeight = '6px';
    let lineText = '';

    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const r = imgData[i];
      const g = imgData[i+1];
      const b = imgData[i+2];
      const lum = luminance(r, g, b);
      const char = pixelToChar(lum);

      let span = document.createElement('span');
      span.style.color = `rgb(${r},${g},${b})`;
      span.textContent = char;
      lineDiv.appendChild(span);
    }
    fragment.appendChild(lineDiv);
  }
  asciiOut.appendChild(fragment);
}

function clear() {
  if (animationRequest) cancelAnimationFrame(animationRequest);
  asciiOut.innerHTML = '';
  if (videoObj) videoObj.pause();
  videoObj = null;
}

function start() {
  clear();
  const file = fileInput.files[0];
  if (!file) return;

  const url = URL.createObjectURL(file);
  if (file.type.startsWith('image/')) {
    const img = new Image();
    img.onload = () => {
      processFrame(img, parseInt(colsInput.value, 10));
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
      animateVideo();
    });
  }
}

function animateVideo() {
  if (videoObj.paused || videoObj.ended) return;
  processFrame(videoObj, parseInt(colsInput.value, 10));
  animationRequest = requestAnimationFrame(animateVideo);
}

fileInput.addEventListener('change', () => {
  playBtn.disabled = !fileInput.files.length;
});

playBtn.addEventListener('click', start);
