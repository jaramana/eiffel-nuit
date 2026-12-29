{
  // Downloads

  for (const label of document.querySelectorAll("[data-size]")) label.textContent = DOWNLOADS[label.dataset.size];
  $(".pack").innerHTML = WALLPAPERS.list.map(({ name, slug }) =>
    `<a href="wallpapers/eiffel-nuit-${slug}.jpg" download><img src="img/wallpapers/${slug}-small.avif" alt="" loading="lazy">${name}</a>`).join("");


  // The roll

  $(".roll").innerHTML = MAKING.roll.map(({ file, time }) =>
    `<img src="img/making/roll-${file}.avif" alt="${time}, ${file.slice(3).replaceAll("-", " ")}" title="${time}" loading="lazy">`).join("");


  // The hum

  const { hz, stairs } = MAKING.hum;
  const W = 400, H = 190, TOP = 20, BOTTOM = 24;
  const x = f => (f - 50) / 210 * W;
  const y = db => TOP + (23 - db) / 30 * (H - TOP - BOTTOM);
  const nearest = f => hz.reduce((best, v, i) => Math.abs(v - f) < Math.abs(hz[best] - f) ? i : best, 0);
  const chart = $(".chart");
  chart.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Loudness by frequency on the stairs. The hum peaks at 75 hertz, a D, and 113 hertz, an A.">
      <path class="axis" d="M0 ${H - BOTTOM}H${W}"/>
      ${[50, 100, 150, 200, 250].map(f => `<text x="${x(f)}" y="${H - 6}"${f > 50 ? ' text-anchor="middle"' : ""}>${f}${f === 50 ? " Hz" : ""}</text>`).join("")}
      <path d="M${stairs.map((db, i) => `${x(hz[i]).toFixed(1)} ${y(db).toFixed(1)}`).join("L")}" fill="none" stroke="#996a04" stroke-width="1.500" stroke-linejoin="round"/>
      ${[[75, "D"], [113, "A"]].map(([f, name]) => `<text class="name" x="${x(f) + 5}" y="${y(stairs[nearest(f)]) - 4}">${name}</text>`).join("")}
      <path class="cross" stroke="#11110b" visibility="hidden"/>
    </svg><output></output>`;
  const plot = $("svg", chart), tip = $("output", chart), cross = $(".cross", chart);
  plot.addEventListener("pointermove", ({ clientX }) => {
    const box = plot.getBoundingClientRect();
    const i = nearest(50 + (clientX - box.left) / box.width * 210), at = x(hz[i]) / W * box.width;
    cross.setAttribute("d", `M${x(hz[i])} ${TOP}V${H - BOTTOM}`);
    cross.setAttribute("visibility", "visible");
    tip.textContent = `${Math.round(hz[i])} Hz`;
    tip.style.left = `${at > box.width - 60 ? at - 58 : at + 8}px`;
  });
  plot.addEventListener("pointerleave", () => { tip.textContent = ""; cross.setAttribute("visibility", "hidden"); });
}
