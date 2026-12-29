const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const $ = (selector, from = document) => from.querySelector(selector);


// Colour columns

const CHOSEN = ["encre", "minuit", "brume", "brun", "or", "rouge", "feuillage", "phare"];
const columns = $(".columns");

function column(id) {
  const { name, photo, box, raw, ramp } = PALETTE.find(swatch => swatch.id === id);
  const [left, top, right, bottom] = box.map(n => n * 100);
  const chips = (list, kind) => `<div class="chips">${list.map(hex => `<button style="background:${hex}" data-hex="${hex}" aria-label="Copy ${kind} ${hex}"></button>`).join("")}</div>`;
  const el = document.createElement("div");
  el.className = "column";
  el.style.setProperty("--stops", ramp.join(","));
  el.innerHTML = `
    <button aria-expanded="false"><h3>${name}</h3><span>${ramp[2]}</span></button>
    <div class="source">
      <figure><img src="img/small/${photo}.avif" alt="The photograph ${name} was sampled from." loading="lazy"><i style="left:${left}%;top:${top}%;width:${right - left}%;height:${bottom - top}%"></i></figure>
      <p>From the photo</p>${chips(raw, "sampled colour")}
      <p>Refined</p>${chips(ramp, "refined colour")}
    </div>`;
  return el;
}

function open(el) {
  for (const other of columns.children) {
    const on = other === el && !other.classList.contains("open");
    other.classList.toggle("open", on);
    $("button", other).setAttribute("aria-expanded", on);
  }
}

columns.append(...CHOSEN.map(column));
columns.addEventListener("click", async event => {
  const chip = event.target.closest("[data-hex]");
  if (!chip) return event.target.closest(".column > button") && open(event.target.closest(".column"));
  const label = chip.parentElement.previousElementSibling;
  const text = label.dataset.text ??= label.textContent;
  const copied = await navigator.clipboard.writeText(chip.dataset.hex).then(() => " copied", () => "");
  label.textContent = chip.dataset.hex + copied;
  clearTimeout(label.timer);
  label.timer = setTimeout(() => label.textContent = text, 2500);
});


// Sounds

const player = new Audio();
let playing;
for (const button of document.querySelectorAll("[data-sound]")) {
  button.addEventListener("click", () => {
    playing?.style.setProperty("--played", "0%");
    if (playing === button && !player.ended) { player.pause(); playing = null; return; }
    playing = button;
    player.src = `snd/${button.dataset.sound}.m4a`;
    player.play();
    requestAnimationFrame(progress);
  });
}
function progress() {
  const done = player.ended || !playing;
  playing?.style.setProperty("--played", done ? "0%" : `${player.currentTime / (player.duration || 1) * 100}%`);
  if (!done) requestAnimationFrame(progress);
}


// Eclipse: light streams out of the letters, then the .negative layer inverts the page and the light turns dark

const canvas = $(".cover canvas");
const gl = canvas.getContext("webgl2");
const uniforms = {};

const FRAGMENT = `
precision highp float;
uniform sampler2D logo;
uniform vec2 size, centre;
uniform vec3 page, beam, rim;
uniform float time, disc;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 away = (uv - centre) * vec2(size.x / size.y, 1.);
  float r = length(away);
  vec2 ray = away / max(r, .0001);

  // Walk from this pixel toward the centre and add up the letters on the way.
  float light = 0., weight = 1.;
  // Sampling a blurred copy of the letters keeps the beams smooth between steps.
  vec2 stride = (uv - centre) / 120. * .92;
  vec2 at = uv;
  for (int i = 0; i < 120; i++) {
    light += texture2D(logo, at, 3.6).a * weight;
    at -= stride;
    weight *= .982;
  }
  light /= 32.;

  float flicker = .55 + .9 * noise(ray * 7. + time * .05) * noise(ray * 23. - time * .03);
  light *= flicker;

  // The corona around the hidden disc.
  float streak = noise(ray * 3. + time * .04) * .6 + noise(ray * 11. - time * .02) * .4;
  float outside = max(r - disc, 0.);
  float corona = exp(-outside * (4.5 + 7. * streak)) * smoothstep(disc - .004, disc + .004, r) * .62;

  float total = clamp(light * .75 + corona, 0., 1.);
  vec3 colour = mix(page, rim, smoothstep(0., .55, total));
  colour = mix(colour, beam, smoothstep(.4, 1., total));
  gl_FragColor = vec4(colour + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

function shader(type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
  return s;
}

if (gl) {
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0, 1); }"));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const [key, value] of [["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"], ["MIN_FILTER", "LINEAR_MIPMAP_LINEAR"], ["MAG_FILTER", "LINEAR"]])
    gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${key}`], gl[value]);
  for (const name of ["size", "centre", "page", "beam", "rim", "time", "disc"]) uniforms[name] = gl.getUniformLocation(program, name);
}

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

