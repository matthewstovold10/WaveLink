const SPOTS = {
  beadnell: {
    name: "Beadnell Bay",
    lat: 55.556,
    lon: -1.59,
    go: "Beadnell Bay car park, Beadnell",
  },
  budle: {
    name: "Budle Bay",
    lat: 55.625,
    lon: -1.745,
    go: "Budle Bay car park, Bamburgh",
  },
  bamburgh: {
    name: "Bamburgh",
    lat: 55.609,
    lon: -1.708,
    go: "Bamburgh beach car park",
  },
  embleton: {
    name: "Embleton Bay",
    lat: 55.497,
    lon: -1.608,
    go: "Embleton Bay car park",
  },
  alnmouth: {
    name: "Alnmouth",
    lat: 55.387,
    lon: -1.606,
    go: "Alnmouth beach car park",
  },
  druridge: {
    name: "Druridge Bay",
    lat: 55.293,
    lon: -1.565,
    go: "Druridge Bay Country Park",
  },
  newbiggin: {
    name: "Newbiggin",
    lat: 55.184,
    lon: -1.507,
    go: "Newbiggin-by-the-Sea beach car park",
  },
  blyth: {
    name: "Blyth Beach",
    lat: 55.112,
    lon: -1.497,
    go: "Blyth beach car park",
  },
  tynemouth: {
    name: "Tynemouth",
    lat: 55.027,
    lon: -1.424,
    go: "Tynemouth Longsands car park",
  },
  southshields: {
    name: "South Shields",
    lat: 55.004,
    lon: -1.413,
    go: "Sandhaven Beach car park, South Shields",
  },
  seaburn: {
    name: "Seaburn",
    lat: 54.932,
    lon: -1.366,
    go: "Seaburn beach car park, Sunderland",
  },
  gullane: {
    name: "Gullane Bay",
    area: "North Berwick, East Lothian",
    lat: 56.039,
    lon: -2.836,
    go: "Gullane Bents car park",
  },
  derwent: {
    name: "Derwent Reservoir",
    area: "Northumberland",
    lat: 54.859,
    lon: -1.975,
    inland: true,
    go: "Derwent Reservoir Sailing Club, Blanchland",
  },
};

Object.values(SPOTS).forEach((s) => {
  Object.assign(s, {
    wind: "–",
    gust: "–",
    dir: "",
    wave: "–",
    period: "–",
    swell: "",
    tide: "–",
    water: "–",
    air: "–",
  });
});

const CACHE_KEY = "wl-current-cache";
const FRESH_FOR = 10 * 60 * 1000;
const KEEP_FOR = 6 * 60 * 60 * 1000;

const CACHED_FIELDS = [
  "wind",
  "gust",
  "dir",
  "air",
  "sunset",
  "lightLeft",
  "wave",
  "period",
  "water",
  "tide",
  "tideNext",
  "tideHeight",
  "loadedAt",
];

function saveCache() {
  const data = {};
  for (const [key, s] of Object.entries(SPOTS)) {
    if (!s.loadedAt) continue;
    data[key] = {};
    CACHED_FIELDS.forEach((f) => (data[key][f] = s[f]));
  }
  localStorage.setItem(CACHE_KEY, JSON.stringify(data));
}

function loadCache() {
  try {
    const data = JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
    for (const [key, saved] of Object.entries(data)) {
      if (SPOTS[key] && Date.now() - saved.loadedAt < KEEP_FOR) {
        Object.assign(SPOTS[key], saved);
      }
    }
  } catch {
    localStorage.removeItem(CACHE_KEY);
  }
}

loadCache();

const HOME_SPOT = "beadnell";
const NEAREST_KEY = "wl-nearest-spot";

function getFixedSpotKey() {
  const fromUrl = new URLSearchParams(location.search).get("spot");
  if (fromUrl && SPOTS[fromUrl]) return fromUrl;

  const fromBody = document.body.dataset.spot;
  if (fromBody && SPOTS[fromBody]) return fromBody;

  return null;
}

const FIXED_SPOT = getFixedSpotKey();
const lastNearest = localStorage.getItem(NEAREST_KEY);

let PAGE_SPOT_KEY =
  FIXED_SPOT || (SPOTS[lastNearest] ? lastNearest : HOME_SPOT);
let PAGE_SPOT = SPOTS[PAGE_SPOT_KEY];
let PAGE_SPOT_NAME = PAGE_SPOT.name;

function coords(key = PAGE_SPOT_KEY) {
  const s = SPOTS[key];
  return `latitude=${s.lat}&longitude=${s.lon}`;
}

function fillSpotNames() {
  document.querySelectorAll("[data-spot-name]").forEach((el) => {
    el.textContent = PAGE_SPOT_NAME;
  });
}

fillSpotNames();

const FAV_KEY = "wl-favourites";
const DEFAULT_FAVS = ["beadnell", "budle", "seaburn"];

const STAR_SVG = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>`;

function getFavs() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAV_KEY));
    if (Array.isArray(saved)) return saved.filter((k) => SPOTS[k]);
  } catch {}
  return DEFAULT_FAVS;
}

function isFav(key) {
  return getFavs().includes(key);
}

function toggleFav(key) {
  const favs = getFavs();
  const next = favs.includes(key)
    ? favs.filter((k) => k !== key)
    : [...favs, key];
  localStorage.setItem(FAV_KEY, JSON.stringify(next));
}

function renderFavTiles() {
  const wrap = document.getElementById("favourite-tiles");
  if (!wrap) return;

  const favs = getFavs();

  if (!favs.length) {
    wrap.innerHTML = `
      <p class="fav-empty">No favourite spots yet. Search for a spot and tap the star to add it here.</p>`;
    return;
  }

  wrap.innerHTML = favs
    .map((key) => {
      const s = SPOTS[key];
      const dist = s.miles != null ? Math.round(s.miles) + " mi" : "";
      const cell = `
        <div class="fav-metric">
          <span class="spot-label"></span>
          <span class="spot-value">–</span>
        </div>`;

      return `
        <a href="site.html?spot=${key}" class="favourite-tile" data-spot="${key}">
          <div class="spot-upper">
            <span class="spot-name">${s.name}</span>
            <span class="spot-verdict verdict--moderate">…</span>
            <span class="spot-dist">${dist}</span>
          </div>
          <div class="fav-metrics">${cell.repeat(4)}</div>
          <div class="spot-lower">
            <span class="spot-here">See forecast</span>
            <img src="assets/icons/ui/chevron-right-blue.svg" alt="" />
          </div>
        </a>`;
    })
    .join("");
}

renderFavTiles();

const sheet = document.getElementById("check-in-sheet");
const openBtn = document.querySelector(".check-in-button");
const confirmBtn = document.querySelector(".btn-primary");
const closeBtn = document.getElementById("sheet-close");

function openSheet() {
  sheet.showModal();
  document.body.classList.add("sheet-open");
}

function closeSheet() {
  sheet.close();
}

openBtn.addEventListener("click", () => {
  sheet.showModal();
  document.body.classList.add("sheet-open");
  closeBtn.addEventListener("click", closeSheet);
});

sheet.addEventListener("close", () => {
  document.body.classList.remove("sheet-open");
});

sheet.addEventListener("click", (e) => {
  if (e.target === sheet) closeSheet();
});

confirmBtn.addEventListener("click", () => {
  const activity = document.querySelector(
    'input[name="ci-activity"]:checked',
  ).value;
  const until = document.querySelector('input[name="until"]:checked').value;
  const visibility = document.querySelector(
    'input[name="visibility"]:checked',
  ).value;

  console.log(
    "Checked in:",
    activity,
    "until",
    until,
    "visible to",
    visibility,
  );

  sheet.close();
  checkIn(activity, until);
});

const timeEl = document.getElementById("until-time");
const noteEl = document.getElementById("until-note");

function updateUntil(value) {
  if (value === "open") {
    timeEl.textContent = "Open";
    noteEl.textContent = "until you leave";
    return;
  }

  const hours = Number(value);
  const end = new Date(Date.now() + hours * 60 * 60 * 1000);

  end.setMinutes(Math.ceil(end.getMinutes() / 15) * 15, 0, 0);

  timeEl.textContent = end.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  noteEl.textContent = `about ${hours} ${hours === 1 ? "hr" : "hrs"}`;
}

document.querySelectorAll('input[name="until"]').forEach((radio) => {
  radio.addEventListener("change", () => updateUntil(radio.value));
});

updateUntil("4");

const doneSheet = document.getElementById("done-sheet");
const doneSub = document.getElementById("done-sub");
const doneClose = document.getElementById("done-close");
const banner = document.getElementById("checked-banner");
const bannerSub = document.getElementById("checked-sub");
const checkOutBtn = document.getElementById("check-out-button");

const ACTIVITY_NAMES = {
  wing: "wingfoiling",
  surf: "surfing",
  kite: "kitesurfing",
  sup: "paddleboarding",
  kayak: "kayaking",
};

const SPORT_SHORT = {
  wing: "wing",
  surf: "surf",
  kite: "kite",
  sup: "SUP",
  kayak: "kayak",
};

const CHECKIN_KEY = "wl-checkin";

function checkIn(activity, until) {
  const name = ACTIVITY_NAMES[activity];
  const when = until === "open" ? "" : ` until ${timeEl.textContent}`;

  let endsAt = null;
  if (until !== "open") {
    const end = new Date(Date.now() + Number(until) * 60 * 60 * 1000);
    end.setMinutes(Math.ceil(end.getMinutes() / 15) * 15, 0, 0);
    endsAt = end.getTime();
  }

  const record = {
    spotKey: PAGE_SPOT_KEY,
    spotName: PAGE_SPOT_NAME,
    activity: activity,
    label: name[0].toUpperCase() + name.slice(1) + (when ? " ·" + when : ""),
    endsAt: endsAt,
  };

  localStorage.setItem(CHECKIN_KEY, JSON.stringify(record));

  if (doneSheet && doneSub) {
    doneSub.textContent = `${PAGE_SPOT_NAME} · ${name}${when}`;
    doneSheet.showModal();
    document.body.classList.add("sheet-open");
  }

  showBanner(record);
}

function checkOut() {
  localStorage.removeItem(CHECKIN_KEY);
  if (banner) banner.hidden = true;
  updateCheckInButton(null);
}

function showBanner(record) {
  if (!banner) return;

  const title = banner.querySelector(".checked-title");
  if (title) title.textContent = `You're at ${record.spotName}`;
  if (bannerSub) bannerSub.textContent = record.label;

  banner.hidden = false;
  updateCheckInButton(record);
}

