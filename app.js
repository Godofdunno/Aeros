const $ = (id) => document.getElementById(id);

const QUICK_CITIES = [
  { name: "Haldwani", country: "India", lat: 29.2183, lon: 79.513 },
  { name: "New Delhi", country: "India", lat: 28.6139, lon: 77.209 },
  { name: "Mumbai", country: "India", lat: 19.076, lon: 72.8777 },
  { name: "Bengaluru", country: "India", lat: 12.9716, lon: 77.5946 },
  { name: "Tokyo", country: "Japan", lat: 35.6762, lon: 139.6503 },
  { name: "London", country: "United Kingdom", lat: 51.5072, lon: -0.1276 }
];

const FALLBACK_DATA = {
  city: { name: "Haldwani", country: "India", lat: 29.2183, lon: 79.513 },
  weather: {
    current: {
      temperature_2m: 19.4,
      apparent_temperature: 18.8,
      relative_humidity_2m: 58,
      wind_speed_10m: 9.2,
      surface_pressure: 1016,
      weather_code: 2,
      uv_index: 4.2
    },
    hourly: {
      time: Array.from({ length: 24 }, (_, i) => `2026-12-23T${String(i).padStart(2, "0")}:00`),
      temperature_2m: [13,12,12,11,11,12,14,16,18,19,21,22,22,21,20,19,17,16,15,14,14,13,13,12],
      precipitation_probability: [5,5,5,10,10,10,5,5,10,15,15,10,10,5,5,10,15,20,15,10,5,5,5,5]
    },
    daily: {
      time: ["2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"],
      weather_code: [2, 1, 0, 3, 61],
      temperature_2m_max: [22.4, 23.1, 22.8, 20.5, 18.9],
      temperature_2m_min: [9.8, 10.2, 9.5, 10.8, 11.2],
      precipitation_probability_max: [15, 5, 0, 25, 65],
      sunrise: ["2026-12-23T07:03", "2026-12-24T07:04", "2026-12-25T07:04", "2026-12-26T07:05", "2026-12-27T07:05"],
      sunset: ["2026-12-23T17:21", "2026-12-24T17:22", "2026-12-25T17:22", "2026-12-26T17:23", "2026-12-27T17:23"],
      uv_index_max: [4.8, 5.1, 5.2, 3.6, 2.4]
    }
  },
  aqi: {
    current: {
      us_aqi: 78,
      pm2_5: 24.8,
      pm10: 46.2,
      nitrogen_dioxide: 14.1,
      ozone: 52.0
    }
  }
};

const WEATHER_CODES = {
  0: ["Clear Sky", "☀️"],
  1: ["Mostly Clear", "🌤️"],
  2: ["Partly Cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Foggy", "🌫️"],
  48: ["Rime Fog", "🌫️"],
  51: ["Light Drizzle", "🌦️"],
  53: ["Drizzle", "🌦️"],
  55: ["Dense Drizzle", "🌧️"],
  61: ["Light Rain", "🌧️"],
  63: ["Moderate Rain", "🌧️"],
  65: ["Heavy Rain", "⛈️"],
  71: ["Light Snow", "❄️"],
  73: ["Snow", "❄️"],
  75: ["Heavy Snow", "❄️"],
  80: ["Rain Showers", "🌦️"],
  81: ["Heavy Showers", "🌧️"],
  95: ["Thunderstorm", "⛈️"]
};

let unit = "C";
let currentData = null;
let compareData = null;
let recentCities = [];

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage restrictions
  }
}

function fmtTemp(c) {
  if (c == null || Number.isNaN(c)) return "--°";
  const val = unit === "C" ? c : (c * 9) / 5 + 32;
  return `${Math.round(val)}°`;
}

function getWeatherInfo(code) {
  return WEATHER_CODES[code] || ["Cloudy", "☁️"];
}

