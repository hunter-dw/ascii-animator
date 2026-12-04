 /* -------------------------------------------------------------
     ASCII‑аниматор
     -------------------------------------------------------------
     1. Считываем файл (изображение / видео) при помощи ифника
     2. Для изображения – один ракурс, для видео – пока читаем кадры
     3. Переводим каждый кадр в строку ASCII при помощи маппинга
     4. Выводим в <pre> и обновляем с помощью requestAnimationFrame
     ------------------------------------------------------------- */

  const CHARS = ' .:-=+*#%@';                 // 10 уровней яркости
  const fileInput  = document.getElementById('fileInput');
  const playBtn    = document.getElementById('playBtn');
  const asciiOut   = document.getElementById('output');
  const colsInput  = document.getElementById('cols');

  let canvas  = document.createElement('canvas');
  let ctx     = canvas.getContext('2d');
  let animationRequest = null;
  let videoObj = null;

  // ----------- utils --------------------------------------------
  function luminance(r,g,b){ return 0.2126*r + 0.7152*g + 0.0722*b; }

  function pixelToChar(lum){
    const idx = Math.floor(lum/255 * (CHARS.length-1));
    return CHARS[idx];
  }

  function imgToAscii(img, cols){
    const naturalW = img.naturalWidth;
    const naturalH = img.naturalHeight;
    const ratio = naturalH/naturalW;
    const rows  = Math.round(cols * ratio * 0.5);   // 0.5 ~ height/width ratio для монопринт‑шрифта

    canvas.width = cols;
    canvas.height = rows;
    ctx.drawImage(img,0,0,cols,rows);

    const imgData = ctx.getImageData(0,0,cols,rows).data;
    let ascii = '';
    for(let i=0;i<imgData.length;i+=4){
      const lum = luminance(imgData[i],imgData[i+1],imgData[i+2]);
      ascii += pixelToChar(lum);
      if((i/4+1)%cols===0) ascii += '\n';
    }
    return ascii;
  }

  function frameToAscii(frame){
    // frame – DOMImage or CanvasImageSource
    return imgToAscii(frame, parseInt(colsInput.value,10));
  }

  function clear(){
    if(animationRequest) cancelAnimationFrame(animationRequest);
    asciiOut.textContent = '';
    if(videoObj) videoObj.pause();
    videoObj = null;
  }

  function start(){
    clear();
    const file = fileInput.files[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    if (file.type.startsWith('image/')){
      const img = new Image();
      img.onload = () => {
        asciiOut.textContent = frameToAscii(img);
      };
      img.src = url;
    } else if (file.type.startsWith('video/')){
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

  function animateVideo(){
    if (videoObj.paused || videoObj.ended) return;

    asciiOut.textContent = frameToAscii(videoObj);
    animationRequest = requestAnimationFrame(animateVideo);
  }

  // ----------------------------------------------------------------

  fileInput.addEventListener('change', () => {
    playBtn.disabled = !fileInput.files.length;
  });

  playBtn.addEventListener('click', start);