const checkInText = document.querySelector(".check-in-text");
const originalCheckInText = checkInText ? checkInText.textContent : "Check in";

function updateCheckInButton(record) {
  if (!openBtn || !checkInText) return;

  if (record) {
    const until = record.endsAt
      ? new Date(record.endsAt).toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : null;

    checkInText.textContent = until
      ? `Checked in until ${until}`
      : "Checked in";
    openBtn.classList.add("is-checked-in");
    openBtn.disabled = true;
  } else {
    checkInText.textContent = originalCheckInText;
    openBtn.classList.remove("is-checked-in");
    openBtn.disabled = false;
  }
}

function loadCheckIn() {
  const raw = localStorage.getItem(CHECKIN_KEY);
  if (!raw) return null;

  let record;
  try {
    record = JSON.parse(raw);
  } catch {
    localStorage.removeItem(CHECKIN_KEY);
    return null;
  }

  if (record.endsAt && Date.now() > record.endsAt) {
    localStorage.removeItem(CHECKIN_KEY);
    return null;
  }

  return record;
}

const saved = loadCheckIn();
if (saved) showBanner(saved);

doneClose.addEventListener("click", () => doneSheet.close());
doneSheet.addEventListener("close", () =>
  document.body.classList.remove("sheet-open"),
);
checkOutBtn.addEventListener("click", checkOut);

let photoFile = null;

function setupPhotoPicker(buttonId, inputId) {
  const button = document.getElementById(buttonId);
  const input = document.getElementById(inputId);
  if (!button || !input) return;

  button.addEventListener("click", () => input.click());

  input.addEventListener("change", () => {
    const file = input.files[0];
    if (!file) return;

    const isVideo = file.type.startsWith("video/");

    if (file.size > 30 * 1024 * 1024) {
      alert("That file is a bit large. Try a shorter video.");
      input.value = "";
      return;
    }

    photoFile = file;
    console.log(
      isVideo ? "Video" : "Photo",
      file.name,
      Math.round(file.size / 1024) + " kB",
    );

    document.querySelector(".photo-preview")?.remove();

    const preview = document.createElement(isVideo ? "video" : "img");
    preview.className = "photo-preview";
    preview.src = URL.createObjectURL(file);

    if (isVideo) {
      preview.muted = true;
      preview.playsInline = true;
      preview.autoplay = true;
      preview.loop = true;
    } else {
      preview.alt = "Your photo";
    }

    button.after(preview);
  });
}

setupPhotoPicker("photo-button", "photo-input");
setupPhotoPicker("report-photo-button", "report-photo-input");
setupPhotoPicker("photo-button-site", "photo-input-site");

const SITE_METRICS = {
  wing: (s) => [
    ["Wave", s.wave + " m", "Period", s.period + "s"],
    ["Tide", s.tide, s.tideNext || "", s.tideHeight || ""],
    ["Temp", s.air + "°/" + s.water + "°", "Air/Water", ""],
  ],

  surf: (s) => [
    ["Swell", s.wave + " m", "Period", s.period + "s"],
    ["Wind", s.wind + " " + s.dir, "Gusts", s.gust + " mph"],
    ["Tide", s.tide, s.tideNext || "", s.tideHeight || ""],
  ],

  kite: (s) => [
    ["Wave", s.wave + " m", "Period", s.period + "s"],
    ["Tide", s.tide, s.tideNext || "", s.tideHeight || ""],
    ["Temp", s.air + "°/" + s.water + "°", "Air/Water", ""],
  ],

  sup: (s) => [
    ["Wave", s.wave + " m", "Period", s.period + "s"],
    ["Tide", s.tide, s.tideNext || "", s.tideHeight || ""],
    ["Gusts", s.gust + " mph", "Wind", s.wind + " " + s.dir],
  ],

  kayak: (s) => [
    ["Swell", s.wave + " m", "Period", s.period + "s"],
    ["Tide", s.tide, s.tideNext || "", s.tideHeight || ""],
    ["Gusts", s.gust + " mph", "Wind", s.wind + " " + s.dir],
  ],
};

const ACTIVITIES = {
  wing: {
    hero: (s) => ({
      value: s.wind,
      unit: "mph",
      dir: s.dir,
      secLabel: "Gusts",
      secValue: s.gust + " mph",
    }),
    metrics: (s) => [
      ["Wave", s.wave + " m", "Period " + s.period + "s"],
      ["Tide", s.tide, s.tideNext || ""],
      ["Air", s.air + "°", "Water " + s.water + "°"],
      ["Sunset", s.sunset || "—", s.lightLeft || ""],
    ],
    fav: (s) => [
      ["Wind", s.wind + " " + s.dir],
      ["Gusts", s.gust + " mph"],
      ["Wave", s.wave + "m"],
      ["Tide", s.tide],
    ],
    verdict: (s) => {
      const spread = s.gust - s.wind;
      if (s.wind >= 15) {
        return spread >= 12
          ? ["Gusty for wing", "moderate"]
          : ["Good for wing", "good"];
      }

      if (s.wind >= 10) {
        return s.gust >= 25
          ? ["Gusty but rideable for wing", "moderate"]
          : ["Too light for wing", "poor"];
      }

      return ["Too light for wing", "poor"];
    },
  },

  surf: {
    hero: (s) => ({
      value: s.wave,
      unit: "m",
      dir: s.swell,
      secLabel: "Period",
      secValue: s.period + " s",
    }),
    metrics: (s) => [
      ["Wind", s.wind + " " + s.dir, "Gusts " + s.gust],
      ["Tide", s.tide, s.tideNext || ""],
      ["Air", s.air + "°", "Water " + s.water + "°"],
      ["Sunset", s.sunset || "—", s.lightLeft || ""],
    ],
    fav: (s) => [
      ["Wave", s.wave + "m"],
      ["Period", s.period + "s"],
      ["Wind", s.wind + " " + s.dir],
      ["Tide", s.tide],
    ],
    verdict: (s) =>
      s.wave >= 1
        ? ["Good for surf", "good"]
        : s.wave >= 0.5
          ? ["Small for surf", "moderate"]
          : [" Too flat for surf", "poor"],
  },

  kite: {
    hero: (s) => ({
      value: s.wind,
      unit: "mph",
      dir: s.dir,
      secLabel: "Gusts",
      secValue: s.gust + " mph",
    }),
    metrics: (s) => [
      ["Wave", s.wave + " m", "Period " + s.period + "s"],
      ["Tide", s.tide, s.tideNext || ""],
      ["Air", s.air + "°", "Water " + s.water + "°"],
      ["Sunset", s.sunset || "—", s.lightLeft || ""],
    ],
    fav: (s) => [
      ["Wind", s.wind + " " + s.dir],
      ["Gusts", s.gust + " mph"],
      ["Wave", s.wave + "m"],
      ["Tide", s.tide],
    ],
    verdict: (s) =>
      s.wind >= 16
        ? ["Good for kite", "good"]
        : s.wind >= 11
          ? ["Light for kite", "moderate"]
          : ["Too light for kite", "poor"],
  },

  sup: {
    hero: (s) => ({
      value: s.wave,
      unit: "m",
      dir: s.dir,
      secLabel: "Wind",
      secValue: s.wind + " mph",
    }),
    metrics: (s) => [
      ["Wind", s.wind + " " + s.dir, "Gusts " + s.gust],
      ["Tide", s.tide, s.tideNext || ""],
      ["Air", s.air + "°", "Water " + s.water + "°"],
      ["Sunset", s.sunset || "—", s.lightLeft || ""],
    ],
    fav: (s) => [
      ["Wind", s.wind + " " + s.dir],
      ["Wave", s.wave + "m"],
      ["Temp", s.air + "°", "water " + s.water + "°"],
      ["Tide", s.tide],
    ],
    verdict: (s) =>
      s.wind <= 12
        ? ["Good for SUP", "good"]
        : s.wind <= 18
          ? ["Breezy for SUP", "moderate"]
          : ["Too windy for SUP", "poor"],
  },

  kayak: {
    hero: (s) => ({
      value: s.wind,
      unit: "mph",
      dir: s.dir,
      secLabel: "Swell",
      secValue: s.wave + " m",
    }),
    metrics: (s) => [
      ["Swell", s.wave + " m", "Period " + s.period + "s"],
      ["Tide", s.tide, s.tideNext || ""],
      ["Air", s.air + "°", "Water " + s.water + "°"],
      ["Gusts", s.gust + " mph", "Wind " + s.wind + " " + s.dir],
    ],
    fav: (s) => [
      ["Wind", s.wind + " " + s.dir],
      ["Swell", s.wave + "m"],
      ["Temp", s.air + "°", "water " + s.water + "°"],
      ["Tide", s.tide],
    ],
    verdict: (s) =>
      s.wind <= 14
        ? ["Good for kayak", "good"]
        : s.wind <= 20
          ? ["Lively for kayak", "moderate"]
          : ["Too exposed for kayak", "poor"],
  },
};

