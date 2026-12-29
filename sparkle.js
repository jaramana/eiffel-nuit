/*
  Eiffel Nuit sparkle. White lights that flash at random, like the tower on the hour.

    sparkle(element)                          on the letters of an element
    sparkle(element, { image: "photo.jpg" })  on the bright parts of a picture that covers the element
    sparkle(element, { points: [[.5, .1]] })  on points you choose, as fractions of the element

  Options are count, seconds and size. It returns a function that stops the lights.
  The element needs a CSS position other than static.
*/

const sparkle = (() => {
  const BLEED = 12, FLASH = 170;
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // One light, drawn once and stamped many times.
  const bulb = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
  {
    const pen = bulb.getContext("2d");
    const glow = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, "#fff");
    glow.addColorStop(.14, "#fff");
    glow.addColorStop(.24, "#cfe0ff88");
    glow.addColorStop(.5, "#a6bdf022");
    glow.addColorStop(1, "#a6bdf000");
    pen.fillStyle = glow;
    pen.fillRect(0, 0, 64, 64);
  }

  const sketch = (width, height) => Object.assign(document.createElement("canvas"), { width, height }).getContext("2d", { willReadFrequently: true });

  // Picks random pixels, and prefers those with a high score.
  function pick(pen, count, score) {
    const { width, height } = pen.canvas;
    const { data } = pen.getImageData(0, 0, width, height);
    const found = [];
    for (let tries = 0; found.length < count && tries < count * 400; tries++) {
      const x = Math.random() * width | 0, y = Math.random() * height | 0, i = (y * width + x) * 4;
      if (Math.random() < score(data[i], data[i + 1], data[i + 2], data[i + 3])) found.push([(x + .5) / width, (y + .5) / height]);
    }
    return found;
  }

  function fromLetters(element, count) {
    const frame = element.getBoundingClientRect();
    const pen = sketch(Math.ceil(frame.width), Math.ceil(frame.height));
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node; node = walker.nextNode();) {
      const style = getComputedStyle(node.parentElement);
      pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      if ("letterSpacing" in pen) pen.letterSpacing = style.letterSpacing;
      for (const word of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const box = range.getBoundingClientRect();
        pen.fillText(word[0], box.left - frame.left, box.top - frame.top + pen.measureText(word[0]).fontBoundingBoxAscent);
      }
    }

    // The edges of the letters, so the lights show on pale type too.
    return pick(pen, count, (r, g, b, a) => a * (255 - a) / 16256);
  }

  async function fromImage(element, src, count) {
    const image = new Image();
    image.src = src;
    await image.decode();
    const width = 240, height = Math.max(1, Math.round(width * element.clientHeight / element.clientWidth));
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const pen = sketch(width, height);
    pen.drawImage(image, (width - image.naturalWidth * scale) / 2, (height - image.naturalHeight * scale) / 2, image.naturalWidth * scale, image.naturalHeight * scale);
    return pick(pen, count, (r, g) => (Math.max(0, r + g - 230) / 280) ** 2);
  }

  return (element, { count = 60, seconds = 0, size = 14, image, points } = {}) => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = `position:absolute;left:${-BLEED}px;top:${-BLEED}px;width:calc(100% + ${2 * BLEED}px);height:calc(100% + ${2 * BLEED}px);max-width:none;pointer-events:none`;
    const pen = canvas.getContext("2d");
    let lights = [], visible = false, frame = 0, ended = false, width = 0, height = 0;

    const fit = new ResizeObserver(() => {
      const scale = Math.min(devicePixelRatio, 2);
      width = canvas.offsetWidth; height = canvas.offsetHeight;
      canvas.width = width * scale; canvas.height = height * scale;
      pen.scale(scale, scale);
      wake();
    });
    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); });

    function draw(now) {
      frame = 0;
      if (ended) return;
      pen.clearRect(0, 0, width, height);
      for (const light of lights) {
        let age = now - light.at;
        if (age > FLASH) { light.at = now + 200 + Math.random() * 1900; continue; }
        if (still.matches) age = FLASH * .4;
        if (age < 0) continue;
        const reach = light.size * (1 - age / FLASH * .6);
        pen.globalAlpha = 1 - (age / FLASH) ** 2;
        pen.drawImage(bulb, BLEED + light.x * (width - 2 * BLEED) - reach / 2, BLEED + light.y * (height - 2 * BLEED) - reach / 2, reach, reach);
      }
      if (visible && !still.matches) frame = requestAnimationFrame(draw);
    }
    function wake() { if (visible && lights.length && !frame) frame = requestAnimationFrame(draw); }
    function stop() {
      ended = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      fit.disconnect();
      canvas.remove();
    }

    document.fonts.ready
      .then(() => points ?? (image ? fromImage(element, image, count) : fromLetters(element, count)))
      .then(list => {
        if (ended) return;
        element.append(canvas);
        const now = performance.now();
        lights = list.map(([x, y]) => ({ x, y, size: size * (.5 + Math.random() ** 2), at: now + Math.random() * 1800 }));
        watch.observe(canvas);
        fit.observe(canvas);
        if (seconds) setTimeout(stop, seconds * 1000);
      })
      .catch(error => console.warn("Sparkle:", error.message));
    return stop;
  };
})();
