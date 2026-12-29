{
  // Every lookup here starts inside the machine.
  const scene = document.querySelector(".scene");
  const $ = (selector, from = scene) => from.querySelector(selector);
  const screen = $(".screen"), os = $(".os"), windows = $(".windows"), tasks = $(".tasks"), menu = $(".menu"), balloon = $(".balloon"), start = $(".start");

  // The monitor never changes shape. A small window shrinks all of it, and below 380 pixels of glass the desktop uses its compact layout.

  let fit = 1, small = false;
  function size() {
    const scaled = glass => Math.min(1, (innerWidth - 24) / (glass * 1.285), (innerHeight - 32) / (glass * TALL));
    small = scaled(520) < 380 / 520;
    fit = scaled(small ? 380 : 520);
    scene.classList.toggle("small", small);
    scene.style.setProperty("--fit", fit);
  }
  const TALL = 1.36;

  // Drawings

  const svg = (box, body) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${body}</svg>`;
  const ICONS = {
    photos: svg(32, `<path fill="#bf8605" d="M2 6.500A1.500 1.500 0 0 1 3.500 5H12l3 3.500h13.500A1.500 1.500 0 0 1 30 10v4H2z"/><path fill="#fbc875" d="M2 12h28v14.500a1.500 1.500 0 0 1-1.500 1.500h-25A1.500 1.500 0 0 1 2 26.500z"/><path fill="#774e1b" d="M15.600 14h.8l.9 6 3.200 6h-2.600a1.900 1.900 0 0 0-3.800 0h-2.600l3.200-6z"/>`),
    film: svg(32, `<path fill="#9a4a06" d="M4 24.500h24l2 3.500a1 1 0 0 1-.9 1.500H2.900A1 1 0 0 1 2 28z"/><path fill="#e87d0d" d="M5.500 23h21l2 3.800h-25z"/><path fill="#e87d0d" d="M14.300 3.200a1.700 1.200 0 0 1 3.400 0L24 24q-8 3-16 0z"/><path fill="#efe6d6" d="M12.700 8.500q3.300 1.200 6.600 0l1.500 5q-4.800 1.700-9.600 0zM9.800 18q6.200 2.200 12.400 0l1.200 4q-7.400 2.600-14.800 0z"/><path fill="#11110b" fill-opacity=".16" d="M16.800 2.200q.7.200.9 1L24 24q-2.200.8-4.500 1.200z"/>`),
    sounds: svg(32, `<path fill="#b0a38e" d="M3 11.500h6v9H3z"/><path fill="#e5a320" d="M9 11.500 17 4v24l-8-7.500z"/><path fill="none" stroke="#a6bdf0" stroke-width="2.400" stroke-linecap="round" d="M20.500 12.500a5 5 0 0 1 0 7m3.600-10.600a10 10 0 0 1 0 14.200"/>`),
    display: svg(32, `<path fill="#b0a38e" d="M2 4h28v20H2z"/><path fill="#222c44" d="M5 7h22v14H5z"/><circle cx="16" cy="14" r="5" fill="#fbc875"/><circle cx="18.300" cy="13" r="4.400" fill="#222c44"/><path fill="#928268" d="M12 24h8l2 4H10z"/>`),
    notes: svg(32, `<path fill="#efe6d6" d="M6 3h14l6 6v20H6z"/><path fill="#b0a38e" d="M20 3v6h6z"/><path stroke="#774e1b" stroke-width="1.600" d="M10 13h12M10 17h12M10 21h12M10 25h7"/>`),
    bin: svg(32, `<path fill="#efe6d6" d="M8 13h16l-2 16H10z"/><path fill="#027953" d="M5.500 9h21l-1 8.500-3 1.500-3-1.500-3.500 1.800-3.500-1.800-3 1.500-3-1.500z"/><path fill="#b0a38e" d="M5 5.500h22V10H5z"/><path fill="#746449" d="M9 7h14v1.500H9z"/>`),
    off: svg(32, `<circle cx="16" cy="17" r="10" fill="none" stroke="#c55b4f" stroke-width="3.400"/><path stroke="#222c44" stroke-width="8" d="M16 3v10"/><path stroke="#c55b4f" stroke-width="3.400" stroke-linecap="round" d="M16 4v11"/>`),
    stop: svg(32, `<circle cx="16" cy="16" r="14" fill="#a30207"/><path stroke="#fff" stroke-width="3.600" stroke-linecap="round" d="m10.500 10.500 11 11m0-11-11 11"/>`),
    play: svg(16, `<path fill="#fbc875" d="M4 2v12l9-6z"/>`),
  };
  const line = d => svg(12, `<path fill="none" stroke="currentColor" stroke-width="1.800" d="${d}"/>`);
  const MARKS = { min: line("M1.500 10h9"), max: line("M1.500 2.500h9v8h-9z"), close: line("m2 2 8 8m0-8-8 8") };


  // Sounds

  const speakers = {};
  let volume = .8, muted = false, touched = false;
  function sound(name) {
    if (muted || !volume || !touched) return;
    if (name !== "click") for (const other in speakers) if (other !== "click") speakers[other].pause();
    const speaker = speakers[name] ??= new Audio(`snd/${name}.m4a`);
    speaker.volume = name === "click" ? volume * .5 : volume;
    speaker.currentTime = 0;
    speaker.play().catch(() => {});
  }

  // The machine stays silent until someone uses it, or has already turned on the sound of the tower.
  for (const type of ["pointerdown", "keydown"]) scene.addEventListener(type, () => touched = true, { capture: true, once: true });

  function setMuted(on) {
    muted = on;
    const button = $(".mute");
    button.setAttribute("aria-pressed", on);
    button.setAttribute("aria-label", on ? "Turn sound on" : "Turn sound off");
    button.innerHTML = svg(18, `<path fill="#fbc875" d="M2 6.500h3.500L10 2.500v13l-4.500-4H2z"/><path fill="none" stroke="${on ? "#e8756a" : "#a6bdf0"}" stroke-width="1.700" stroke-linecap="round" d="${on ? "m12.500 7 4 4m0-4-4 4" : "M12.500 6.500a4 4 0 0 1 0 5"}"/>`);
    if (on) for (const name in speakers) speakers[name].pause();
  }


  // Windows

  const opened = new Map();
  let depth = 10, step = 0;

  function make(id, { title, icon, size: [width, height], className = "", controls = true }, fill) {
    if (opened.has(id)) return front(id);
    const win = document.createElement("section");
    win.className = `win fresh ${className}`;
    win.tabIndex = -1;
    win.setAttribute("role", controls ? "dialog" : "alertdialog");
    win.setAttribute("aria-label", title);
    win.innerHTML = `
      <div class="bar">${icon}<span></span>${controls ? `<button class="shrink" aria-label="Minimize">${MARKS.min}</button><button class="grow" aria-label="Maximize">${MARKS.max}</button>` : ""}<button class="shut" aria-label="Close">${MARKS.close}</button></div>
      <div class="body"></div>`;
    $(".bar span", win).textContent = title;

    const room = [os.clientWidth, os.clientHeight - 34];
    width = Math.min(width, room[0] - 12);
    height = height && Math.min(height, room[1] - 12);
    const shift = controls ? step++ % 5 * 18 : 0;
    win.style.width = `${width}px`;
    if (height) win.style.height = `${height}px`;
    windows.append(win);
    const task = document.createElement("button");
    task.textContent = title;
    task.addEventListener("click", () => task.getAttribute("aria-pressed") === "true" ? shrink(id) : front(id));
    tasks.append(task);
    opened.set(id, { win, task });

    fill($(".body", win), win, name => { $(".bar span", win).textContent = task.textContent = name; win.setAttribute("aria-label", name); });
    const left = controls ? Math.min(82 + shift, room[0] - width - 6) : (room[0] - width) / 2;
    const top = controls ? Math.min(10 + shift, room[1] - (height || win.offsetHeight) - 6) : (room[1] - win.offsetHeight) / 2;
    win.style.left = `${Math.max(6, left)}px`;
    win.style.top = `${Math.max(6, top)}px`;

    $(".shut", win).addEventListener("click", () => close(id));
    $(".shrink", win)?.addEventListener("click", () => shrink(id));
    $(".grow", win)?.addEventListener("click", () => win.classList.toggle("full"));
    $(".bar", win).addEventListener("dblclick", event => controls && !event.target.closest("button") && win.classList.toggle("full"));
    win.addEventListener("pointerdown", () => front(id, false));
    drag(win);

    // A double-click on an icon must not also press whatever opens under the pointer.
    setTimeout(() => win.classList.remove("fresh"), 350);
    front(id);
  }

  function front(id, focus = true) {
    for (const [key, { win, task }] of opened) {
      win.classList.toggle("active", key === id);
      task.setAttribute("aria-pressed", key === id);
    }
    const { win } = opened.get(id);
    win.hidden = false;
    win.style.zIndex = ++depth;
    if (focus && !win.contains(document.activeElement)) win.focus({ preventScroll: true });
  }
  function next() {
    const top = [...opened].filter(([, { win }]) => !win.hidden).sort((a, b) => b[1].win.style.zIndex - a[1].win.style.zIndex)[0];
    if (top) front(top[0]);
    else start.focus({ preventScroll: true });
  }
  function shrink(id) {
    const { win, task } = opened.get(id);
    win.hidden = true;
    win.classList.remove("active");
    task.setAttribute("aria-pressed", false);
    next();
  }
  function close(id) {
    const { win, task } = opened.get(id);
    win.remove();
    task.remove();
    opened.delete(id);
    next();
  }

  function drag(win) {
    const bar = $(".bar", win);
    bar.addEventListener("pointerdown", event => {
      if (event.button || event.target.closest("button") || win.classList.contains("full") || (small && !win.classList.contains("alert"))) return;
      const x = event.clientX / fit - win.offsetLeft, y = event.clientY / fit - win.offsetTop;
      bar.setPointerCapture(event.pointerId);
      const move = ({ clientX, clientY }) => {
        win.style.left = `${Math.max(60 - win.offsetWidth, Math.min(os.clientWidth - 60, clientX / fit - x))}px`;
        win.style.top = `${Math.max(0, Math.min(os.clientHeight - 70, clientY / fit - y))}px`;
      };
      bar.addEventListener("pointermove", move);
      bar.addEventListener("lostpointercapture", () => bar.removeEventListener("pointermove", move), { once: true });
    });
  }

  function alert(title, message) {
    sound("error");
    make("alert", { title, icon: ICONS.stop, size: [350], className: "alert", controls: false }, body => {
      body.innerHTML = `<div class="row">${ICONS.stop}<p></p></div><button class="key">OK</button>`;
      $("p", body).textContent = message;
      $(".key", body).addEventListener("click", () => close("alert"));
      requestAnimationFrame(() => $(".key", body).focus({ preventScroll: true }));
    });
  }


  // Programs

  const PHOTOS = [
    ["03-approach-hidden-trees", "hidden.jpg", "The tower behind black trees"],
    ["04-approach-clearing", "clearing.jpg", "The trees open"],
    ["09-foot-axis", "mist.jpg", "Low cloud over the tip"],
    ["12-lift-window-rain", "rain.jpg", "Rain on the lift window"],
    ["15-summit-beacon", "beacon.jpg", "The beam, from the summit"],
    ["18-summit-city-lights", "paris.jpg", "Paris from the top"],
    ["21-distances-havana-belmopan", "havana.jpg", "Havana, 7,718 km away"],
    ["31-descent-gold-beam", "gold.jpg", "One girder and the city"],
    ["35-paint-skin", "paint.jpg", "Decades of paint"],
    ["38-exit-zenith", "zenith.jpg", "Straight up, between the four legs"],
  ];
  const TOILET = [["37-red-room-stall", "red-room.jpg", "The red room"]];
  const WALLS = ["Zenith", "Clearing", "Paris", "Rain"];
  const EVENTS = { startup: "Start Eiffel Nuit", click: "Click", notify: "Notify", error: "Error", shutdown: "Shut down" };
  let wall = "Zenith", glittering = true;
  let note = `Eiffel Nuit
10 December 2026

18:58  First photograph, from the street.
20:47  Last one, straight up between the four legs.

Rain. Solitude. Open air.
Warmth from within.

This page is yours. Write on it.`;

  const paper = (name = wall, small = "") => `img/wallpapers/${name.toLowerCase()}${small}.avif`;

  // The wallpaper loads when the visitor is three screens away.
  let near = false;
  new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    near = true;
    hang(wall);
    watch.disconnect();
  }, { rootMargin: "300% 0px" }).observe(scene);
  function hang(name) {
    wall = name;
    if (near) os.style.backgroundImage = `url(${paper()})`;
  }

  function folder(body, list) {
    body.innerHTML = `<div class="files well">${list.map(([file, name], i) => `<button data-i="${i}"><img src="img/small/${file}.avif" alt="" loading="lazy" draggable="false"><span>${name}</span></button>`).join("")}</div>`;
    $(".files", body).addEventListener("click", event => {
      const button = event.target.closest("[data-i]");
      if (button) view(list, +button.dataset.i);
    });
  }

  function view(list, at) {
    if (opened.has("view")) close("view");
    make("view", { title: "Photo", icon: ICONS.photos, size: [430, 590] }, (body, win, rename) => {
      body.innerHTML = `<div class="view well"><img></div><div class="row">${list.length > 1 ? `<button class="key" data-by="-1">Back</button><button class="key" data-by="1">Next</button>` : ""}<p class="status"></p></div>`;
      const show = by => {
        at = (at + by + list.length) % list.length;
        const [file, name, caption] = list[at];
        const img = $("img", body);
        img.src = `img/${file}.avif`;
        img.alt = caption;
        $(".status", body).textContent = caption;
        rename(name);
      };
      body.addEventListener("click", event => event.target.dataset.by && show(+event.target.dataset.by));
      show(0);
    });
  }

  const PROGRAMS = {
    photos: { title: "Photos", icon: ICONS.photos, size: [430, 350], fill: body => {
      folder(body, PHOTOS);
      body.insertAdjacentHTML("beforeend", `<p class="status">${PHOTOS.length} photos</p>`);
    } },
    film: { title: "Sparkle", icon: ICONS.film, size: [310, 560], fill: body => {
      body.innerHTML = `<div class="view well"><video autoplay muted loop playsinline aria-label="White lights glitter across the tower."><source src="img/story/08-approach-sparkle-halo.av1.mp4" type='video/mp4; codecs="av01.0.04M.10"'><source src="img/story/08-approach-sparkle-halo.mp4" type="video/mp4"></video></div><div class="row"><button class="key">Pause</button><p class="status">On the hour</p></div>`;
      const video = $("video", body);
      $(".key", body).addEventListener("click", event => {
        video.paused ? video.play() : video.pause();
        event.target.textContent = video.paused ? "Play" : "Pause";
      });
    } },
    sounds: { title: "Sounds", icon: ICONS.sounds, size: [330], fill: body => {
      body.classList.add("form");
      body.innerHTML = `<ul class="events well">${Object.entries(EVENTS).map(([key, name]) => `<li><button data-play="${key}">${ICONS.play}${name}</button></li>`).join("")}</ul><label>Volume <input type="range" min="0" max="1" step=".05" value="${volume}"></label>`;
      body.addEventListener("click", event => {
        const key = event.target.closest("[data-play]")?.dataset.play;
        if (!key) return;
        if (muted) setMuted(false);
        sound(key);
      });
      $("input", body).addEventListener("input", event => {
        volume = +event.target.value;
        for (const name in speakers) speakers[name].volume = name === "click" ? volume * .5 : volume;
      });
    } },
    display: { title: "Display", icon: ICONS.display, size: [350], fill: body => {
      body.classList.add("form");
      const eclipse = root.dataset.mode === "eclipse";
      body.innerHTML = `
        <fieldset><legend>Wallpaper</legend><div class="walls">${WALLS.map(name => `<label><input type="radio" name="wall" value="${name}"${name === wall ? " checked" : ""}><i style="background-image:url(${paper(name, "-small")})"></i><span>${name}</span></label>`).join("")}</div></fieldset>
        <fieldset><legend>Colours</legend><label><input type="radio" name="scheme" value="night"${eclipse ? "" : " checked"}> Nuit</label><label><input type="radio" name="scheme" value="eclipse"${eclipse ? " checked" : ""}> Eclipse</label></fieldset>
        <label><input type="checkbox" name="glitter"${glittering ? " checked" : ""}> Sparkle on the hour</label>`;
      body.addEventListener("change", ({ target }) => {
        if (target.name === "wall") return hang(target.value);
        if (target.name === "glitter") return glittering = target.checked;
        setMode(target.value);
      });
    } },
    notes: { title: "Notes", icon: ICONS.notes, size: [360, 300], fill: body => {
      body.innerHTML = `<textarea class="note well" aria-label="Note" spellcheck="false"></textarea>`;
      const area = $("textarea", body);
      area.value = note;
      area.addEventListener("input", () => note = area.value);
    } },
    bin: { title: "Bin", icon: ICONS.bin, size: [300, 250], fill: body => {
      folder(body, TOILET);
      body.insertAdjacentHTML("beforeend", `<div class="row"><button class="key">Empty bin</button><p class="status">1 photo</p></div>`);
      $(".key", body).addEventListener("click", () => alert("Bin", "Cannot delete red-room.jpg. It is occupied."));
    } },
  };
  document.addEventListener("mode", ({ detail }) => {
    const twin = $(`[name=scheme][value=${detail}]`);
    if (twin) twin.checked = true;
  });
  const run = id => make(id, PROGRAMS[id], PROGRAMS[id].fill);

  $(".icons").innerHTML = Object.entries(PROGRAMS).map(([id, { title, icon }], i) => `<button class="icon" style="--i:${i}" data-run="${id}">${icon}<span>${title}</span></button>`).join("");
  menu.innerHTML = Object.entries(PROGRAMS).map(([id, { title, icon }]) => `<button data-run="${id}">${icon}${title}</button>`).join("") + `<hr><button class="leave">${ICONS.off}Shut down</button>`;


  // Menu, message and clock

  function toggleMenu(on) {
    menu.hidden = !on;
    start.setAttribute("aria-expanded", on);
    if (on) $("button", menu).focus({ preventScroll: true });
  }
  start.addEventListener("click", () => toggleMenu(menu.hidden));

  os.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button && !button.matches("[data-play], .leave") && button.textContent !== "Empty bin") sound("click");
    if (!event.target.closest(".menu, .start") || button?.closest(".menu")) toggleMenu(false);
    if (button?.dataset.run) run(button.dataset.run);
  });
  os.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if (!menu.hidden) { toggleMenu(false); start.focus({ preventScroll: true }); }
      else if (opened.has("alert")) close("alert");
    }
    if (!menu.hidden && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const items = [...menu.querySelectorAll("button")];
      items.at((items.indexOf(document.activeElement) + (event.key === "ArrowDown" ? 1 : -1)) % items.length).focus();
    }
  });
  $(".mute").addEventListener("click", () => setMuted(!muted));
  setMuted(false);

  // The evening goes on from 20:47 at two seconds a minute, and the tower sparkles on every hour.
  const clock = $(".tray time"), sky = $(".sky");
  let now = 20 * 60 + 47, told = false;
  function tick() {
    if (known && seen) now++;
    clock.textContent = `${(now / 60 | 0) % 24}:${String(now % 60).padStart(2, 0)}`;
    if (now % 60 || !known || !seen || !glittering || screen.dataset.power !== "on") return;
    sparkle(sky, { image: paper(), count: 160, size: 12, seconds: 10 });
    if (told || opened.has("film")) return;
    told = true;
    balloon.hidden = false;
    sound("notify");
  }

  balloon.innerHTML = `<p>The tower is sparkling.</p><button class="go">Watch</button><button class="shut" aria-label="Dismiss">${MARKS.close}</button>`;
  $(".go", balloon).addEventListener("click", () => { balloon.hidden = true; run("film"); });
  $(".shut", balloon).addEventListener("click", () => balloon.hidden = true);


  // Power

  const timers = [];
  const later = (seconds, then) => timers.push(setTimeout(then, seconds * 1000));

  function power(state, byHand = true) {
    timers.splice(0).forEach(clearTimeout);
    screen.dataset.power = state;
    os.inert = state !== "on";
    $(".power").setAttribute("aria-pressed", state !== "off");
    $(".goodbye").textContent = state === "goodbye" ? "The lights are out. You can walk home now." : "";
    if (state === "boot") {
      hang(wall);
      sound("startup");
      later(3.2, () => power("on", byHand));
    }
    if (state === "on") {
      if (byHand) $(".icon").focus({ preventScroll: true });
    }
    if (state === "goodbye") {
      toggleMenu(false);
      balloon.hidden = true;
      for (const id of [...opened.keys()]) close(id);
      sound("shutdown");
      later(5, () => power("off"));
    }
    if (state === "off") {
      for (const name in speakers) speakers[name].pause();
    }
  }
  $(".wake").addEventListener("click", () => power("boot"));
  $(".leave").addEventListener("click", () => power("goodbye"));
  $(".power").addEventListener("click", () => power({ off: "boot", on: "goodbye" }[screen.dataset.power] ?? "off"));

  // The reveal. The last photograph steps back and a machine appears around it, while the icon and the time in the corners fade out.

  let known = false, seen = false;
  const ease = n => { n = Math.max(0, Math.min(1, n)); return n * n * (3 - 2 * n); };

  function reveal() {
    known = true;
    os.inert = $(".chin").inert = false;
    scene.classList.add("known");
    scene.setAttribute("aria-label", "The Eiffel Nuit desktop");
    if (document.querySelector(".rivet[aria-pressed=true]")) touched = true;
    root.classList.add("at-desktop");
    sound("startup");
    sparkle(sky, { image: paper(), count: 160, size: 12, seconds: 5 });
  }

  function approach() {
    const p = (scrollY - scene.offsetTop) / (scene.offsetHeight - innerHeight);
    if (p > .6 && !known) reveal();
    const shown = known ? 1 : ease((p - .12) / .42);
    scene.style.setProperty("--case", shown);
    root.classList.toggle("nearing", p > .06);
    root.classList.toggle("arrived", known && p > .12);
  }

  // Resizing the window reflows the page above, so the scroll returns to the same point of the scene. A phone's address bar only changes the height, and that is left alone.

  let place = -1, across = innerWidth, down = innerHeight;
  addEventListener("scroll", () => {
    if (innerWidth === across && innerHeight === down) place = (scrollY - scene.offsetTop) / (scene.offsetHeight - innerHeight);
    approach();
  }, { passive: true });
  addEventListener("resize", () => {
    size();
    if (place >= 0 && place <= 1 && (innerWidth !== across || matchMedia("(hover: hover)").matches)) scrollTo({ top: scene.offsetTop + place * (scene.offsetHeight - innerHeight), behavior: "instant" });
    [across, down] = [innerWidth, innerHeight];
    approach();
  });

  new IntersectionObserver(([entry]) => {
    seen = entry.intersectionRatio > .4;
    root.classList.toggle("at-desktop", known && seen);
  }, { threshold: [0, .4, .8] }).observe(screen);

  tick();
  setInterval(tick, 2000);
  size();
  approach();
}