const COMPASS_DEG = {
  N: 0,
  NE: 45,
  E: 90,
  SE: 135,
  S: 180,
  SW: 225,
  W: 270,
  NW: 315,
};

function arrowSvg(deg) {
  return `<svg class="dir-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
    style="transform: rotate(${deg}deg)">
    <path d="M12 20V5" /><path d="m6.2 11 5.8-6 5.8 6" /></svg>`;
}

function setValue(el, value) {
  if (!el) return;

  const text = String(value);
  const dir = text.match(/(?:^|\s)(N|NE|E|SE|S|SW|W|NW)$/);
  const split = text.match(/^(-?\d+(?:\.\d+)?)\s*([a-zA-Z°]*)$/);

  if (split) {
    el.textContent = split[1];
    if (split[2]) {
      el.insertAdjacentHTML(
        "beforeend",
        `<span class="unit">${split[2]}</span>`,
      );
    }
  } else {
    el.textContent = text;
  }

  if (dir) {
    el.insertAdjacentHTML("beforeend", arrowSvg(COMPASS_DEG[dir[1]]));
  }
}

const ACTIVITY_KEY = "wl-activity";

function showActivity(activity) {
  const plan = ACTIVITIES[activity];
  if (!plan) return;

  localStorage.setItem(ACTIVITY_KEY, activity);

  const near = SPOTS[PAGE_SPOT_KEY] || SPOTS.beadnell;
  const h = plan.hero(near);

  const heroVerdict = document.getElementById("hero-verdict");
  if (heroVerdict) {
    const [vText, vKind] = plan.verdict(near);
    heroVerdict.textContent = vText;
    heroVerdict.className = "spot-verdict verdict--" + vKind;
  }

  const heroValue = document.getElementById("hero-value");
  if (heroValue) {
    heroValue.textContent = h.value;
    document.getElementById("hero-unit").textContent = h.unit;
    document.getElementById("hero-dir").textContent = h.dir;
    const heroArrow = document.getElementById("hero-arrow");
    if (heroArrow) heroArrow.innerHTML = arrowSvg(COMPASS_DEG[h.dir] ?? 0);
    document.getElementById("hero-sec-label").textContent = h.secLabel;
    const secEl = document.getElementById("hero-sec-value");
    if (secEl) {
      const [num, ...rest] = String(h.secValue).split(" ");
      secEl.innerHTML = rest.length
        ? `${num}<span class="hero-gusts-unit">${rest.join(" ")}</span>`
        : num;
    }
  }

  const heroMetrics = document.querySelectorAll(".hero-metrics .hero-metric");
  plan.metrics(near).forEach(([label, value, sub], i) => {
    if (!heroMetrics[i]) return;
    heroMetrics[i].querySelector(".spot-label").textContent = label;
    setValue(heroMetrics[i].querySelector(".spot-value"), value);
    const subEl = heroMetrics[i].querySelector(".spot-sub");
    if (subEl) subEl.textContent = sub || "";
  });

  const siteRow = document.querySelector(".hero-metrics-site");
  if (siteRow) siteRow.hidden = !!near.inland;

  const siteMetrics = document.querySelectorAll(
    ".hero-metrics-site .hero-metric-site",
  );
  if (siteMetrics.length && SITE_METRICS[activity]) {
    SITE_METRICS[activity](near).forEach(
      ([bigLabel, bigValue, smallLabel, smallValue], i) => {
        const block = siteMetrics[i];
        if (!block) return;
        block.querySelector(".spot-label").textContent = bigLabel;
        setValue(block.querySelector(".spot-value"), bigValue);
        block.querySelector(".spot-label-site").textContent = smallLabel;
        setValue(block.querySelector(".spot-value-site"), smallValue);
      },
    );
  }

  document.querySelectorAll(".favourite-tile").forEach((card) => {
    const spot = SPOTS[card.dataset.spot];
    if (!spot) return;

    const cells = card.querySelectorAll(".fav-metric");
    plan.fav(spot).forEach(([label, value], i) => {
      if (!cells[i]) return;
      cells[i].querySelector(".spot-label").textContent = label;
      setValue(cells[i].querySelector(".spot-value"), value);
    });

    const [text, kind] = plan.verdict(spot);
    const chip = card.querySelector(".spot-verdict");
    if (chip) {
      chip.textContent = text;
      chip.className = "spot-verdict verdict--" + kind;
    }
  });

  const picker = document.querySelector(".sport-picker-site");
  if (picker) {
    const icon = picker.querySelector(".sport-site-icon img");
    const name = picker.querySelector(".sport-site");
    const short = picker.querySelector(".sport-site-description b");
    const select = picker.querySelector("#sport");

    if (icon) icon.src = "assets/icons/activity/" + activity + ".svg";
    if (name) name.textContent = ACTIVITY_NAMES[activity];
    if (short) short.textContent = SPORT_SHORT[activity];
    if (select) select.value = activity;
  }
}

document.querySelectorAll('input[name="activity"]').forEach((radio) => {
  radio.addEventListener("change", () => showActivity(radio.value));
});

const sportSelect = document.getElementById("sport");
if (sportSelect) {
  sportSelect.addEventListener("change", () => {
    showActivity(sportSelect.value);
    renderBestWindow();
  });
}

const savedActivity = localStorage.getItem(ACTIVITY_KEY) || "wing";

const savedRadio = document.getElementById(savedActivity);
if (savedRadio && savedRadio.name === "activity") savedRadio.checked = true;

showActivity(savedActivity);

//weather api

function degreesToCompass(deg) {
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return points[Math.round(deg / 45) % 8];
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

function tideInfo(times, levels) {
  if (!times || !levels) return null;

  const now = Date.now();
  const i = times.findIndex((t) => new Date(t) > now) - 1;
  if (i < 0 || levels[i] == null || levels[i + 1] == null) return null;

  const rising = levels[i + 1] > levels[i];
  const state = rising ? "Rising" : "Falling";

  for (let j = Math.max(i, 1); j < levels.length - 1; j++) {
    const [p, c, n] = [levels[j - 1], levels[j], levels[j + 1]];
    if (p == null || c == null || n == null) continue;

    if ((c > p && c >= n) || (c < p && c <= n)) {
      const { shift, h } = refine(levels, j);
      const at = new Date(new Date(times[j]).getTime() + shift * 3600000);
      if (at.getTime() <= now) continue;

      const time = at.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      });
      return {
        state,
        next: `${c > p ? "High" : "Low"} ${time}`,
        height: (h + CHART_DATUM).toFixed(1) + " m",
      };
    }
  }

  return { state, next: "", height: "" };
}