// Copies the live logo, letter for letter, into the texture the beams come from.
function traceLogo() {
  const frame = canvas.getBoundingClientRect();
  const scale = Math.min(devicePixelRatio, 2880 / frame.width);
  canvas.width = frame.width * scale;
  canvas.height = frame.height * scale;
  const copy = Object.assign(document.createElement("canvas"), { width: canvas.width, height: canvas.height });
  const pen = copy.getContext("2d");
  pen.scale(scale, scale);
  let left = Infinity, right = 0;
  for (const word of document.querySelectorAll(".logo > span")) {
    const style = getComputedStyle(word);
    const foot = document.createElement("i");
    foot.style.cssText = "display:inline-block;width:0;height:0";
    word.append(foot);
    const baseline = foot.getBoundingClientRect().bottom - frame.top;
    foot.remove();
    const box = word.getBoundingClientRect();
    pen.letterSpacing = style.letterSpacing;
    pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    pen.fillText(word.textContent, box.left - frame.left, baseline);
    left = Math.min(left, box.left); right = Math.max(right, box.right);
  }
  const eiffel = $(".eiffel").getBoundingClientRect();
  const middle = eiffel.top - frame.top + eiffel.height * .52;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform2f(uniforms.size, canvas.width, canvas.height);
  gl.uniform2f(uniforms.centre, (left + right) / 2 / frame.width, 1 - middle / frame.height);
  gl.uniform1f(uniforms.disc, Math.min((right - left) / 2 / frame.height * 1.06, .47 * Math.max(1, frame.width / frame.height)));
  gl.uniform3fv(uniforms.page, rgb("#090905"));
  gl.uniform3fv(uniforms.rim, rgb("#946b3d"));
  gl.uniform3fv(uniforms.beam, rgb("#fff3d8"));
}

// The beams drift slowly, so 24 frames a second are enough at full resolution.
let visible = true, frame = 0, last = 0;
function draw(now) {
  frame = 0;
  if (!gl || root.dataset.mode === "night") return;
  if (now - last > 40 || now < last) {
    last = now;
    gl.uniform1f(uniforms.time, now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  if (visible && !still.matches) frame = requestAnimationFrame(draw);
}
function refresh() {
  if (!gl) return;
  traceLogo();
  cancelAnimationFrame(frame);
  last = 0;
  draw(performance.now());
}
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !frame) draw(performance.now()); }).observe(canvas);
addEventListener("resize", refresh);

// The masthead steps aside for the eclipse, and returns once the cover has scrolled past it.
new IntersectionObserver(([entry]) => root.classList.toggle("on-cover", entry.isIntersecting), { rootMargin: "0px 0px -92% 0px" }).observe($(".cover"));


// Day and night of the page

function setMode(mode) {
  const change = () => { root.dataset.mode = mode; refresh(); };
  $(".eclipse").setAttribute("aria-pressed", mode === "eclipse");
  document.dispatchEvent(new CustomEvent("mode", { detail: mode }));
  if (!document.startViewTransition || still.matches) return change();
  const reach = Math.hypot(innerWidth, innerHeight) / 2;
  document.startViewTransition(change).ready.then(() => root.animate(
    { clipPath: ["circle(0 at 50% 50%)", `circle(${reach}px at 50% 50%)`] },
    { duration: 1100, easing: "cubic-bezier(.6, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" }
  )).catch(() => {});
}

$(".eclipse").addEventListener("click", () => setMode(root.dataset.mode === "eclipse" ? "night" : "eclipse"));
document.fonts.ready.then(refresh);