function getAqiInfo(aqi) {
  if (aqi <= 50) return { label: "Good", color: "var(--good)", desc: "Clean air. Ideal for outdoor workouts and open windows." };
  if (aqi <= 100) return { label: "Moderate", color: "var(--mod)", desc: "Acceptable air quality; sensitive individuals should watch prolonged exertion." };
  if (aqi <= 150) return { label: "Sensitive Groups", color: "var(--sens)", desc: "Limit intense outdoor activity if you have asthma or respiratory sensitivity." };
  if (aqi <= 200) return { label: "Unhealthy", color: "var(--unhealthy)", desc: "Everyone may feel effects. Consider an N95 mask outdoors and keep windows shut." };
  if (aqi <= 300) return { label: "Very Unhealthy", color: "var(--very-unhealthy)", desc: "Health alert: avoid outdoor exercise and run an air purifier indoors." };
  return { label: "Hazardous", color: "var(--hazard)", desc: "Emergency conditions: stay indoors and avoid all outdoor physical activity." };
}

function getUvInfo(uv) {
  if (uv < 3) return { label: "Low", color: "var(--good)" };
  if (uv < 6) return { label: "Moderate", color: "var(--mod)" };
  if (uv < 8) return { label: "High", color: "var(--sens)" };
  if (uv < 11) return { label: "Very High", color: "var(--unhealthy)" };
  return { label: "Extreme", color: "var(--very-unhealthy)" };
}

function showBanner(msg, isError = false) {
  $("statusText").textContent = msg;
  $("statusBanner").className = "status-banner show" + (isError ? " error" : "");
}

function hideBanner() {
  $("statusBanner").className = "status-banner";
}

async function geocodeCity(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Geocoding failed");
  const data = await res.json();
  if (!data.results || !data.results.length) {
    throw new Error(`Could not find "${query}". Try another city name.`);
  }
  const r = data.results[0];
  return {
    name: r.name,
    country: r.country || r.admin1 || "",
    lat: r.latitude,
    lon: r.longitude
  };
}

async function fetchBundle(city) {
  const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,surface_pressure,weather_code,uv_index&hourly=temperature_2m,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=5`;
  const aUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${city.lat}&longitude=${city.lon}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone&timezone=auto`;

  const [wRes, aRes] = await Promise.all([fetch(wUrl), fetch(aUrl)]);
  if (!wRes.ok || !aRes.ok) throw new Error("Weather service unavailable");
  const [weather, aqi] = await Promise.all([wRes.json(), aRes.json()]);
  return { city, weather, aqi };
}

function saveRecent(city) {
  recentCities = [city, ...recentCities.filter((c) => c.name.toLowerCase() !== city.name.toLowerCase())].slice(0, 5);
  writeStore("aeros_recent", recentCities);
  renderChips();
}

function renderChips() {
  const container = $("quickChips");
  const combined = [...recentCities];
  for (const q of QUICK_CITIES) {
    if (!combined.some((c) => c.name.toLowerCase() === q.name.toLowerCase())) {
      combined.push(q);
    }
  }
  const activeName = currentData ? currentData.city.name.toLowerCase() : "";
  container.innerHTML = `<span class="chip-label">Cities:</span>`;
  combined.slice(0, 8).forEach((city) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip" + (city.name.toLowerCase() === activeName ? " selected" : "");
    btn.textContent = city.name;
    btn.addEventListener("click", () => loadCity(city));
    container.appendChild(btn);
  });
}

