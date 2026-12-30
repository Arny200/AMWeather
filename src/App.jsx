import React, { useState, useEffect } from 'react';
import {
  Plane, Search, MapPin, Droplets, Gauge, CloudRain, Wind,
  Settings, X, Sun, Moon, Navigation, Compass, Sunrise, Sunset, Radio, CloudSun, ExternalLink, User, Bike, Thermometer
} from 'lucide-react';

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [useKnots, setUseKnots] = useState(true);
  const [showMetar, setShowMetar] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsClosing, setSettingsClosing] = useState(false);

  const [query, setQuery] = useState('');
  const [location, setLocation] = useState({ name: 'Cork / EICK', lat: 51.8413, lon: -8.4911, country: 'Ireland' });
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeStr, setTimeStr] = useState('');

  const openSettingsDrawer = () => {
    setSettingsClosing(false);
    setSettingsOpen(true);
  };

  const closeSettingsDrawer = () => {
    if (settingsClosing) return;
    setSettingsClosing(true);
    setTimeout(() => {
      setSettingsOpen(false);
      setSettingsClosing(false);
    }, 360);
  };

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.remove('light-theme');
    } else {
      root.classList.add('light-theme');
    }
  }, [darkMode]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('en-GB', { hour12: false }));
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // Smooth momentum scrolling for mouse wheel on desktop
  useEffect(() => {
    let targetScrollY = window.scrollY;
    let currentScrollY = window.scrollY;
    let rafId = null;
    let isAnimating = false;

    const ease = 0.085;

    const animateScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      targetScrollY = Math.max(0, Math.min(targetScrollY, maxScroll));
      currentScrollY += (targetScrollY - currentScrollY) * ease;

      if (Math.abs(targetScrollY - currentScrollY) < 0.5) {
        currentScrollY = targetScrollY;
        window.scrollTo(0, currentScrollY);
        isAnimating = false;
        rafId = null;
        return;
      }

      window.scrollTo(0, currentScrollY);
      rafId = requestAnimationFrame(animateScroll);
    };

    const onWheel = (e) => {
      if (settingsOpen) return;
      if (e.ctrlKey || e.metaKey) return;
      const horizontalStrip = e.target.closest('.overflow-x-auto');
      if (horizontalStrip && horizontalStrip.scrollWidth > horizontalStrip.clientWidth && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        return;
      }

      e.preventDefault();
      if (!isAnimating) {
        currentScrollY = window.scrollY;
        targetScrollY = window.scrollY;
        isAnimating = true;
      }
      targetScrollY += e.deltaY * 1.15;
      if (!rafId) {
        rafId = requestAnimationFrame(animateScroll);
      }
    };

    const onScrollSync = () => {
      if (!isAnimating) {
        currentScrollY = window.scrollY;
        targetScrollY = window.scrollY;
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onScrollSync, { passive: true });

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScrollSync);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [settingsOpen]);

  useEffect(() => {
    async function fetchWeather() {
      setLoading(true);
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,precipitation&hourly=temperature_2m,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation_probability,precipitation,is_day&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min&timezone=auto`
        );
        const data = await res.json();
        setWeather(data);
      } catch (err) {
        console.error('Weather telemetry error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchWeather();
  }, [location]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`
      );
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        const place = data.results[0];
        setLocation({
          name: place.name,
          lat: place.latitude,
          lon: place.longitude,
          country: place.country || ''
        });
        setQuery('');
      }
    } catch (err) {
      console.error('Geocoding error:', err);
    }
  };

  const getConditionText = (code) => {
    if (code === 0) return 'Clear Sky (CAVOK)';
    if ([1, 2, 3].includes(code)) return 'Scattered Clouds';
    if ([45, 48].includes(code)) return 'Fog / Low Visibility';
    if ([51, 53, 55, 61, 63, 65].includes(code)) return 'Light Drizzle / Rain';
    if ([71, 73, 75].includes(code)) return 'Snowfall';
    if ([80, 81, 82].includes(code)) return 'Passing Showers';
    if ([95, 96, 99].includes(code)) return 'Thunderstorm (CB)';
    return 'Partly Cloudy';
  };

  const getCardinalDirection = (deg) => {
    if (deg == null) return '--';
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return dirs[Math.round(deg / 22.5) % 16];
  };

  const moonData = React.useMemo(() => {
    const now = new Date();
    const refDate = new Date(2000, 0, 6);
    const diffDays = (now - refDate) / (1000 * 60 * 60 * 24);
    const lunarCycle = 29.53058770576;
    const phase = (diffDays % lunarCycle) / lunarCycle;
    const ageDays = phase * lunarCycle;

    let name = 'New Moon';
    if (ageDays < 1.84) name = 'New Moon';
    else if (ageDays < 5.53) name = 'Waxing Crescent';
    else if (ageDays < 9.23) name = 'First Quarter';
    else if (ageDays < 12.92) name = 'Waxing Gibbous';
    else if (ageDays < 16.61) name = 'Full Moon';
    else if (ageDays < 20.30) name = 'Waning Gibbous';
    else if (ageDays < 23.99) name = 'Last Quarter';
    else if (ageDays < 27.68) name = 'Waning Crescent';

    const illumination = Math.round((1 - Math.cos(phase * 2 * Math.PI)) / 2 * 100);

    return {
      name,
      phase,
      illumination,
      ageDays: ageDays.toFixed(1)
    };
  }, []);

  const current = weather?.current;

  const currentHourIndex = React.useMemo(() => {
    if (!weather?.hourly?.time || !current?.time) return 0;
    const currentPrefix = current.time.slice(0, 13);
    const idx = weather.hourly.time.findIndex((t) => t.startsWith(currentPrefix));
    return idx >= 0 ? idx : 0;
  }, [weather, current]);

  const visibilityKm = weather?.hourly?.visibility?.[currentHourIndex]
    ? (weather.hourly.visibility[currentHourIndex] / 1000).toFixed(1)
    : '10.0';
  const flightCategory = Number(visibilityKm) >= 8 ? 'VFR' : Number(visibilityKm) >= 5 ? 'MVFR' : 'IFR';

  const bikingScore = React.useMemo(() => {
    if (!current) return 70;
    let score = 100;
    const temp = current.temperature_2m;
    const windKmh = current.wind_speed_10m || 0;
    const precip = current.precipitation || 0;
    const weatherCode = current.weather_code || 0;

    if (temp < 10) score -= (10 - temp) * 3;
    if (temp > 26) score -= (temp - 26) * 4;
    if (temp < 2 || temp > 35) score -= 30;

    if (windKmh > 12) {
      score -= (windKmh - 12) * 2.5;
    }

    if (precip > 0) {
      score -= precip * 50;
    }
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(weatherCode)) {
      score -= 35;
    }

    return Math.max(5, Math.min(100, Math.round(score)));
  }, [current]);

  const formatWind = (kmh) => {
    if (kmh == null) return '--';
    return useKnots ? `${Math.round(kmh * 0.539957)} kt` : `${Math.round(kmh)} km/h`;
  };

  const formatWindValueOnly = (kmh) => {
    if (kmh == null) return '--';
    return useKnots ? Math.round(kmh * 0.539957) : Math.round(kmh);
  };

  const hourlyForecast = React.useMemo(() => {
    if (!weather?.hourly) return [];
    return Array.from({ length: 12 }, (_, i) => {
      const idx = currentHourIndex + i;
      const fullTimeStr = weather.hourly.time[idx] || '';
      return {
        time: fullTimeStr.split('T')[1] || '--:--',
        dateStr: fullTimeStr.split('T')[0],
        temp: weather.hourly.temperature_2m[idx],
        rainProb: weather.hourly.precipitation_probability?.[idx] ?? 0,
        rainMm: weather.hourly.precipitation?.[idx] ?? 0,
        windSpeedKmh: weather.hourly.wind_speed_10m?.[idx] ?? 0,
        windDir: weather.hourly.wind_direction_10m?.[idx] ?? 0,
        windGustsKmh: weather.hourly.wind_gusts_10m?.[idx] ?? 0,
        isDay: weather.hourly.is_day?.[idx] === 1,
        isNow: i === 0
      };
    });
  }, [weather, currentHourIndex]);

  const peakRainProb = hourlyForecast.reduce((max, h) => Math.max(max, h.rainProb), 0);
  const totalRain12h = hourlyForecast.reduce((sum, h) => sum + h.rainMm, 0).toFixed(1);

  const peakWindKmh = hourlyForecast.reduce((max, h) => Math.max(max, h.windSpeedKmh), 0);
  const peakGustKmh = hourlyForecast.reduce((max, h) => Math.max(max, h.windGustsKmh), 0);

  const tempValues12h = hourlyForecast.map((h) => h.temp).filter((t) => typeof t === 'number');
  const peakTemp12h = tempValues12h.length ? Math.round(Math.max(...tempValues12h)) : '--';
  const lowTemp12h = tempValues12h.length ? Math.round(Math.min(...tempValues12h)) : '--';
  const minTempBar = tempValues12h.length ? Math.min(...tempValues12h) - 2 : 0;
  const maxTempBar = tempValues12h.length ? Math.max(...tempValues12h) + 2 : 20;
  const tempSpan = Math.max(1, maxTempBar - minTempBar);

  const sunriseIso = weather?.daily?.sunrise?.[0];
  const sunsetIso = weather?.daily?.sunset?.[0];
  const sunriseTime = sunriseIso?.split('T')[1] || '08:22';
  const sunsetTime = sunsetIso?.split('T')[1] || '16:07';

  const dayProgressPercent = React.useMemo(() => {
    if (!sunriseIso || !sunsetIso || !current?.time) return '50%';
    const nowMs = new Date(current.time).getTime();
    const riseMs = new Date(sunriseIso).getTime();
    const setMs = new Date(sunsetIso).getTime();
    if (nowMs <= riseMs) return '0%';
    if (nowMs >= setMs) return '100%';
    const pct = ((nowMs - riseMs) / (setMs - riseMs)) * 100;
    return `${Math.round(pct)}%`;
  }, [sunriseIso, sunsetIso, current]);

  const otherProjects = [
    { label: 'AeroAM', url: 'https://aeroam.onrender.com' },
    { label: 'AM Photography', url: 'https://amphotography.onrender.com' },
    { label: 'Arnold Mathew Portfolio', url: 'https://arnold-mathew-portfolio.onrender.com' },
    { label: 'AMPomodoro', url: 'https://ampomodoro.onrender.com' },
    { label: 'AMVelo', url: 'https://amvelo.onrender.com' }
  ];

  return (
    <div className="min-h-screen flex flex-col justify-between p-3 sm:p-4 w-full overflow-x-hidden">
      <div>
        {/* TOP BAR */}
        <header className="flex items-center justify-between pb-4 sm:pb-5 border-b gap-2 px-2 animate-panel" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2.5 hover-zoom cursor-default">
            <div className="relative flex items-center justify-center w-8 h-8 rounded-lg border bg-zinc-900/50 shrink-0"
              style={{ borderColor: 'var(--border-subtle)' }}>
              <CloudSun className="w-4 h-4 text-sky-400 absolute -top-1 -right-1" />
              <Plane className="w-4 h-4 -rotate-45 text-white" />
            </div>
            <span className="font-display-condensed text-2xl sm:text-3xl tracking-wide">
              AMWeather
            </span>
          </div>

          <div className="hidden md:flex flex-col items-center hover-zoom cursor-default">
            <span className="text-[10px] uppercase tracking-[0.2em]" style={{ color: 'var(--text-secondary)' }}>
              ATMOSPHERIC TELEMETRY
            </span>
            <span className="font-display-outline text-xl tracking-wider">{location.name}</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hover-zoom flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full border text-xs font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span>{timeStr}</span>
              <span className="hidden sm:inline" style={{ color: 'var(--text-secondary)' }}>LOCAL</span>
            </div>

            <button
              onClick={openSettingsDrawer}
              aria-label="Open settings"
              className="hover-zoom p-2 sm:p-2.5 rounded-full border hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* SEARCH, STATUS & WEATHER BRIEF BAR */}
        <div className="flex flex-col gap-3 my-4 px-2 animate-panel" style={{ animationDelay: '0.06s' }}>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:max-w-md">
              <div className="relative flex-1 hover-zoom">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search city, airfield or coordinates..."
                  className="w-full pl-10 pr-4 py-2 rounded-lg border text-sm outline-none transition-colors duration-200 focus:border-sky-400"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)'
                  }}
                />
              </div>
              <button
                type="submit"
                className="hover-zoom px-4 py-2 rounded-lg border text-xs uppercase tracking-wider font-medium cursor-pointer shrink-0 active:scale-[0.98]"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              >
                Locate
              </button>
            </form>

            <div className="flex items-center justify-between sm:justify-end gap-2 text-xs font-mono-tabular">
              <span className="hover-zoom px-2.5 py-1.5 rounded-md border flex items-center gap-1.5 truncate"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} />
                <span className="truncate">{location.lat.toFixed(1)}Â°N, {Math.abs(location.lon).toFixed(1)}Â°{location.lon >= 0 ? 'E' : 'W'}</span>
              </span>
              <span className="hover-zoom px-2.5 py-1.5 rounded-md border font-semibold shrink-0"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                RULES: <span className="text-emerald-400">{flightCategory}</span>
              </span>
            </div>
          </div>

          {current && (
            <div className="telemetry-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-lg border text-xs"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2.5">
                <CloudSun className="w-4 h-4 text-sky-400 shrink-0" />
                <span>
                  <strong className="font-semibold">{location.name}:</strong> Currently {Math.round(current.temperature_2m)}Â°C with {getConditionText(current.weather_code).toLowerCase()}. Winds at {formatWind(current.wind_speed_10m)}.
                </span>
              </div>
              <div className="hover-zoom flex items-center gap-1.5 px-2 py-0.5 rounded border font-mono-tabular text-[11px] shrink-0"
                style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                <Bike className="w-3.5 h-3.5 text-emerald-400" />
                <span style={{ color: 'var(--text-secondary)' }}>BIKE:</span>
                <span className={bikingScore >= 70 ? 'text-emerald-400 font-bold' : bikingScore >= 40 ? 'text-amber-400 font-bold' : 'text-rose-400 font-bold'}>
                  {bikingScore}/100
                </span>
              </div>
            </div>
          )}
        </div>

        {loading || !current ? (
          <div className="py-24 text-center text-xs uppercase tracking-[0.2em] animate-pulse" style={{ color: 'var(--text-secondary)' }}>
            Acquiring meteorological telemetry...
          </div>
        ) : (
          <div className="space-y-4 px-2">
            {/* PRIMARY 3-COLUMN TELEMETRY GRID */}
            <main className="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-panel" style={{ animationDelay: '0.12s' }}>
              <section className="telemetry-card rounded-xl border p-4 sm:p-6 flex flex-col justify-between"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-display-outline-sm block">
                      RIGHT NOW Â· STATION REPORT
                    </span>
                    <h2 className="text-xl sm:text-2xl mt-0.5">{location.name}</h2>
                  </div>
                  <Plane className="w-5 h-5 opacity-60 shrink-0" />
                </div>

                <div className="my-5 sm:my-6 flex items-center gap-4 sm:gap-5">
                  <div className="text-5xl sm:text-6xl font-bold font-mono-tabular tracking-tight">
                    {Math.round(current.temperature_2m)}Â°
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-medium">{getConditionText(current.weather_code)}</div>
                    <div className="text-[11px] sm:text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      Feels {Math.round(current.apparent_temperature)}Â° Â· H:{Math.round(weather.daily.temperature_2m_max[0])}Â° L:{Math.round(weather.daily.temperature_2m_min[0])}Â°
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-4 border-t text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="hover-zoom rounded p-1 -m-1">
                    <span className="block text-[9px] sm:text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>WIND</span>
                    <span className="font-mono-tabular font-semibold text-xs sm:text-sm mt-0.5 block">{formatWind(current.wind_speed_10m)}</span>
                  </div>
                  <div className="hover-zoom rounded p-1 -m-1">
                    <span className="block text-[9px] sm:text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>VISIBILITY</span>
                    <span className="font-mono-tabular font-semibold text-xs sm:text-sm mt-0.5 block">{visibilityKm} km</span>
                  </div>
                  <div className="hover-zoom rounded p-1 -m-1">
                    <span className="block text-[9px] sm:text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>QNH / PRESS</span>
                    <span className="font-mono-tabular font-semibold text-xs sm:text-sm mt-0.5 block">{Math.round(current.surface_pressure)} hPa</span>
                  </div>
                </div>
              </section>

              <section className="telemetry-card rounded-xl border p-4 sm:p-6 flex flex-col justify-between"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-display-outline-sm block">
                      AIRSPACE CONDITIONS
                    </span>
                    <h2 className="text-xl sm:text-2xl mt-0.5">Flight Telemetry</h2>
                  </div>
                  <Compass className="w-5 h-5 opacity-60 shrink-0" />
                </div>

                <div className="space-y-2.5 sm:space-y-3 my-3 sm:my-4 text-xs">
                  <div className="hover-zoom flex items-center justify-between p-2.5 sm:p-3 rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                    <span className="flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                      <Navigation className="w-4 h-4 shrink-0" /> Wind Vector
                    </span>
                    <span className="font-mono-tabular font-semibold">
                      {String(current.wind_direction_10m).padStart(3, '0')}Â° @ {formatWind(current.wind_speed_10m)}
                    </span>
                  </div>

                  <div className="hover-zoom flex items-center justify-between p-2.5 sm:p-3 rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                    <span className="flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                      <Droplets className="w-4 h-4 shrink-0" /> Relative Humidity
                    </span>
                    <span className="font-mono-tabular font-semibold">{current.relative_humidity_2m}%</span>
                  </div>

                  <div className="hover-zoom flex items-center justify-between p-2.5 sm:p-3 rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                    <span className="flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                      <Gauge className="w-4 h-4 shrink-0" /> Altimeter Setting
                    </span>
                    <span className="font-mono-tabular font-semibold">
                      QNH {Math.round(current.surface_pressure)} hPa
                    </span>
                  </div>
                </div>

                {showMetar && (
                  <div className="hover-zoom p-2 sm:p-2.5 rounded border font-mono-tabular text-[10px] sm:text-[11px] truncate"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                    METAR AUTO {String(current.wind_direction_10m).padStart(3, '0')}{String(Math.round(current.wind_speed_10m * 0.539957)).padStart(2, '0')}KT 9999 {Math.round(current.temperature_2m)}/08 Q{Math.round(current.surface_pressure)}
                  </div>
                )}
              </section>

              {/* SOLAR TRAJECTORY & MOON CARD */}
              <section className="telemetry-card rounded-xl border p-4 sm:p-6 flex flex-col justify-between"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-display-outline-sm block">
                      DAYLIGHT & LUNAR LEG
                    </span>
                    <h2 className="text-xl sm:text-2xl mt-0.5">Solar & Moon Ephemeris</h2>
                  </div>
                  <div className="hover-zoom px-2 py-1 rounded-md border text-xs font-mono-tabular font-bold shrink-0"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}>
                    {dayProgressPercent} <span className="text-[9px] font-normal" style={{ color: 'var(--text-secondary)' }}>DONE</span>
                  </div>
                </div>

                <div className="my-4">
                  <div className="relative flex items-center justify-between text-xs font-mono-tabular mb-2">
                    <span className="flex items-center gap-1.5">
                      <Sunrise className="w-4 h-4 text-amber-400 shrink-0" />
                      {sunriseTime}
                    </span>
                    <span className="flex items-center gap-1.5">
                      {sunsetTime}
                      <Sunset className="w-4 h-4 text-indigo-400 shrink-0" />
                    </span>
                  </div>

                  <div className="relative h-1.5 rounded-full overflow-visible mb-4" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                    <div className="h-full rounded-full bg-current opacity-80 transition-all duration-500" style={{ width: dayProgressPercent }} />
                    <Plane className="w-4 h-4 absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-45 transition-all duration-500" style={{ left: dayProgressPercent }} />
                  </div>

                  <div className="hover-zoom flex items-center justify-between p-2.5 rounded-lg border text-xs"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full border flex items-center justify-center shrink-0 overflow-hidden relative"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}>
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <circle cx="12" cy="12" r="9" className="text-zinc-700" fill="currentColor" fillOpacity="0.2" />
                          <path
                            d="M12 3a9 9 0 0 1 0 18z"
                            fill="currentColor"
                            className="text-zinc-200"
                            transform={`rotate(${moonData.phase * 360} 12 12)`}
                          />
                        </svg>
                      </div>
                      <div>
                        <div className="font-semibold">{moonData.name}</div>
                        <div className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>Lunar Age: {moonData.ageDays} days</div>
                      </div>
                    </div>
                    <div className="text-right font-mono-tabular">
                      <div className="font-bold">{moonData.illumination}%</div>
                      <div className="text-[9px]" style={{ color: 'var(--text-secondary)' }}>Illumination</div>
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] uppercase tracking-[0.15em] block mb-2" style={{ color: 'var(--text-secondary)' }}>
                    NEXT 4 HOURS Â· TEMP
                  </span>
                  <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center">
                    {hourlyForecast.slice(1, 5).map((slot, idx) => (
                      <div key={idx} className="hover-zoom p-2 rounded-lg border font-mono-tabular"
                        style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                        <div className="text-[9px] sm:text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                          {slot.time}
                        </div>
                        <div className="text-xs sm:text-sm font-semibold mt-1">
                          {Math.round(slot.temp)}Â°
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </main>

            {/* HOURLY PRECIPITATION TELEMETRY SECTION */}
            <section className="forecast-box rounded-xl border p-4 sm:p-6"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-5">
                <div>
                  <span className="font-display-outline-sm block">
                    PRECIPITATION RADAR Â· 12-HOUR OUTLOOK
                  </span>
                  <h2 className="text-xl sm:text-2xl mt-0.5">
                    Hourly Rain Forecast
                  </h2>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono-tabular">
                  <div className="hover-zoom px-2.5 py-1.5 rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>PEAK: </span>
                    <span className={peakRainProb >= 50 ? 'text-sky-400 font-semibold' : 'font-semibold'}>
                      {peakRainProb}%
                    </span>
                  </div>
                  <div className="hover-zoom px-2.5 py-1.5 rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>12H: </span>
                    <span className="font-semibold">{totalRain12h}mm</span>
                  </div>
                  <CloudRain className="w-5 h-5 opacity-60 hidden sm:block" />
                </div>
              </div>

              <div className="flex sm:grid grid-cols-none sm:grid-cols-6 lg:grid-cols-12 gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
                {hourlyForecast.map((slot, idx) => {
                  const hasRain = slot.rainProb > 0 || slot.rainMm > 0;
                  return (
                    <div
                      key={idx}
                      className="hover-zoom rounded-lg border p-2.5 sm:p-3 flex flex-col justify-between items-center text-center shrink-0 w-[84px] sm:w-auto"
                      style={{
                        backgroundColor: 'var(--bg-primary)',
                        borderColor: slot.isNow ? 'var(--text-secondary)' : 'var(--border-subtle)'
                      }}
                    >
                      <span className="text-[9px] sm:text-[10px] font-semibold tracking-wider truncate w-full"
                        style={{ color: slot.isNow ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                        {slot.isNow ? 'NOW' : slot.time}
                      </span>

                      <div className="w-2.5 h-14 sm:h-16 my-2.5 sm:my-3 rounded-full flex items-end overflow-hidden p-0.5"
                        style={{ backgroundColor: 'var(--bg-elevated)' }}>
                        <div
                          className={`w-full rounded-full transition-all duration-500 ${hasRain ? 'bg-sky-400' : 'bg-zinc-600/30'}`}
                          style={{ height: `${Math.max(slot.rainProb, 6)}%` }}
                        />
                      </div>

                      <div className="space-y-0.5 w-full">
                        <div className={`text-xs font-bold truncate ${slot.rainProb >= 40 ? 'text-sky-400' : ''}`}>
                          {slot.rainProb}%
                        </div>
                        <div className="text-[9px] sm:text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>
                          {slot.rainMm.toFixed(1)}mm
                        </div>
                        <div className="text-[10px] sm:text-[11px] pt-1 border-t mt-1 font-medium"
                          style={{ borderColor: 'var(--border-subtle)' }}>
                          {Math.round(slot.temp)}Â°
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* HOURLY WIND VECTOR & SPEED TELEMETRY SECTION */}
            <section className="forecast-box rounded-xl border p-4 sm:p-6"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-5">
                <div>
                  <span className="font-display-outline-sm block">
                    SURFACE WINDS Â· 12-HOUR VECTOR OUTLOOK
                  </span>
                  <h2 className="text-xl sm:text-2xl mt-0.5">
                    Hourly Wind Speed & Direction
                  </h2>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono-tabular">
                  <div className="hover-zoom px-2.5 py-1.5 rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>PEAK: </span>
                    <span className={peakWindKmh >= 37 ? 'text-amber-400 font-semibold' : 'font-semibold'}>
                      {formatWind(peakWindKmh)}
                    </span>
                  </div>
                  <div className="hover-zoom px-2.5 py-1.5 rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>GUST: </span>
                    <span className="font-semibold">{formatWind(peakGustKmh)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUseKnots(!useKnots)}
                    title={useKnots ? 'Switch wind units to km/h' : 'Switch wind units to knots (kt)'}
                    aria-label={useKnots ? 'Switch wind units to km/h' : 'Switch wind units to knots'}
                    className="hover-zoom p-1.5 rounded-lg border cursor-pointer flex items-center gap-1"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}
                  >
                    <Wind className="w-4 h-4 text-sky-400" />
                    <span className="text-[10px] font-semibold">{useKnots ? 'KT' : 'KM/H'}</span>
                  </button>
                </div>
              </div>

              <div className="flex sm:grid grid-cols-none sm:grid-cols-6 lg:grid-cols-12 gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
                {hourlyForecast.map((slot, idx) => {
                  const isStrongWind = slot.windSpeedKmh >= 37;
                  const flowRotation = (slot.windDir + 180) % 360;
                  return (
                    <div
                      key={idx}
                      className="hover-zoom rounded-lg border p-2.5 sm:p-3 flex flex-col justify-between items-center text-center shrink-0 w-[84px] sm:w-auto"
                      style={{
                        backgroundColor: 'var(--bg-primary)',
                        borderColor: slot.isNow ? 'var(--text-secondary)' : 'var(--border-subtle)'
                      }}
                    >
                      <span className="text-[9px] sm:text-[10px] font-semibold tracking-wider truncate w-full"
                        style={{ color: slot.isNow ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                        {slot.isNow ? 'NOW' : slot.time}
                      </span>

                      <div className="w-10 h-10 sm:w-11 sm:h-11 my-2.5 sm:my-3 rounded-full border flex items-center justify-center relative shrink-0"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}>
                        <span className="text-[7px] absolute top-0.5 font-bold opacity-40">N</span>
                        <div
                          className="transition-transform duration-300 flex items-center justify-center"
                          style={{ transform: `rotate(${flowRotation}deg)` }}
                        >
                          <Navigation
                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 -rotate-45 ${isStrongWind ? 'text-amber-400' : 'text-emerald-400'}`}
                          />
                        </div>
                      </div>

                      <div className="space-y-0.5 w-full">
                        <div className={`text-[11px] sm:text-xs font-bold truncate ${isStrongWind ? 'text-amber-400' : ''}`}>
                          {formatWindValueOnly(slot.windSpeedKmh)} <span className="text-[9px] font-normal">{useKnots ? 'kt' : 'km/h'}</span>
                        </div>
                        <div className="text-[9px] sm:text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>
                          {String(Math.round(slot.windDir)).padStart(3, '0')}Â° {getCardinalDirection(slot.windDir)}
                        </div>
                        <div className="text-[9px] sm:text-[10px] pt-1 border-t mt-1 truncate"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                          G {formatWindValueOnly(slot.windGustsKmh)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* HOURLY TEMPERATURE FORECAST SECTION (MATCHING HOURLY RAIN UI) */}
            <section className="forecast-box rounded-xl border p-4 sm:p-6"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-5">
                <div>
                  <span className="font-display-outline-sm block">
                    THERMAL PROFILE Â· 12-HOUR OUTLOOK
                  </span>
                  <h2 className="text-xl sm:text-2xl mt-0.5">
                    Hourly Temperature Forecast
                  </h2>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono-tabular">
                  <div className="hover-zoom px-2.5 py-1.5 rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>PEAK: </span>
                    <span className="text-amber-400 font-semibold">{peakTemp12h}Â°</span>
                  </div>
                  <div className="hover-zoom px-2.5 py-1.5 rounded-lg border"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>LOW: </span>
                    <span className="text-sky-400 font-semibold">{lowTemp12h}Â°</span>
                  </div>
                  <Thermometer className="w-5 h-5 opacity-60 hidden sm:block" />
                </div>
              </div>

              <div className="flex sm:grid grid-cols-none sm:grid-cols-6 lg:grid-cols-12 gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
                {hourlyForecast.map((slot, idx) => {
                  const rawPct = typeof slot.temp === 'number'
                    ? Math.round(((slot.temp - minTempBar) / tempSpan) * 100)
                    : 20;
                  const barHeight = Math.max(12, Math.min(100, rawPct));
                  return (
                    <div
                      key={idx}
                      className="hover-zoom rounded-lg border p-2.5 sm:p-3 flex flex-col justify-between items-center text-center shrink-0 w-[84px] sm:w-auto"
                      style={{
                        backgroundColor: 'var(--bg-primary)',
                        borderColor: slot.isNow ? 'var(--text-secondary)' : 'var(--border-subtle)'
                      }}
                    >
                      <span className="text-[9px] sm:text-[10px] font-semibold tracking-wider truncate w-full"
                        style={{ color: slot.isNow ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                        {slot.isNow ? 'NOW' : slot.time}
                      </span>

                      <div className="w-2.5 h-14 sm:h-16 my-2.5 sm:my-3 rounded-full flex items-end overflow-hidden p-0.5"
                        style={{ backgroundColor: 'var(--bg-elevated)' }}>
                        <div
                          className="w-full rounded-full transition-all duration-500 bg-amber-400"
                          style={{ height: `${barHeight}%` }}
                        />
                      </div>

                      <div className="space-y-0.5 w-full">
                        <div className="text-xs font-bold truncate">
                          {Math.round(slot.temp)}Â°
                        </div>
                        <div className="text-[9px] sm:text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>
                          {slot.isDay ? 'Daylight' : 'Night'}
                        </div>
                        <div className="text-[10px] sm:text-[11px] pt-1 border-t mt-1 font-medium"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                          {slot.rainProb}% rain
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
      {/* NATIVE BANNER AD */}
      <div className="mt-6 px-2">
        <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
          <div id="container-034237facc50879c2c944f0fc83f96f6"></div>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="mt-8 pt-4 border-t flex flex-wrap items-center justify-between text-[10px] sm:text-[11px] gap-2 px-2"
        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
        <span className="flex items-center gap-1.5">
          <Radio className="w-3.5 h-3.5 shrink-0" /> AMWeather Aviation Meteorological Suite
        </span>
        <span>Live telemetry via Open-Meteo Â· Hosted on Render</span>
      </footer>

      {/* SETTINGS DRAWER */}
      {settingsOpen && (
        <div
          onClick={closeSettingsDrawer}
          className={`fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs ${settingsClosing ? 'backdrop-exit' : 'backdrop-enter'}`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm h-full border-l p-6 flex flex-col justify-between overflow-y-auto ${settingsClosing ? 'animate-slide-out' : 'animate-slide-in-slow'}`}
            style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <div className="flex items-center justify-between pb-5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <span className="font-display-outline-sm block">
                    MAKE IT YOURS
                  </span>
                  <h2 className="text-3xl mt-0.5">Settings</h2>
                </div>
                <button
                  onClick={closeSettingsDrawer}
                  aria-label="Close settings"
                  className="hover-zoom p-2 rounded-lg border cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-6 space-y-6">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] block mb-4" style={{ color: 'var(--text-secondary)' }}>
                    APPEARANCE & DISPLAY
                  </span>

                  <div className="flex items-center justify-between py-3">
                    <div>
                      <div className="text-sm font-medium flex items-center gap-2">
                        {darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                        {darkMode ? 'AMOLED Dark Mode' : 'Daylight Light Mode'}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Pure black cockpit theme
                      </div>
                    </div>
                    <button
                      onClick={() => setDarkMode(!darkMode)}
                      className={`hover-zoom w-8 h-5 rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${darkMode ? 'bg-white' : 'bg-zinc-700'}`}
                    >
                      <div className={`w-4 h-4 rounded-full transition-transform duration-200 ${darkMode ? 'translate-x-3 bg-black' : 'translate-x-0 bg-white'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between py-3">
                    <div>
                      <div className="text-sm font-medium">Wind in Knots (kt)</div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Aviation standard knots
                      </div>
                    </div>
                    <button
                      onClick={() => setUseKnots(!useKnots)}
                      className={`hover-zoom w-8 h-5 rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${useKnots ? 'bg-white' : 'bg-zinc-700'}`}
                    >
                      <div className={`w-4 h-4 rounded-full transition-transform duration-200 ${useKnots ? 'translate-x-3 bg-black' : 'translate-x-0 bg-white'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between py-3">
                    <div>
                      <div className="text-sm font-medium">Raw METAR Ticker</div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Display coded metar string
                      </div>
                    </div>
                    <button
                      onClick={() => setShowMetar(!showMetar)}
                      className={`hover-zoom w-8 h-5 rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${showMetar ? 'bg-white' : 'bg-zinc-700'}`}
                    >
                      <div className={`w-4 h-4 rounded-full transition-transform duration-200 ${showMetar ? 'translate-x-3 bg-black' : 'translate-x-0 bg-white'}`} />
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span className="text-[10px] uppercase tracking-[0.2em] block mb-3" style={{ color: 'var(--text-secondary)' }}>
                    ABOUT THE CREATOR
                  </span>
                  <div className="p-3 rounded-lg border space-y-2.5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-sky-400 shrink-0" />
                      <span className="text-xs font-semibold">Created by Arnold Mathew</span>
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      High-performance aviation meteorological suite engineered for precision cockpit telemetry.
                    </p>
                    <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--border-subtle)' }}>
                      <span className="text-[9px] uppercase tracking-wider block" style={{ color: 'var(--text-secondary)' }}>Other Websites</span>
                      {otherProjects.map((project) => (
                        <a
                          key={project.url}
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover-zoom flex items-center justify-between text-xs hover:text-sky-400 py-0.5 rounded px-1 -mx-1"
                        >
                          <span>{project.label}</span>
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t text-xs" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
              AMWeather v1.19 Â· Render Static Build Ready
            </div>
          </div>
        </div>
      )}
    </div>
  );
}