function applyCurrent(s, weather, marine) {
  if (weather && weather.current) {
    s.wind = Math.round(weather.current.wind_speed_10m);
    s.gust = Math.round(weather.current.wind_gusts_10m);
    s.dir = degreesToCompass(weather.current.wind_direction_10m);
    s.air = Math.round(weather.current.temperature_2m);
    s.loadedAt = Date.now();
  }

  if (weather && weather.daily && weather.daily.sunset) {
    const setTime = weather.daily.sunset[0];
    s.sunset = setTime.slice(11, 16);
    const hoursLeft = (new Date(setTime) - Date.now()) / 3600000;
    s.lightLeft =
      hoursLeft > 0 ? Math.round(hoursLeft) + " hr light" : "after dark";
  }

  if (marine && marine.current) {
    if (marine.current.wave_height != null) {
      s.wave = Number(marine.current.wave_height.toFixed(1));
    }
    if (marine.current.wave_period != null) {
      s.period = Math.round(marine.current.wave_period);
    }
    if (marine.current.sea_surface_temperature != null) {
      s.water = Math.round(marine.current.sea_surface_temperature);
    }
  }
  const tide =
    marine &&
    marine.hourly &&
    tideInfo(marine.hourly.time, marine.hourly.sea_level_height_msl);

  if (tide) {
    s.tide = tide.state;
    s.tideNext = tide.next;
    s.tideHeight = tide.height;
  }
}

async function loadCurrentMany(keys) {
  const seaKeys = keys.filter((k) => !SPOTS[k].inland);
  const lakeKeys = keys.filter((k) => SPOTS[k].inland);

  await Promise.all([loadGroup(seaKeys, false), loadGroup(lakeKeys, true)]);
  saveCache();
}

async function loadGroup(keys, inland) {
  if (!keys.length) return;

  const where =
    "latitude=" +
    keys.map((k) => SPOTS[k].lat).join(",") +
    "&longitude=" +
    keys.map((k) => SPOTS[k].lon).join(",");

  const cell = inland ? "land" : "sea";

  const url =
    "https://api.open-meteo.com/v1/forecast?" +
    where +
    "&current=wind_speed_10m,wind_gusts_10m,wind_direction_10m,temperature_2m" +
    "&daily=sunset&forecast_days=1&wind_speed_unit=mph" +
    "&timezone=Europe%2FLondon&cell_selection=" +
    cell;

  const marineUrl =
    "https://marine-api.open-meteo.com/v1/marine?" +
    where +
    "&current=wave_height,wave_period,sea_surface_temperature" +
    "&hourly=sea_level_height_msl&forecast_days=2" +
    "&timezone=Europe%2FLondon&cell_selection=sea";

  const requests = [fetchJson(url)];
  if (!inland) requests.push(fetchJson(marineUrl));

  const [w, m] = await Promise.allSettled(requests);
  if (w.status === "rejected")
    console.error("Couldn't load weather:", w.reason);
  if (m && m.status === "rejected")
    console.error("Couldn't load waves:", m.reason);

  const weather = w.status === "fulfilled" ? [].concat(w.value) : [];
  const marine = m && m.status === "fulfilled" ? [].concat(m.value) : [];

  keys.forEach((key, i) => applyCurrent(SPOTS[key], weather[i], marine[i]));
}

function isStale(key) {
  const s = SPOTS[key];
  return !s.loadedAt || Date.now() - s.loadedAt > FRESH_FOR;
}

async function loadWind() {
  const tileSpots = [...document.querySelectorAll(".favourite-tile")].map(
    (card) => card.dataset.spot,
  );
  const keys = [...new Set([PAGE_SPOT_KEY, ...tileSpots])].filter(
    (k) => SPOTS[k],
  );

  const stale = keys.filter(isStale);
  if (stale.length) await loadCurrentMany(stale);

  showActivity(localStorage.getItem(ACTIVITY_KEY) || "wing");

  window.wlDataReady = true;
  window.dispatchEvent(new Event("wl:data-ready"));
}

loadWind();

let HOURLY = null;
let hoursLoadedAt = 0;

async function loadHours() {
  const strip = document.querySelector(".strip-bars");
  const windDays = document.getElementById("wind-days");
  if (!strip && !windDays) return;

  const url =
    "https://api.open-meteo.com/v1/forecast?" +
    coords() +
    "&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m" +
    "&daily=sunrise,sunset" +
    "&forecast_days=7&wind_speed_unit=mph&timezone=Europe%2FLondon&cell_selection=" +
    (PAGE_SPOT.inland ? "land" : "sea");

  try {
    const res = await fetch(url);
    const json = await res.json();
    HOURLY = json.hourly;
    hoursLoadedAt = Date.now();
    DAILY = json.daily;
    showStrip();
    renderWindDays();
    showWindHours(selectedWindDay);
    renderBestWindow();
  } catch (err) {
    console.error("Couldn't load hours:", err);
  }
}

let selectedWindDay = 0;

function nowIndex(d) {
  const i = d.time.findIndex((t) => new Date(t) > new Date()) - 1;
  return i < 0 ? 0 : i;
}

function dayName(date, i, style = "short") {
  return i === 0
    ? "Today"
    : date.toLocaleDateString("en-GB", { weekday: style });
}

function renderWindDays() {
  const row = document.getElementById("wind-days");
  if (!row || !HOURLY) return;

  const d = HOURLY;
  const now = nowIndex(d);
  const days = [];

  for (let day = 0; day < 7; day++) {
    const n = day === 0 ? now : day * 24 + 12;
    if (d.time[n] == null) break;

    days.push({
      day,
      date: new Date(d.time[n]),
      wind: Math.round(d.wind_speed_10m[n]),
      gust: Math.round(d.wind_gusts_10m[n]),
      dir: degreesToCompass(d.wind_direction_10m[n]),
    });
  }

  const best = days.reduce((a, b) => (b.wind > a.wind ? b : a));

  row.innerHTML = days
    .map(
      (x) => `
      <input type="radio" id="wind-day-${x.day}" name="wind-day" value="${x.day}"
        ${x.day === selectedWindDay ? "checked" : ""} />
      <label for="wind-day-${x.day}" class="${x === best ? "is-best" : ""}">
        <span class="day-name">${dayName(x.date, x.day)}</span>
        <span class="day-wind">${x.wind}</span>
        <span class="day-dir">${x.dir}</span>
      </label>`,
    )
    .join("");

  const bestEl = document.getElementById("wind-best");
  if (bestEl) {
    bestEl.textContent = `Best day: ${dayName(best.date, best.day, "long")}, ${best.wind} gusting ${best.gust}`;
  }
}

function showWindHours(day) {
  const row = document.getElementById("wind-hours");
  if (!row || !HOURLY) return;

  const d = HOURLY;
  const now = nowIndex(d);
  let indexes = [];

  if (day === 0) {
    const start = Math.max(0, now - 2);
    for (let n = start; n < start + 8; n++) indexes.push(n);
  } else {
    for (let h = 9; h <= 23; h += 2) indexes.push(day * 24 + h);
  }
  indexes = indexes.filter((n) => d.time[n] != null);

  const maxGust = Math.max(20, ...indexes.map((n) => d.wind_gusts_10m[n]));
  const PLOT = 70;

  row.innerHTML = indexes
    .map((n) => {
      const wind = Math.round(d.wind_speed_10m[n]);
      const gust = Math.round(d.wind_gusts_10m[n]);
      const isNow = day === 0 && n === now;

      return `
        <div class="wind-hour${isNow ? " is-now" : ""}" data-level="${windLevel(wind)}"
             style="--bar: ${((wind / maxGust) * PLOT).toFixed(1)}px; --dot: ${((gust / maxGust) * PLOT).toFixed(1)}px">
          <span class="wind-hour-plot">
            <span class="wind-hour-gust">${gust}</span>
            <span class="wind-hour-dot"></span>
            <span class="wind-hour-bar"></span>
          </span>
          <span class="wind-hour-value">${wind}</span>
          <span class="wind-hour-label">${isNow ? "Now" : d.time[n].slice(11, 13)}</span>
        </div>`;
    })
    .join("");

  const title = document.getElementById("wind-hours-title");
  if (title) {
    title.textContent =
      day === 0
        ? "Today by hour"
        : `${dayName(new Date(d.time[day * 24]), day, "long")} by hour`;
  }
}

document.getElementById("wind-days")?.addEventListener("change", (e) => {
  selectedWindDay = Number(e.target.value);
  showWindHours(selectedWindDay);
});