function formatClock(isoStr) {
  if (!isoStr || !isoStr.includes("T")) return "--:--";
  const [hStr, mStr] = isoStr.split("T")[1].split(":");
  const h = parseInt(hStr, 10);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${mStr} ${suffix}`;
}

function showWeather(bundle) {
  currentData = bundle;
  const { city, weather, aqi } = bundle;
  const cur = weather.current;
  const daily = weather.daily;
  const aq = aqi.current || {};
  const [condLabel, icon] = getWeatherInfo(cur.weather_code);

  $("cityName").textContent = city.name;
  $("cityMeta").textContent = `${city.country ? city.country + " · " : ""}${city.lat.toFixed(2)}°, ${city.lon.toFixed(2)}°`;
  $("updatedAt").textContent = `Updated ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;

  $("weatherIcon").textContent = icon;
  $("tempMain").textContent = fmtTemp(cur.temperature_2m);
  $("conditionText").textContent = condLabel;
  $("feelsText").textContent = `Feels like ${fmtTemp(cur.apparent_temperature)}`;

  $("humidityVal").textContent = `${Math.round(cur.relative_humidity_2m)}%`;
  $("windVal").textContent = `${Math.round(cur.wind_speed_10m)} km/h`;
  $("rainVal").textContent = `${daily.precipitation_probability_max[0] ?? 0}%`;
  $("pressureVal").textContent = `${Math.round(cur.surface_pressure)} hPa`;

  // AQI ring
  const aqiVal = Math.round(aq.us_aqi ?? 0);
  const aqiInfo = getAqiInfo(aqiVal);
  $("aqiNum").textContent = aqiVal;
  $("aqiBadge").textContent = aqiInfo.label;
  $("aqiBadge").style.background = aqiInfo.color;
  $("aqiDesc").textContent = aqiInfo.desc;

  const arc = $("aqiArc");
  const pct = Math.min(aqiVal / 300, 1);
  arc.style.stroke = aqiInfo.color;
  arc.style.strokeDashoffset = String(264 - 264 * pct);

  $("pm25Val").textContent = `${(aq.pm2_5 ?? 0).toFixed(1)} µg/m³`;
  $("pm10Val").textContent = `${(aq.pm10 ?? 0).toFixed(1)} µg/m³`;
  $("no2Val").textContent = `${(aq.nitrogen_dioxide ?? 0).toFixed(1)} µg/m³`;
  $("o3Val").textContent = `${(aq.ozone ?? 0).toFixed(1)} µg/m³`;

  // Sun & UV
  const sunriseIso = daily.sunrise[0];
  const sunsetIso = daily.sunset[0];
  $("sunriseVal").textContent = formatClock(sunriseIso);
  $("sunsetVal").textContent = formatClock(sunsetIso);

  const sr = new Date(sunriseIso);
  const ss = new Date(sunsetIso);
  const now = new Date();
  const totalMs = Math.max(ss - sr, 1);
  const daylightHrs = Math.floor(totalMs / 3600000);
  const daylightMins = Math.round((totalMs % 3600000) / 60000);
  $("daylightLabel").textContent = `${daylightHrs}h ${daylightMins}m daylight`;

  const sunPct = Math.max(0, Math.min(100, ((now - sr) / totalMs) * 100));
  $("sunProgress").style.width = `${sunPct}%`;

  const curUv = Number(cur.uv_index ?? 0);
  const maxUv = Number(daily.uv_index_max[0] ?? curUv);
  const uvInfo = getUvInfo(Math.max(curUv, maxUv));
  $("uvVal").textContent = `${curUv.toFixed(1)} / ${maxUv.toFixed(1)}`;
  $("uvBadge").textContent = uvInfo.label;
  $("uvBadge").style.background = uvInfo.color;

  renderTips(cur.temperature_2m, daily.precipitation_probability_max[0] ?? 0, aqiVal, maxUv);
  drawHourly(weather.hourly);
  drawForecast(daily);
  renderChips();

  if (compareData) renderCompare();
}

