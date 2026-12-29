{
  // The tower seen straight on. Heights are in metres, and the feet stand 125 m apart.

  const TOP = 276, TIP = 330, FLOORS = [57.6, 115.7], JOIN = 195;
  const mix = (a, b, t) => a + (b - a) * t;
  const half = metres => 62.5 * Math.exp(-.0103 * metres);
  // The inner side of a leg. The legs meet at 195 m.
  const inner = metres => half(metres) * (metres < FLOORS[0] ? mix(.6, .56, metres / FLOORS[0]) : metres < FLOORS[1] ? mix(.56, .42, (metres - FLOORS[0]) / (FLOORS[1] - FLOORS[0])) : Math.max(0, mix(.42, 0, (metres - FLOORS[1]) / (JOIN - FLOORS[1]))));

  // Returns the outlines and a few braces, as line segments in shares of a 125 by 330 m box.
  function steel() {
    const edge = [], lace = [];
    const at = ([x, metres], side) => [.5 + x * side / 125, 1 - metres / TIP];
    const pair = (list, ...points) => { for (const side of [-1, 1]) for (let i = 1; i < points.length; i++) list.push([...at(points[i - 1], side), ...at(points[i], side)]); };
    const across = (list, x, metres) => list.push([...at([x, metres], -1), ...at([x, metres], 1)]);
    const curve = (shape, low, high, count = 24) => Array.from({ length: count + 1 }, (_, i) => mix(low, high, i / count)).map(metres => [shape(metres), metres]);

    // The four edges of the legs, from the ground to where they meet, then one column
    pair(edge, ...curve(half, 0, 270, 60));
    pair(edge, ...curve(inner, 0, JOIN, 48));

    // The arch, down to where it touches the legs
    const arch = [];
    for (let turn = 0; turn < 1.2; turn += .04) { const [x, metres] = [39 * Math.sin(turn), 2 + 39 * Math.cos(turn)]; if (x < inner(metres)) arch.push([x, metres]); }
    pair(edge, ...arch);

    // Two platforms and the top
    for (const [metres, deep, reach] of [[FLOORS[0], 6, 36.5], [FLOORS[1], 5, 20.5]]) { across(edge, half(metres - deep), metres - deep); across(edge, reach, metres); }
    pair(edge, [half(270), 270], [7, 275], [7, 283], [3, 291], [1, 299], [0, 303], [0, TIP]);
    across(edge, 7, 275);
    across(edge, 7, 283);

    // One brace in each stretch of leg, and longer ones up the column
    for (const [low, high] of [[0, 27], [27, 51.6], [57.6, 85], [85, 110.7], [115.7, 146], [146, 172]]) { pair(lace, [half(low), low], [inner(high), high]); pair(lace, [inner(low), low], [half(high), high]); }
    for (const [low, high] of [[JOIN, 216], [216, 235], [235, 253], [253, 270]]) pair(lace, [half(low), low], [-half(high), high]);
    for (const metres of [27, 85]) pair(lace, [inner(metres), metres], [half(metres), metres]);
    for (const metres of [146, 172, JOIN, 235]) across(lace, half(metres), metres);
    return { edge, lace };
  }

  // Lights sit at random along the steel.
  function bulbs(lines, count, width, height) {
    const lengths = lines.map(([a, b, c, d]) => Math.hypot((c - a) * width, (d - b) * height));
    const total = lengths.reduce((sum, n) => sum + n);
    return Array.from({ length: count }, () => {
      let at = Math.random() * total, i = 0;
      while (at > lengths[i] && i < lines.length - 1) at -= lengths[i++];
      const [a, b, c, d] = lines[i], t = Math.random();
      return [a + (c - a) * t, b + (d - b) * t];
    });
  }

  const { edge, lace } = steel();
  const path = lines => lines.map(([a, b, c, d]) => `M${a.toFixed(4)} ${b.toFixed(4)}L${c.toFixed(4)} ${d.toFixed(4)}`).join("");
  const towers = [...document.querySelectorAll(".tower")].map(box => {
    box.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 1 1" preserveAspectRatio="none"><path class="lace" d="${path(lace)}"/><path d="${path(edge)}"/></svg>`);
    return { box, points: bulbs([...edge, ...lace], 180, 380, 1000) };
  });
  const minutes = text => text.split(":").reduce((h, m) => h * 60 + +m);

  let stops = [];
  const within = element => { let y = 0; for (let e = element; e; e = e.offsetParent) y += e.offsetTop; return y; };
  function measure() {
    stops = [...document.querySelectorAll("[data-air]")].map(element => {
      const middle = element.offsetHeight / 2;
      const [loop, volume] = element.dataset.air.split(" ");
      const y = within(element) + (element.matches(".scene") ? 0 : middle - innerHeight / 2);
      return { y, loop, volume: +volume, at: element.dataset.time, time: element.dataset.time && minutes(element.dataset.time) };
    });
    levels = stops.filter(stop => stop.time && HEIGHTS[stop.at] !== undefined).map(stop => ({ y: stop.y, level: HEIGHTS[stop.at] }));
    travel();
  }

  const between = (list, y) => {
    const i = Math.max(0, list.findLastIndex(stop => stop.y <= y)), a = list[i], b = list[i + 1] ?? a;
    return [a, b, a === b ? 0 : Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y)))];
  };

  // Heights of the lift at each time, as shares of the tower. The stairs start on the second floor.
  const HEIGHTS = { "19:27": 0, "19:54": .17, "19:55": .45, "19:58": TOP / TIP, "20:00": TOP / TIP, "20:14": TOP / TIP, "20:25": 116 / TIP, "20:34": 0 };
  let levels = [];
  const rise = y => { const [a, b, p] = between(levels, y); return a.level + (b.level - a.level) * p; };

  // The lift climbs inside a leg to the second floor, then up the middle.
  function lift(box, level) {
    const metres = level * TIP, leg = (half(metres) + inner(metres)) / 2;
    box.style.setProperty("--rise", level);
    box.style.setProperty("--aside", -leg / 125 * (1 - ease((metres - 116) / 12)));
  }
  const ease = n => { n = Math.max(0, Math.min(1, n)); return n * n * (3 - 2 * n); };
  const seen = time => stops.find(stop => stop.at === time).y;

  // The beacon. Two opposite beams turn once in sixteen seconds, and the lamp glows when one points at you.

  const lamp = $(".beacon"), still = matchMedia("(prefers-reduced-motion: reduce)");
  let beam = 0, near = false, turning = 0;

  // One beam, drawn once. It widens and fades from left to right, and a little noise keeps the fade smooth.
  const ray = Object.assign(document.createElement("canvas"), { width: 900, height: 240 });
  {
    const pen = ray.getContext("2d"), image = pen.createImageData(ray.width, ray.height);
    for (let i = 0; i < image.data.length; i += 4) {
      const along = (i / 4 % ray.width + .5) / ray.width, off = ((i / 4 / ray.width | 0) + .5) / ray.height * 2 - 1;
      const light = Math.exp(-((off / (along * .42 + .006)) ** 2)) * (1 - along) ** 1.3 / (1 + along * 1.6);
      image.data.set([190, 208, 255, light * 245 + Math.random() - .5], i);
    }
    pen.putImageData(image, 0, 0);
  }
  function shine(level) {
    beam = level;
    lamp.style.setProperty("--beam", level);
    if (beam && near && !turning) turning = requestAnimationFrame(turn);
  }
  new IntersectionObserver(([entry]) => { near = entry.isIntersecting; shine(beam); }).observe(lamp);
  function turn(now) {
    turning = 0;
    const width = lamp.offsetWidth, height = lamp.offsetHeight, pen = lamp.getContext("2d");
    if (lamp.width !== width || lamp.height !== height) Object.assign(lamp, { width, height });
    const x = width / 2, y = lamp.parentElement.offsetHeight * (1 - 299 / TIP) - lamp.offsetTop, reach = Math.max(420, width * .52), eye = reach * 2.1;
    const angle = still.matches ? .5 : now / 16000 * 2 * Math.PI;
    pen.clearRect(0, 0, width, height);
    pen.globalCompositeOperation = "lighter";
    for (const side of [0, Math.PI]) {
      // The far end of the beam, seen from below. Depth is positive toward you.
      const depth = Math.sin(angle + side), zoom = eye / (eye - reach * depth);
      const endX = Math.cos(angle + side) * reach * zoom, endY = -reach * .16 * (zoom - 1);
      // The ray is stretched along the beam and across it.
      const length = Math.hypot(endX, endY) || 1, spread = reach * .075 * zoom / length;
      pen.setTransform(endX / ray.width, endY / ray.width, -endY * spread / ray.height * 2, endX * spread / ray.height * 2, x, y);
      pen.globalAlpha = .75 + .25 * depth;
      pen.drawImage(ray, 0, -ray.height / 2);
    }
    pen.resetTransform();
    pen.globalAlpha = 1;
    const flare = Math.abs(Math.sin(angle)) ** 40, size = 22 + 80 * flare;
    const halo = pen.createRadialGradient(x, y, 0, x, y, size);
    for (const [at, share] of [[0, .9], [.05, .48], [.14, .2], [.32, .075], [.6, .02], [1, 0]]) halo.addColorStop(at, `rgb(214 226 255 / ${share * (.4 + .3 * flare)})`);
    pen.fillStyle = halo;
    pen.fillRect(x - size, y - size, size * 2, size * 2);
    if (beam && near && !still.matches) turning = requestAnimationFrame(turn);
  }

  const clock = $(".clock span"), arrow = $(".clock i"), mark = $(".mark");
  let glitter, opening;
  function travel() {
    if (!stops.length) return;
    const y = scrollY;
    const [a, b, p] = between(stops.filter(stop => stop.time), y);
    const now = Math.floor(a.time + (b.time - a.time) * p);
    clock.textContent = `${now / 60 | 0}:${String(now % 60).padStart(2, 0)}`;
    arrow.textContent = now >= 1167 && now < 1200 ? "↑" : now >= 1225 && now < 1240 ? "↓" : "";

    // The tower glitters for five minutes on the hour, and the masthead does too.
    const hour = now % 60 < 5;
    if (hour && !glitter) glitter = sparkle(mark, { count: 40, size: 16 });
    if (!hour && glitter) glitter = glitter();

    // The wire tower glitters from the start. Scrolling fades the lights out by 19:27 and back in for 20:00.
    const [going, coming] = towers, share = (from, to) => ease((y - seen(from)) / (seen(to) - seen(from)));
    const fade = 1 - share("19:02", "19:27"), glow = Math.max(fade, share("19:58", "20:00"));
    going.box.style.setProperty("--glow", glow);
    if (glow && !going.stop) going.stop = sparkle(going.box, { points: going.points, size: 10 });
    if (!glow && going.stop) going.stop = going.stop();
    $(".lift", going.box).style.opacity = 1 - fade;
    shine(ease(share("19:55", "19:58") * 2 - 1));
    for (const { box } of towers) lift(box, rise(y));

    // The first scroll switches on the lights of the logo.
    const lit = y > 4 && y < innerHeight * 1.5;
    if (lit && !opening) opening = sparkle($(".logo"), { count: 110, size: 26 });
    if (!lit && opening) opening = opening();
    listen(y);
  }


  // Sound of the tower. Each stop names a loop, and travelling mixes them.

  const LOOPS = { far: 8.7, cables: 23.5, tower: 24.5, summit: 14.5671 };
  const rivet = $(".rivet"), gains = {};
  let audio, master, on = false;

  async function load(name) {
    const file = await fetch(`snd/air/${name}.m4a`), source = audio.createBufferSource();
    source.buffer = await audio.decodeAudioData(await file.arrayBuffer());
    Object.assign(source, { loop: true, loopStart: .15, loopEnd: .15 + LOOPS[name] });
    gains[name] = audio.createGain();
    gains[name].gain.value = 0;
    source.connect(gains[name]).connect(master);
    source.start(0, .15);
    listen(scrollY);
  }
  function listen(y) {
    if (!on) return;
    const [a, b, p] = between(stops, y), over = root.classList.contains("arrived");
    for (const name in gains) {
      const level = over ? 0 : (a.loop === name) * a.volume * (1 - p) + (b.loop === name) * b.volume * p;
      gains[name].gain.setTargetAtTime(level, audio.currentTime, .15);
    }
  }
  rivet.addEventListener("click", () => {
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.gain.value = 0;
      master.connect(audio.destination);
      for (const name in LOOPS) load(name).catch(error => console.error("Sound did not load:", name, error));
    }
    on = !on;
    audio.resume();
    master.gain.setTargetAtTime(on ? 1 : 0, audio.currentTime, on ? .8 : .15);
    rivet.setAttribute("aria-pressed", on);
    listen(scrollY);
  });
  document.addEventListener("visibilitychange", () => { if (audio) document.hidden ? audio.suspend() : on && audio.resume(); });


  // Pictures

  for (const figure of document.querySelectorAll("[data-tint]")) {
    const { name, ramp } = PALETTE.find(({ id }) => id === figure.dataset.tint);
    figure.insertAdjacentHTML("beforeend", `<a class="tint" href="#colour-title" style="--stops:${ramp}"><i></i>${name}</a>`);
  }
  const films = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) isIntersecting && !still.matches ? target.play().catch(() => {}) : target.pause();
  }, { rootMargin: "20% 0px" });
  // A clip starts to load one and a half screens before it appears, with its first frame in place.
  const soon = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) if (isIntersecting) {
      target.poster = target.dataset.poster;
      target.preload = "auto";
      soon.unobserve(target);
    }
  }, { rootMargin: "150% 0px" });
  for (const film of document.querySelectorAll(".stop video")) {
    soon.observe(film);
    films.observe(film);
  }


  addEventListener("scroll", travel, { passive: true });
  new ResizeObserver(() => requestAnimationFrame(measure)).observe(document.body);
  addEventListener("resize", measure);
  document.fonts.ready.then(measure);
}