let lastRefresh = Date.now();

document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (Date.now() - lastRefresh < FRESH_FOR) return;
  lastRefresh = Date.now();
  loadWind();
  loadHours();
});

function windLevel(mph) {
  if (mph < 8) return 1;
  if (mph < 13) return 2;
  if (mph < 19) return 3;
  if (mph < 25) return 4;
  return 5;
}

function showStrip() {
  const slots = document.querySelectorAll(".bar-slot");
  if (!slots.length || !HOURLY) return;

  const d = HOURLY;
  const now = new Date();
  let start = d.time.findIndex((t) => new Date(t) > now) - 1;
  if (start < 0) start = 0;

  const windowMax = Math.max(
    20,
    ...Array.from(slots, (_, i) =>
      Math.round(d.wind_speed_10m[start + i] || 0),
    ),
  );

  const MIN_H = 6;
  const MAX_H = 44;

  let peak = 0;
  let peakAt = "";

  slots.forEach((slot, i) => {
    const n = start + i;
    const t = d.time[n];
    if (t == null) return;

    const mph = Math.round(d.wind_speed_10m[n]);
    const h = MIN_H + (mph / windowMax) * (MAX_H - MIN_H);

    slot.style.setProperty("--v", h.toFixed(1) + "px");
    slot.dataset.level = windLevel(mph);
    slot.querySelector(".bar-label").textContent =
      i === 0 ? "Now" : t.slice(11, 13);

    if (mph > peak) {
      peak = mph;
      peakAt = t.slice(11, 16);
    }
  });

  const peakEl = document.getElementById("strip-peak");
  if (peakEl) peakEl.textContent = `Peaks ${peak} mph at ${peakAt}`;
}

function showHours(dayIndex) {
  const row = document.getElementById("hours");
  if (!row || !HOURLY) return;

  const d = HOURLY;
  const day = Number(dayIndex);
  const isToday = day === 0;

  let start, count;

  if (isToday) {
    const now = new Date();
    start = d.time.findIndex((t) => new Date(t) > now) - 1;
    if (start < 0) start = 0;
    count = 24 - Number(d.time[start].slice(11, 13));
  } else {
    start = day * 24;
    count = 24;
  }

  const STEP = 2;
  const indexes = [];
  for (let n = start; n < start + count; n += STEP) indexes.push(n);

  row.innerHTML = indexes
    .map((n) => {
      const t = d.time[n];
      if (t == null) return "";

      const hour = Number(t.slice(11, 13));
      const spin = d.wind_direction_10m[n];

      const label = isToday && n === start ? "Now" : t.slice(11, 13);

      const classes =
        "hour" +
        (isToday && n === start ? " is-now" : "") +
        (hour < 7 || hour > 20 ? " is-night" : "");

      return `
        <div class="${classes}">
          <span class="hour-label">${label}</span>
          <span class="hour-wind">${Math.round(d.wind_speed_10m[n])}</span>
          <svg class="hour-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"
               style="transform: rotate(${spin}deg)" aria-hidden="true">
            <path d="M12 20V5" /><path d="m6.2 11 5.8-6 5.8 6" />
          </svg>
        </div>`;
    })
    .join("");

  row.scrollLeft = 0;
}

document.querySelector(".forecast-days")?.addEventListener("change", (e) => {
  showHours(e.target.value);
});

loadHours();

const CHART_DATUM = 2.7;

const HOURS_BACK = 3;
const HOURS_FWD = 9;

let marinePromise = null;

function getMarine() {
  if (!marinePromise) {
    const url =
      "https://marine-api.open-meteo.com/v1/marine?" +
      coords() +
      "&hourly=wave_height,wave_period,wave_direction,sea_level_height_msl" +
      "&daily=wave_height_max,wave_period_max,wave_direction_dominant" +
      "&forecast_days=7&timezone=Europe%2FLondon&cell_selection=sea";

    marinePromise = fetchJson(url).catch((err) => {
      marinePromise = null;
      throw err;
    });
  }
  return marinePromise;
}

async function loadTide() {
  if (!document.querySelector(".tide-chart-wrap")) return;
  if (PAGE_SPOT.inland) {
    document.querySelector(".tide").hidden = true;
    return;
  }

  try {
    const d = (await getMarine()).hourly;
    drawTide(d.time, d.sea_level_height_msl);
  } catch (err) {
    console.error("Couldn't load tide:", err);
  }
}

function refine(levels, i) {
  const [a, b, c] = [levels[i - 1], levels[i], levels[i + 1]];
  const denom = a - 2 * b + c;
  if (denom === 0) return { shift: 0, h: b };
  const shift = (a - c) / (2 * denom);
  return { shift, h: b - ((a - c) * shift) / 4 };
}

function drawTide(times, levels) {
  const now = Date.now();
  const nowIdx = times.findIndex((t) => new Date(t) > now) - 1;
  if (nowIdx < 1) return;

  const from = Math.max(1, nowIdx - HOURS_BACK);
  const to = Math.min(times.length - 2, nowIdx + HOURS_FWD);

  const W = 300,
    H = 100,
    PAD = 14;
  const span = to - from;

  const win = levels.slice(from, to + 1);
  const lo = Math.min(...win);
  const hi = Math.max(...win);

  const xFor = (hours) => (W * hours) / span;
  const yFor = (h) => H - PAD - ((h - lo) / (hi - lo)) * (H - PAD * 2);
  const pct = (hours) => Math.min(95, Math.max(5, (hours / span) * 100));

  const pts = win.map((h, i) => [xFor(i), yFor(h)]);

  let line = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    line += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }

  document.getElementById("tide-line").setAttribute("d", line);
  document
    .getElementById("tide-fill")
    .setAttribute("d", `${line} L${W},${H} L0,${H} Z`);

  const nowHours = nowIdx - from + (now - new Date(times[nowIdx])) / 3600000;
  const a = levels[nowIdx];
  const b = levels[nowIdx + 1];
  const nowH = a + (b - a) * (nowHours - (nowIdx - from));

  const nowLeft = (nowHours / span) * 100 + "%";
  const nowTop = (yFor(nowH) / H) * 100 + "%";

  const dot = document.getElementById("tide-dot");
  dot.hidden = false;
  dot.style.left = nowLeft;
  dot.style.top = nowTop;

  const nowLabel = document.getElementById("tide-now-label");
  nowLabel.hidden = false;
  nowLabel.style.left = nowLeft;
  nowLabel.style.top = nowTop;

  const marks = [];
  for (let i = from + 1; i < to; i++) {
    const [p, c, n] = [levels[i - 1], levels[i], levels[i + 1]];
    if ((c > p && c >= n) || (c < p && c <= n)) {
      const { shift, h } = refine(levels, i);
      const at = new Date(new Date(times[i]).getTime() + shift * 3600000);
      marks.push({
        hours: i - from + shift,
        high: c > p,
        at: at.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        h: h + CHART_DATUM,
      });
    }
  }

  const row = document.getElementById("tide-labels");
  row.innerHTML = marks
    .map(
      (m) =>
        `<span class="tide-mark" style="left:${pct(m.hours)}%">${m.high ? "High" : "Low"} ${m.at}</span>`,
    )
    .join("");

  const next = marks.find((m) => m.hours > nowHours);
  if (next) {
    const state = next.high ? "Rising" : "Falling";
    document.getElementById("tide-state").textContent = state;
    document.getElementById("tide-next").textContent =
      `${next.high ? "High" : "Low"} ${next.at} ${next.h.toFixed(1)} m`;

    SPOTS[PAGE_SPOT_KEY].tide = state;
    showActivity(localStorage.getItem(ACTIVITY_KEY) || "wing");
  }
}

loadTide();

// wave forecast