function renderTips(tempC, rainProb, aqiVal, maxUv) {
  const tips = [];

  if (aqiVal <= 50) {
    tips.push({ icon: "🏃", title: "Outdoor Activity", text: "Air is fresh—great time for a run, walk, or cycling." });
  } else if (aqiVal <= 100) {
    tips.push({ icon: "🚶", title: "Outdoor Activity", text: "Fine for most people; take it easy if you're sensitive to dust." });
  } else {
    tips.push({ icon: "😷", title: "Air Protection", text: "Wear an N95 mask outside and keep indoor air filtered." });
  }

  if (tempC < 12) {
    tips.push({ icon: "🧥", title: "What to Wear", text: "Chilly outside—layer up with a warm jacket or sweater." });
  } else if (tempC < 24) {
    tips.push({ icon: "👕", title: "What to Wear", text: "Comfortable weather—a light shirt or thin layer works well." });
  } else {
    tips.push({ icon: "🩳", title: "Stay Cool", text: "Warm conditions—wear breathable fabrics and stay hydrated." });
  }

  if (rainProb >= 40) {
    tips.push({ icon: "☂️", title: "Rain Watch", text: `${rainProb}% chance of rain today—carry an umbrella.` });
  } else {
    tips.push({ icon: "🌤️", title: "Dry Skies", text: `Low rain chance (${rainProb}%)—no umbrella needed.` });
  }

  if (maxUv >= 6) {
    tips.push({ icon: "🧴", title: "Sun Protection", text: `Peak UV hits ${maxUv.toFixed(1)}—use SPF 30+ sunscreen and sunglasses.` });
  } else {
    tips.push({ icon: "🕶️", title: "UV Exposure", text: `Moderate/low peak UV (${maxUv.toFixed(1)})—standard daylight comfort.` });
  }

  $("tipsList").innerHTML = tips
    .map(
      (t) => `
    <div class="tip">
      <div class="tip-icon">${t.icon}</div>
      <div>
        <h4>${t.title}</h4>
        <p>${t.text}</p>
      </div>
    </div>`
    )
    .join("");
}