async function loadWaves() {
  const row = document.getElementById("wave-days");
  if (!row) return;
  if (PAGE_SPOT.inland) {
    document.querySelector(".site-waves").hidden = true;
    return;
  }

  try {
    const d = (await getMarine()).daily;
    const heights = d.wave_height_max;

    const scaleMax = Math.max(1, ...heights.filter((h) => h != null));

    let best = 0;
    heights.forEach((h, i) => {
      if (h != null && h > (heights[best] ?? -1)) best = i;
    });

    const MIN_H = 10;
    const MAX_H = 56;

    row.innerHTML = d.time
      .map((date, i) => {
        const h = heights[i];
        const period = d.wave_period_max[i];
        const dir = d.wave_direction_dominant[i];

        const name =
          i === 0
            ? "Today"
            : new Date(date).toLocaleDateString("en-GB", { weekday: "short" });

        const barH =
          h == null ? MIN_H : MIN_H + (h / scaleMax) * (MAX_H - MIN_H);

        const classes =
          "wave-day" +
          (i === 0 ? " is-today" : "") +
          (i === best ? " is-best" : "");
        const level = waveLevel(h);

        const arrow =
          dir == null
            ? ""
            : `<svg class="wave-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"
                 style="transform: rotate(${dir + 180}deg)" aria-hidden="true">
                 <path d="M12 20V5" /><path d="m6.2 11 5.8-6 5.8 6" />
               </svg>`;

        return `
          <div class="${classes}" data-level="${level}">
            <span class="wave-day-name">${name}</span>
            <span class="wave-bar-track">
              <span class="wave-bar" style="--h: ${barH.toFixed(1)}px"></span>
            </span>
            <span class="wave-height">${h == null ? "—" : h.toFixed(1)}</span>
            <span class="wave-period">${period == null ? "" : Math.round(period) + " s"}</span>
            ${arrow}
          </div>`;
      })
      .join("");
  } catch (err) {
    console.error("Couldn't load waves:", err);
  }
}

loadWaves();

function waveLevel(m) {
  if (m == null || m < 0.5) return 1;
  if (m < 1) return 2;
  if (m < 1.5) return 3;
  if (m < 2.5) return 4;
  return 5;
}

let DAILY = null;
let MARINE_HOURLY = null;

async function loadMarineHours() {
  if (!document.querySelector(".site-best")) return;
  if (PAGE_SPOT.inland) {
    const hours = 7 * 24;
    MARINE_HOURLY = {
      time: [],
      wave_height: Array(hours).fill(0),
      wave_period: Array(hours).fill(0),
      wave_direction: Array(hours).fill(0),
      sea_level_height_msl: Array(hours).fill(0),
    };
    renderBestWindow();
    return;
  }

  try {
    MARINE_HOURLY = (await getMarine()).hourly;
    renderBestWindow();
  } catch (err) {
    console.error("Couldn't load marine hours:", err);
  }
}

function hourConditions(n) {
  return {
    wind: Math.round(HOURLY.wind_speed_10m[n]),
    gust: Math.round(HOURLY.wind_gusts_10m[n]),
    dir: degreesToCompass(HOURLY.wind_direction_10m[n]),
    wave: MARINE_HOURLY.wave_height[n] ?? 0,
    period: MARINE_HOURLY.wave_period[n] ?? 0,
    swell: degreesToCompass(MARINE_HOURLY.wave_direction[n] ?? 0),
  };
}

function isDaylight(n) {
  const day = Math.floor(n / 24);
  const start = new Date(HOURLY.time[n]).getTime();
  const sunrise = new Date(DAILY.sunrise[day]).getTime();
  const sunset = new Date(DAILY.sunset[day]).getTime();
  const slack = 30 * 60 * 1000;

  return start >= sunrise - slack && start + 3600000 <= sunset + slack;
}

const RANK = { poor: 0, moderate: 1, good: 2 };

function hourScore(activity, c) {
  const kind = ACTIVITIES[activity].verdict(c)[1];
  let tweak = 0;

  if (activity === "wing") tweak = 10 - Math.abs(c.wind - 20);
  if (activity === "kite") tweak = 10 - Math.abs(c.wind - 22);
  if (activity === "surf") tweak = c.wave * 5;
  if (activity === "sup" || activity === "kayak") tweak = 10 - c.wind / 2;

  return { rank: RANK[kind], score: RANK[kind] * 100 + tweak };
}

function findBestWindow(activity) {
  const now = nowIndex(HOURLY);

  const hours = [];
  for (let n = now + 1; n < HOURLY.time.length; n++) {
    if (!isDaylight(n)) continue;
    hours.push({ n, ...hourScore(activity, hourConditions(n)) });
  }
  if (!hours.length) return null;

  const topRank = Math.max(...hours.map((h) => h.rank));
  if (topRank === 0) return null;

  let best = null;
  for (let i = 0; i < hours.length; i++) {
    let sum = 0;
    for (let len = 1; len <= 4; len++) {
      const h = hours[i + len - 1];
      if (!h || h.rank < topRank) break;
      if (len > 1 && h.n !== hours[i + len - 2].n + 1) break;

      sum += h.score;
      if (len >= 2 && (!best || sum > best.sum)) {
        best = { start: hours[i].n, len, sum };
      }
    }
  }
  return best;
}

function lastTurn(levels, times, n) {
  for (let i = n; i >= 1; i--) {
    const [p, c, x] = [levels[i - 1], levels[i], levels[i + 1]];
    if ((c > p && c >= x) || (c < p && c <= x)) {
      const { shift } = refine(levels, i);
      const at = new Date(new Date(times[i]).getTime() + shift * 3600000);
      return {
        high: c > p,
        at: at.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
    }
  }
  return null;
}

let currentBest = null;

function renderBestWindow() {
  if (!document.querySelector(".site-best") || !HOURLY || !MARINE_HOURLY)
    return;

  const activity = localStorage.getItem(ACTIVITY_KEY) || "wing";
  const title = document.getElementById("best-title");
  const stats = document.getElementById("best-stats");
  document.getElementById("best-sport").textContent = SPORT_SHORT[activity];

  const best = findBestWindow(activity);
  currentBest = best;

  if (!best) {
    title.textContent = "Nothing good this week";
    stats.hidden = true;
    return;
  }

  const first = best.start;
  const last = best.start + best.len - 1;
  const startTime = HOURLY.time[first].slice(11, 16);
  const endHour = String(Number(HOURLY.time[last].slice(11, 13)) + 1).padStart(
    2,
    "0",
  );
  const day = Math.floor(first / 24);
  const dayText =
    day === 0
      ? "Today"
      : day === 1
        ? "Tomorrow"
        : new Date(HOURLY.time[first]).toLocaleDateString("en-GB", {
            weekday: "short",
          });

  best.text = `${dayText} ${startTime}–${endHour}:00`;
  title.textContent = best.text;

  const slots = [];
  for (let n = first; n <= last; n++) slots.push(hourConditions(n));
  const mid = slots[Math.floor(slots.length / 2)];
  const avgWind = Math.round(
    slots.reduce((s, c) => s + c.wind, 0) / slots.length,
  );
  const maxGust = Math.max(...slots.map((c) => c.gust));

  document.getElementById("best-wind").textContent = `${avgWind} ${mid.dir}`;
  document.getElementById("best-wind-sub").textContent = `gusts ${maxGust}`;

  const turn = lastTurn(
    MARINE_HOURLY.sea_level_height_msl,
    MARINE_HOURLY.time,
    first,
  );
  if (turn) {
    document.getElementById("best-tide").textContent = turn.high
      ? "Falling"
      : "Rising";
    document.getElementById("best-tide-sub").textContent =
      `from ${turn.at} ${turn.high ? "high" : "low"}`;
  }

  if (PAGE_SPOT.inland) {
    document.getElementById("best-wave").textContent = "Flat";
    document.getElementById("best-wave-sub").textContent = "lake";
    document.getElementById("best-tide").textContent = "–";
    document.getElementById("best-tide-sub").textContent = "no tide";
  } else {
    document.getElementById("best-wave").textContent =
      mid.wave.toFixed(1) + " m";
    document.getElementById("best-wave-sub").textContent =
      `${Math.round(mid.period)} s · ${mid.swell}`;
  }
  `${Math.round(mid.period)} s · ${mid.swell}`;

  stats.hidden = false;
  best.summary = `${PAGE_SPOT_NAME}: best ${SPORT_SHORT[activity]} window ${best.text}. ${avgWind} mph ${mid.dir} gusting ${maxGust}.`;
}

loadMarineHours();

document.getElementById("best-remind")?.addEventListener("click", () => {
  if (!currentBest) return;
  localStorage.setItem("wl-best-reminder", currentBest.text);
  document.getElementById("best-remind").classList.add("is-set");
  document.getElementById("best-remind-text").textContent = "Reminder set";
});

document.getElementById("best-share")?.addEventListener("click", async () => {
  if (!currentBest) return;
  if (navigator.share) {
    navigator.share({
      title: "Wave Link",
      text: currentBest.summary,
      url: location.href,
    });
  } else {
    await navigator.clipboard.writeText(currentBest.summary);
    alert("Copied to clipboard");
  }
});

function milesBetween(lat1, lon1, lat2, lon2) {
  const R = 3959;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function showDistances() {
  document.querySelectorAll(".favourite-tile").forEach((card) => {
    const s = SPOTS[card.dataset.spot];
    const el = card.querySelector(".spot-dist");
    if (s && s.miles != null && el)
      el.textContent = Math.round(s.miles) + " mi";
  });
}

function useNearestSpot() {
  if (FIXED_SPOT || !navigator.geolocation) return;

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;

      let nearest = null;
      let nearestMiles = Infinity;
      for (const [key, s] of Object.entries(SPOTS)) {
        s.miles = milesBetween(latitude, longitude, s.lat, s.lon);
        if (s.miles < nearestMiles) {
          nearest = key;
          nearestMiles = s.miles;
        }
      }

      showDistances();
      localStorage.setItem(NEAREST_KEY, nearest);

      if (nearest === PAGE_SPOT_KEY) return;

      PAGE_SPOT_KEY = nearest;
      PAGE_SPOT = SPOTS[nearest];
      PAGE_SPOT_NAME = PAGE_SPOT.name;

      fillSpotNames();
      loadWind();
      loadHours();
    },
    (err) => {
      console.warn("No location, staying on", PAGE_SPOT_NAME, "-", err.message);
    },
    { maximumAge: 10 * 60 * 1000, timeout: 10000 },
  );
}

useNearestSpot();

let lockedScrollY = 0;

function lockScroll() {
  lockedScrollY = window.scrollY;
  document.body.style.position = "fixed";
  document.body.style.top = `-${lockedScrollY}px`;
  document.body.style.left = "0";
  document.body.style.right = "0";
}

function unlockScroll() {
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.left = "";
  document.body.style.right = "";
  window.scrollTo(0, lockedScrollY);
}

const searchSheet = document.getElementById("search-sheet");
const searchOpenBtn = document.getElementById("search-open");

if (searchSheet && searchOpenBtn) {
  const searchInput = document.getElementById("search-input");
  const searchResults = document.getElementById("search-results");
  const searchEmpty = document.getElementById("search-empty");
  const searchTitle = document.getElementById("search-list-title");
  const searchSports = document.getElementById("search-sports");
  const recentWrap = document.getElementById("search-recent-wrap");
  const recentList = document.getElementById("search-recents");
  const RECENT_KEY = "wl-recent-searches";

  const escapeHtml = (t) =>
    String(t).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );

  function highlight(name, q) {
    const i = name.toLowerCase().indexOf(q);
    if (!q || i < 0) return escapeHtml(name);
    return (
      escapeHtml(name.slice(0, i)) +
      "<mark>" +
      escapeHtml(name.slice(i, i + q.length)) +
      "</mark>" +
      escapeHtml(name.slice(i + q.length))
    );
  }

  function getRecents() {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
    } catch {
      return [];
    }
  }

  function addRecent(key) {
    const list = [key, ...getRecents().filter((k) => k !== key)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  }

  function renderSportChips() {
    const current = localStorage.getItem(ACTIVITY_KEY) || "wing";
    searchSports.innerHTML = Object.keys(ACTIVITIES)
      .map(
        (k) =>
          `<button type="button" data-sport="${k}" aria-pressed="${k === current}">
            <img src="assets/icons/activity/${k}.svg" alt="" width="19" height="19" />
            ${SPORT_SHORT[k] === "SUP" ? "SUP" : k[0].toUpperCase() + k.slice(1)}
          </button>`,
      )
      .join("");
  }

  function renderRecents(q) {
    const recents = getRecents().filter((k) => SPOTS[k]);
    recentWrap.hidden = q !== "" || recents.length === 0;
    recentList.innerHTML = recents
      .map(
        (k) =>
          `<button type="button" data-name="${escapeHtml(SPOTS[k].name)}">${escapeHtml(SPOTS[k].name)}</button>`,
      )
      .join("");
  }

  function renderSearch() {
    const q = searchInput.value.trim().toLowerCase();
    const activity = localStorage.getItem(ACTIVITY_KEY) || "wing";
    const plan = ACTIVITIES[activity];

    let list = Object.entries(SPOTS).filter(
      ([, s]) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.area || "").toLowerCase().includes(q),
    );
    list.sort((a, b) => (a[1].miles ?? 9999) - (b[1].miles ?? 9999));
    if (!q) list = list.slice(0, 6);

    searchResults.innerHTML = list
      .map(([key, s]) => {
        const loaded = typeof s.wind === "number";
        const [vText, vKind] = loaded ? plan.verdict(s) : ["…", "moderate"];
        const sub = [s.area, s.miles != null ? Math.round(s.miles) + " mi" : ""]
          .filter(Boolean)
          .join(" · ");

        const fav = isFav(key);

        return `
          <li class="search-row">
            <a class="search-result" href="site.html?spot=${key}" data-spot="${key}">
              <span class="search-result-text">
                <span class="search-result-top">
                  <span class="search-result-name">${highlight(s.name, q)}</span>
                  <span class="spot-verdict verdict--${vKind}">${vText}</span>
                </span>
                <span class="search-result-sub">${escapeHtml(sub)}</span>
              </span>
              <span class="search-result-wind">
                <span>${s.wind}<small> mph</small></span>
                <small>${s.inland ? s.dir + " · lake" : s.dir + " · " + s.wave + " m"}</small>
              </span>
            </a>
            <button
              type="button"
              class="fav-star"
              data-fav="${key}"
              aria-pressed="${fav}"
              aria-label="${fav ? "Remove" : "Add"} ${escapeHtml(s.name)} ${fav ? "from" : "to"} favourites"
            >${STAR_SVG}</button>
          </li>`;
      })
      .join("");

    searchTitle.textContent = q
      ? `${list.length} ${list.length === 1 ? "spot" : "spots"}`
      : "Near you";
    searchEmpty.hidden = list.length > 0;
    renderRecents(q);
  }

  async function loadMissing() {
    const missing = Object.keys(SPOTS).filter(
      (k) => typeof SPOTS[k].wind !== "number",
    );
    if (!missing.length) return;
    await loadCurrentMany(missing);
    renderSearch();
  }

  function openSearch() {
    searchInput.value = "";
    renderSportChips();
    renderSearch();
    searchSheet.showModal();
    lockScroll();
    searchInput.focus();
    loadMissing();
  }

  searchOpenBtn.addEventListener("click", openSearch);
  document
    .getElementById("search-close")
    .addEventListener("click", () => searchSheet.close());
  searchSheet.addEventListener("close", unlockScroll);
  searchInput.addEventListener("input", renderSearch);

  searchSports.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-sport]");
    if (!btn) return;
    const sport = btn.dataset.sport;
    const radio = document.getElementById(sport);
    if (radio) radio.checked = true;
    showActivity(sport);
    renderSportChips();
    renderSearch();
  });

  recentList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-name]");
    if (!btn) return;
    searchInput.value = btn.dataset.name;
    renderSearch();
  });

  searchResults.addEventListener("click", (e) => {
    const star = e.target.closest("button[data-fav]");
    if (star) {
      const key = star.dataset.fav;
      toggleFav(key);
      renderSearch();
      refreshFavourites();
      searchResults.querySelector(`[data-fav="${key}"]`)?.focus();
      return;
    }

    const link = e.target.closest("a[data-spot]");
    if (link) addRecent(link.dataset.spot);
  });
}

function refreshFavourites() {
  renderFavTiles();
  showActivity(localStorage.getItem(ACTIVITY_KEY) || "wing");
  showDistances();

  const needsData = getFavs().some((k) => typeof SPOTS[k].wind !== "number");
  if (needsData) loadWind();
}

const favToggle = document.getElementById("fav-toggle");
if (favToggle) {
  favToggle.innerHTML = STAR_SVG;

  const updateStar = () => {
    const on = isFav(PAGE_SPOT_KEY);
    favToggle.setAttribute("aria-pressed", on);
    favToggle.setAttribute(
      "aria-label",
      `${on ? "Remove" : "Add"} ${PAGE_SPOT_NAME} ${on ? "from" : "to"} favourites`,
    );
  };

  updateStar();
  favToggle.addEventListener("click", () => {
    toggleFav(PAGE_SPOT_KEY);
    updateStar();
  });
}