function drawHourly(hourly) {
  const svg = $("hourlySvg");
  const nowHour = new Date().getHours();
  let startIdx = hourly.time.findIndex((t) => parseInt(t.split("T")[1], 10) >= nowHour);
  if (startIdx < 0 || startIdx + 12 > hourly.time.length) startIdx = 0;

  const sliceTimes = hourly.time.slice(startIdx, startIdx + 12);
  const sliceTemps = hourly.temperature_2m.slice(startIdx, startIdx + 12);
  const sliceRain = hourly.precipitation_probability.slice(startIdx, startIdx + 12);

  const minT = Math.min(...sliceTemps);
  const maxT = Math.max(...sliceTemps);
  const span = Math.max(maxT - minT, 4);

  const padX = 34;
  const topY = 38;
  const botY = 132;
  const stepX = (720 - padX * 2) / (sliceTemps.length - 1);

  const pts = sliceTemps.map((t, i) => {
    const x = padX + i * stepX;
    const y = botY - ((t - minT) / span) * (botY - topY);
    return { x, y, t, time: sliceTimes[i], rain: sliceRain[i] ?? 0 };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${botY + 14} L ${pts[0].x.toFixed(1)} ${botY + 14} Z`;

  const dotsAndLabels = pts
    .map((p) => {
      const hr = parseInt(p.time.split("T")[1], 10);
      const lbl = hr === 0 ? "12a" : hr < 12 ? `${hr}a` : hr === 12 ? "12p" : `${hr - 12}p`;
      return `
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="var(--accent)" stroke="var(--surface)" stroke-width="2" />
        <text x="${p.x.toFixed(1)}" y="${(p.y - 11).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">${fmtTemp(p.t)}</text>
        <text x="${p.x.toFixed(1)}" y="164" text-anchor="middle" font-size="11" fill="var(--muted)">${lbl}</text>
        <text x="${p.x.toFixed(1)}" y="180" text-anchor="middle" font-size="10" fill="var(--accent)">${p.rain > 0 ? p.rain + "%" : ""}</text>
      `;
    })
    .join("");

  svg.innerHTML = `
    <defs>
      <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.28" />
        <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.01" />
      </linearGradient>
    </defs>
    <path d="${areaPath}" fill="url(#tempGrad)" />
    <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    ${dotsAndLabels}
  `;
}

function drawForecast(daily) {
  const grid = $("forecastGrid");
  grid.innerHTML = daily.time
    .map((dateStr, i) => {
      const d = new Date(dateStr + "T12:00:00");
      const label = i === 0 ? "Today" : d.toLocaleDateString([], { weekday: "short" });
      const [, icon] = getWeatherInfo(daily.weather_code[i]);
      const hi = fmtTemp(daily.temperature_2m_max[i]);
      const lo = fmtTemp(daily.temperature_2m_min[i]);
      const rain = daily.precipitation_probability_max[i] ?? 0;
      return `
        <div class="day-card">
          <div class="day-name">${label}</div>
          <div class="day-icon">${icon}</div>
          <div class="day-temps">${hi}<span>${lo}</span></div>
          <div class="day-rain">💧 ${rain}%</div>
        </div>
      `;
    })
    .join("");
}

function renderCompare() {
  if (!currentData || !compareData) return;
  const a = currentData;
  const b = compareData;

  const tA = a.weather.current.temperature_2m;
  const tB = b.weather.current.temperature_2m;
  const tDiff = unit === "C" ? tA - tB : ((tA - tB) * 9) / 5;

  const aqiA = Math.round(a.aqi.current?.us_aqi ?? 0);
  const aqiB = Math.round(b.aqi.current?.us_aqi ?? 0);
  const aqiDiff = aqiA - aqiB;

  const rainA = a.weather.daily.precipitation_probability_max[0] ?? 0;
  const rainB = b.weather.daily.precipitation_probability_max[0] ?? 0;

  const uvA = Number(a.weather.daily.uv_index_max[0] ?? 0);
  const uvB = Number(b.weather.daily.uv_index_max[0] ?? 0);

  const aqiDeltaClass = aqiDiff < 0 ? "delta-better" : aqiDiff > 0 ? "delta-worse" : "";
  const aqiDeltaText = aqiDiff === 0 ? "Same" : aqiDiff < 0 ? `${Math.abs(aqiDiff)} cleaner` : `${aqiDiff} higher`;

  $("compareBody").innerHTML = `
    <table class="compare-table">
      <thead>
        <tr>
          <th>Metric</th>
          <th>${a.city.name}</th>
          <th>${b.city.name}</th>
          <th>Difference (${a.city.name})</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Temperature</td>
          <td><strong>${fmtTemp(tA)}</strong></td>
          <td><strong>${fmtTemp(tB)}</strong></td>
          <td><span class="delta-pill">${tDiff > 0 ? "+" : ""}${Math.round(tDiff)}°${unit}</span></td>
        </tr>
        <tr>
          <td>US AQI</td>
          <td><strong>${aqiA}</strong> (${getAqiInfo(aqiA).label})</td>
          <td><strong>${aqiB}</strong> (${getAqiInfo(aqiB).label})</td>
          <td><span class="delta-pill ${aqiDeltaClass}">${aqiDeltaText}</span></td>
        </tr>
        <tr>
          <td>Humidity</td>
          <td>${Math.round(a.weather.current.relative_humidity_2m)}%</td>
          <td>${Math.round(b.weather.current.relative_humidity_2m)}%</td>
          <td><span class="delta-pill">${Math.round(a.weather.current.relative_humidity_2m - b.weather.current.relative_humidity_2m)}%</span></td>
        </tr>
        <tr>
          <td>Rain Chance</td>
          <td>${rainA}%</td>
          <td>${rainB}%</td>
          <td><span class="delta-pill">${rainA - rainB > 0 ? "+" : ""}${rainA - rainB}%</span></td>
        </tr>
        <tr>
          <td>Peak UV Index</td>
          <td>${uvA.toFixed(1)}</td>
          <td>${uvB.toFixed(1)}</td>
          <td><span class="delta-pill">${(uvA - uvB) > 0 ? "+" : ""}${(uvA - uvB).toFixed(1)}</span></td>
        </tr>
      </tbody>
    </table>
  `;
}

async function loadCity(city) {
  hideBanner();
  $("cityMeta").textContent = "Loading live weather & air quality...";
  try {
    const bundle = await fetchBundle(city);
    saveRecent(city);
    showWeather(bundle);
  } catch (err) {
    if (!currentData) {
      showWeather(FALLBACK_DATA);
      showBanner("Live API couldn't be reached right now — showing sample Haldwani data.", true);
    } else {
      showBanner(err.message || "Could not load city data.", true);
    }
  }
}

async function handleSearch(e) {
  e.preventDefault();
  const q = $("cityInput").value.trim();
  if (!q) return;
  hideBanner();
  try {
    const city = await geocodeCity(q);
    $("cityInput").value = "";
    await loadCity(city);
  } catch (err) {
    showBanner(err.message, true);
  }
}

async function handleCompare(e) {
  e.preventDefault();
  const q = $("compareInput").value.trim();
  if (!q) return;
  $("compareBody").textContent = `Fetching ${q}...`;
  try {
    const city = await geocodeCity(q);
    compareData = await fetchBundle(city);
    $("compareInput").value = "";
    renderCompare();
  } catch (err) {
    $("compareBody").textContent = err.message || "Could not compare that city.";
  }
}

function useMyLocation() {
  if (!navigator.geolocation) {
    showBanner("Geolocation isn't supported by your browser.", true);
    return;
  }
  showBanner("Getting your location...");
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      await loadCity({ name: "Your Location", country: "GPS", lat, lon });
    },
    () => {
      showBanner("Location permission denied. Search any city above instead.", true);
    },
    { timeout: 8000 }
  );
}

function applyTheme(dark) {
  document.body.classList.toggle("dark", dark);
  $("themeToggle").textContent = dark ? "☀️ Light" : "🌙 Dark";
  writeStore("aeros_dark", dark);
}

function init() {
  recentCities = readStore("aeros_recent", []);
  unit = readStore("aeros_unit", "C");
  const savedDark = readStore("aeros_dark", false);
  applyTheme(savedDark);

  $("searchForm").addEventListener("submit", handleSearch);
  $("compareForm").addEventListener("submit", handleCompare);
  $("dismissBanner").addEventListener("click", hideBanner);
  $("gpsBtn").addEventListener("click", useMyLocation);

  $("compareToggle").addEventListener("click", () => {
    const panel = $("comparePanel");
    const isOpen = panel.classList.toggle("open");
    $("compareToggle").classList.toggle("active", isOpen);
    if (isOpen && !compareData && currentData) {
      const defaultSecond = QUICK_CITIES.find((c) => c.name.toLowerCase() !== currentData.city.name.toLowerCase()) || QUICK_CITIES[1];
      $("compareBody").textContent = `Loading ${defaultSecond.name} for comparison...`;
      fetchBundle(defaultSecond)
        .then((b) => {
          compareData = b;
          renderCompare();
        })
        .catch(() => {
          $("compareBody").textContent = "Search a second city above to compare side by side.";
        });
    }
  });

  $("closeCompare").addEventListener("click", () => {
    $("comparePanel").classList.remove("open");
    $("compareToggle").classList.remove("active");
  });

  $("unitToggle").addEventListener("click", () => {
    unit = unit === "C" ? "F" : "C";
    writeStore("aeros_unit", unit);
    if (currentData) showWeather(currentData);
  });

  $("themeToggle").addEventListener("click", () => {
    applyTheme(!document.body.classList.contains("dark"));
  });

  const initialCity = recentCities[0] || QUICK_CITIES[0];
  loadCity(initialCity);
}

init();