function enableSwipeToClose(sheetEl) {
  if (!sheetEl) return;

  const handles = sheetEl.querySelectorAll(
    ".sheet-grabber, .sheet-head, .done-top",
  );

  let startY = 0;
  let dy = 0;
  let startTime = 0;
  let dragging = false;

  function start(e) {
    dragging = true;
    startY = e.clientY;
    dy = 0;
    startTime = Date.now();
    sheetEl.classList.add("is-dragging");
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function move(e) {
    if (!dragging) return;
    dy = Math.max(0, e.clientY - startY);
    sheetEl.style.transform = `translateY(${dy}px)`;
  }

  function end() {
    if (!dragging) return;
    dragging = false;
    sheetEl.classList.remove("is-dragging");

    const speed = dy / (Date.now() - startTime);
    const farEnough = dy > sheetEl.offsetHeight * 0.25;
    const flicked = speed > 0.5 && dy > 30;

    if (farEnough || flicked) {
      sheetEl.style.transform = "translateY(100%)";
      setTimeout(() => sheetEl.close(), 250);
    } else {
      sheetEl.style.transform = "";
    }
  }

  handles.forEach((h) => {
    h.addEventListener("pointerdown", start);
    h.addEventListener("pointermove", move);
    h.addEventListener("pointerup", end);
    h.addEventListener("pointercancel", end);
  });

  sheetEl.addEventListener("close", () => {
    sheetEl.style.transform = "";
  });
}

enableSwipeToClose(document.getElementById("check-in-sheet"));
enableSwipeToClose(document.getElementById("done-sheet"));

const ALERTS_KEY = "wl-fav-alerts";
const favsSheet = document.getElementById("favs-sheet");
const favsEditBtn = document.getElementById("favs-edit");

if (favsSheet && favsEditBtn) {
  const favsList = document.getElementById("favs-list");
  const favsEmpty = document.getElementById("favs-empty");
  const suggWrap = document.getElementById("favs-suggest-wrap");
  const suggRow = document.getElementById("favs-suggest");
  const toast = document.getElementById("favs-toast");
  const toastText = document.getElementById("favs-toast-text");

  let lastRemoved = null;
  let toastTimer = null;

  const ICON_MINUS = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#c9411a"/><path d="M7.5 12h9" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`;
  const ICON_UP = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>`;
  const ICON_DOWN = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`;
  const ICON_PLUS = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c9411a" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`;

  function getAlerts() {
    try {
      return JSON.parse(localStorage.getItem(ALERTS_KEY)) || {};
    } catch {
      return {};
    }
  }

  function saveFavs(keys) {
    localStorage.setItem(FAV_KEY, JSON.stringify(keys));
  }

  function suggestionKeys() {
    const favs = getFavs();
    return Object.keys(SPOTS)
      .filter((k) => !favs.includes(k))
      .sort((a, b) => (SPOTS[a].miles ?? 9999) - (SPOTS[b].miles ?? 9999))
      .slice(0, 2);
  }

  function renderFavsSheet() {
    const favs = getFavs();
    const alerts = getAlerts();
    const activity = localStorage.getItem(ACTIVITY_KEY) || "wing";
    const plan = ACTIVITIES[activity];

    document.getElementById("favs-sport").textContent = SPORT_SHORT[activity];

    favsList.innerHTML = favs
      .map((key, i) => {
        const name = SPOTS[key].name;
        const on = !!alerts[key];
        return `
          <li class="favs-row">
            <button type="button" class="favs-remove" data-key="${key}" data-action="remove"
              aria-label="Remove ${name}">${ICON_MINUS}</button>
            <span class="favs-info">
              <span class="favs-name-row">
                <span class="favs-pos">${i + 1}</span>
                <span class="favs-name">${name}</span>
              </span>
              <button type="button" class="favs-alert" role="switch" aria-checked="${on}"
                data-key="${key}" data-action="alert">
                <span class="favs-track"><span class="favs-knob"></span></span>
                Alert me when it’s good
              </button>
            </span>
            <span class="favs-move">
              <button type="button" data-key="${key}" data-action="up"
                aria-label="Move ${name} up" ${i === 0 ? "disabled" : ""}>${ICON_UP}</button>
              <button type="button" data-key="${key}" data-action="down"
                aria-label="Move ${name} down" ${i === favs.length - 1 ? "disabled" : ""}>${ICON_DOWN}</button>
            </span>
          </li>`;
      })
      .join("");

    favsEmpty.hidden = favs.length > 0;

    const sugg = suggestionKeys();
    suggWrap.hidden = sugg.length === 0;
    suggRow.innerHTML = sugg
      .map((key) => {
        const s = SPOTS[key];
        const miles = s.miles != null ? Math.round(s.miles) + " mi" : "";
        const verdict =
          typeof s.wind === "number" ? plan.verdict(s)[0].trim() : "";
        const sub = [miles, verdict].filter(Boolean).join(" · ");
        return `
          <button type="button" data-add="${key}" aria-label="Add ${s.name} to favourites">
            <span class="favs-sugg-text">
              <span class="favs-sugg-name">${s.name}</span>
              <span class="favs-sugg-sub">${sub || "Tap to add"}</span>
            </span>
            ${ICON_PLUS}
          </button>`;
      })
      .join("");
  }

  function refocus(key, action) {
    const el = favsList.querySelector(
      `[data-key="${key}"][data-action="${action}"]`,
    );
    if (el && !el.disabled) el.focus();
  }

  function showToast(text) {
    toastText.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 5000);
  }

  function hideToast() {
    toast.hidden = true;
    lastRemoved = null;
  }

  async function loadSuggestionData() {
    const missing = suggestionKeys().filter(
      (k) => typeof SPOTS[k].wind !== "number",
    );
    if (!missing.length) return;
    await loadCurrentMany(missing);
    if (favsSheet.open) renderFavsSheet();
  }

  function openFavs() {
    hideToast();
    renderFavsSheet();
    favsSheet.showModal();
    lockScroll();
    loadSuggestionData();
  }

  function closeFavs() {
    favsSheet.close();
  }

  favsEditBtn.addEventListener("click", openFavs);
  document.getElementById("favs-back").addEventListener("click", closeFavs);
  document.getElementById("favs-done").addEventListener("click", closeFavs);

  favsSheet.addEventListener("close", () => {
    hideToast();
    unlockScroll();
    refreshFavourites();
  });

  favsList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const key = btn.dataset.key;
    const action = btn.dataset.action;
    const favs = getFavs().slice();
    const i = favs.indexOf(key);
    if (i < 0) return;

    if (action === "alert") {
      const alerts = getAlerts();
      alerts[key] = !alerts[key];
      localStorage.setItem(ALERTS_KEY, JSON.stringify(alerts));
      renderFavsSheet();
      refocus(key, "alert");
      return;
    }

    if (action === "up" || action === "down") {
      const j = action === "up" ? i - 1 : i + 1;
      if (j < 0 || j >= favs.length) return;
      [favs[i], favs[j]] = [favs[j], favs[i]];
      saveFavs(favs);
      renderFavsSheet();
      refocus(key, action);
      return;
    }

    if (action === "remove") {
      favs.splice(i, 1);
      saveFavs(favs);
      lastRemoved = { key, index: i };
      renderFavsSheet();
      showToast(`${SPOTS[key].name} removed`);
    }
  });

  document.getElementById("favs-undo").addEventListener("click", () => {
    if (!lastRemoved) return;
    const favs = getFavs().slice();
    favs.splice(lastRemoved.index, 0, lastRemoved.key);
    saveFavs(favs);
    hideToast();
    renderFavsSheet();
  });

  suggRow.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-add]");
    if (!btn) return;
    saveFavs([...getFavs(), btn.dataset.add]);
    hideToast();
    renderFavsSheet();
    loadSuggestionData();
  });

  document.getElementById("favs-add").addEventListener("click", () => {
    closeFavs();
    document.getElementById("search-open")?.click();
  });
}

const directionsLink = document.getElementById("site-directions");

if (directionsLink) {
  const spot = PAGE_SPOT;
  const where = spot.park
    ? `${spot.park.lat},${spot.park.lon}`
    : encodeURIComponent(spot.go || `${spot.name} car park`);

  const googleWeb = `https://www.google.com/maps/dir/?api=1&destination=${where}`;
  const googleApp = `comgooglemaps://?daddr=${where}&directionsmode=driving`;
  const appleMaps = `https://maps.apple.com/?daddr=${where}&q=${encodeURIComponent(spot.name)}`;

  const isIOS =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  directionsLink.href = googleWeb;

  if (isIOS) {
    directionsLink.addEventListener("click", (e) => {
      e.preventDefault();

      let opened = false;
      const onHide = () => {
        if (document.hidden) opened = true;
      };
      document.addEventListener("visibilitychange", onHide);

      window.location.href = googleApp;

      setTimeout(() => {
        document.removeEventListener("visibilitychange", onHide);
        if (!opened && !document.hidden) window.location.href = appleMaps;
      }, 1200);
    });
  }

  directionsLink.setAttribute("aria-label", `Directions to ${spot.name}`);

  const text = document.getElementById("site-directions-text");
  if (text) text.textContent = `Directions to ${spot.name}`;
}

if ("serviceWorker" in navigator && location.hostname.endsWith("github.io")) {
  navigator.serviceWorker.register("service-worker.js");
}
