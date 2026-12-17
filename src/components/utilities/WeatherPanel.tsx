import { useEffect, useState, type FormEvent } from "react";
import {
  Droplets,
  Flame,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Wind,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import type { WeatherPlace } from "@/lib/types";

interface ForecastDay {
  date: string;
  max: number;
  min: number;
  code: number;
}

interface WeatherData {
  temperature: number;
  apparent: number;
  humidity: number;
  wind: number;
  code: number;
  isDay: boolean;
  max: number;
  min: number;
  forecast: ForecastDay[];
}

interface GeoResult {
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

function weatherLabel(code: number): string {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mostly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Foggy";
  if ([51, 53, 55, 56, 57].includes(code)) return "Light drizzle";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Rain showers";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snow";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Mixed skies";
}

function WeatherGlyph({ code, size = 28 }: { code: number; size?: number }) {
  const emoji =
    code === 0
      ? "☀️"
      : code <= 2
        ? "🌤️"
        : code === 3
          ? "☁️"
          : code === 45 || code === 48
            ? "🌫️"
            : [71, 73, 75, 77, 85, 86].includes(code)
              ? "❄️"
              : [95, 96, 99].includes(code)
                ? "⛈️"
                : "🌧️";
  return (
    <span style={{ fontSize: size * 0.8 }} aria-hidden="true">
      {emoji}
    </span>
  );
}

export function WeatherPanel() {
  const { weatherPlace, setWeatherPlace, notify } = useApp();
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [changing, setChanging] = useState(false);
  const [cityQuery, setCityQuery] = useState("");
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      latitude: String(weatherPlace.latitude),
      longitude: String(weatherPlace.longitude),
      current:
        "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m",
      daily: "temperature_2m_max,temperature_2m_min,weather_code",
      timezone: "auto",
      forecast_days: "5",
    });
    fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Weather request failed");
        const json = (await response.json()) as {
          current: {
            temperature_2m: number;
            apparent_temperature: number;
            relative_humidity_2m: number;
            wind_speed_10m: number;
            weather_code: number;
            is_day: number;
          };
          daily: {
            time: string[];
            temperature_2m_max: number[];
            temperature_2m_min: number[];
            weather_code: number[];
          };
        };
        if (!alive) return;
        setData({
          temperature: Math.round(json.current.temperature_2m),
          apparent: Math.round(json.current.apparent_temperature),
          humidity: Math.round(json.current.relative_humidity_2m),
          wind: Math.round(json.current.wind_speed_10m),
          code: json.current.weather_code,
          isDay: Boolean(json.current.is_day),
          max: Math.round(json.daily.temperature_2m_max[0]),
          min: Math.round(json.daily.temperature_2m_min[0]),
          forecast: json.daily.time.slice(0, 5).map((date, index) => ({
            date,
            max: Math.round(json.daily.temperature_2m_max[index]),
            min: Math.round(json.daily.temperature_2m_min[index]),
            code: json.daily.weather_code[index],
          })),
        });
      })
      .catch(() => {
        if (alive) {
          setError(
            "Weather is unavailable right now. Check your connection and try again."
          );
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [weatherPlace.latitude, weatherPlace.longitude, reloadKey]);

  const searchCity = async (event: FormEvent) => {
    event.preventDefault();
    const query = cityQuery.trim();
    if (!query) return;
    setSearching(true);
    setError("");
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          query
        )}&count=5&language=en&format=json`
      );
      if (!response.ok) throw new Error("Search failed");
      const json = (await response.json()) as { results?: GeoResult[] };
      setResults(json.results ?? []);
      if (!json.results?.length) {
        setError("No city found with that name. Try a broader search.");
      }
    } catch {
      setError("Could not search for that city. Check your connection.");
    } finally {
      setSearching(false);
    }
  };

  const choosePlace = (result: GeoResult) => {
    const place: WeatherPlace = {
      name: result.name,
      country: result.country ?? result.admin1,
      latitude: result.latitude,
      longitude: result.longitude,
    };
    setWeatherPlace(place);
    setChanging(false);
    setResults([]);
    setCityQuery("");
    setReloadKey((key) => key + 1);
    notify(`Weather set to ${result.name}`, "success");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {changing ? (
        <div>
          <form className="row" onSubmit={searchCity} style={{ gap: 6 }}>
            <input
              className="input"
              placeholder="Search for a city"
              value={cityQuery}
              onChange={(event) => setCityQuery(event.target.value)}
              autoFocus
              aria-label="City name"
            />
            <button type="submit" className="btn btn--sm" disabled={searching}>
              {searching ? (
                <Loader2 size={12} className="spin" />
              ) : (
                <Search size={12} />
              )}
            </button>
            <button
              type="button"
              className="btn btn--sm btn--icon"
              onClick={() => setChanging(false)}
              aria-label="Cancel city change"
            >
              ×
            </button>
          </form>
          {results.length ? (
            <div
              style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 6 }}
            >
              {results.map((result) => (
                <button
                  key={`${result.latitude}-${result.longitude}`}
                  type="button"
                  className="todo-item"
                  onClick={() => choosePlace(result)}
                  style={{ textAlign: "left" }}
                >
                  <MapPin size={12} style={{ color: "var(--accent)" }} />
                  <span className="todo-title">
                    {result.name}
                    <span style={{ color: "var(--faint)", fontWeight: 500 }}>
                      {" "}
                      · {result.admin1 ?? result.country ?? ""}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {loading && !data ? (
        <div
          className="weather-hero"
          style={{ display: "grid", placeItems: "center", minHeight: 184 }}
        >
          <div className="row" style={{ color: "var(--muted)", fontSize: 11 }}>
            <Loader2 size={15} className="spin" /> Fetching the local weather…
          </div>
        </div>
      ) : error && !data ? (
        <div className="empty">
          <span aria-hidden="true">☁️</span>
          <strong>Weather, paused</strong>
          <p>{error}</p>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            <RefreshCw size={11} /> Try again
          </button>
        </div>
      ) : data ? (
        <div className="weather-hero">
          <div className="row-between" style={{ alignItems: "flex-start" }}>
            <div>
              <div className="row" style={{ gap: 5 }}>
                <MapPin size={11} style={{ color: "var(--accent)" }} />
                <span style={{ fontSize: 10.5, fontWeight: 650 }}>
                  {weatherPlace.name}
                  {weatherPlace.country ? `, ${weatherPlace.country}` : ""}
                </span>
              </div>
              <p
                style={{
                  margin: "10px 0 0",
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: "var(--muted)",
                }}
              >
                {weatherLabel(data.code)} · {data.isDay ? "Day" : "Night"}
              </p>
              <div className="weather-temp" style={{ marginTop: 3 }}>
                {data.temperature}
                <sup>°C</sup>
              </div>
            </div>
            <WeatherGlyph code={data.code} size={54} />
          </div>
          <div className="weather-meta">
            <span className="row" style={{ gap: 4 }}>
              <Flame size={10} /> Feels {data.apparent}°
            </span>
            <span className="row" style={{ gap: 4 }}>
              <Droplets size={10} /> {data.humidity}%
            </span>
            <span className="row" style={{ gap: 4 }}>
              <Wind size={10} /> {data.wind} km/h
            </span>
            <span>
              H {data.max}° · L {data.min}°
            </span>
          </div>
          <div className="weather-forecast">
            {data.forecast.slice(1, 5).map((day) => (
              <div className="forecast-cell" key={day.date}>
                <span>
                  {new Date(`${day.date}T12:00:00`).toLocaleDateString(
                    undefined,
                    { weekday: "short" }
                  )}
                </span>
                <strong>
                  <WeatherGlyph code={day.code} size={16} />
                </strong>
                <span
                  style={{ color: "var(--ink)", fontSize: 9.5, fontWeight: 650 }}
                >
                  {day.max}° / {day.min}°
                </span>
              </div>
            ))}
          </div>
          <div className="row-between" style={{ marginTop: 11, gap: 8 }}>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => setChanging((value) => !value)}
            >
              <MapPin size={11} /> Change city
            </button>
            <button
              type="button"
              className="btn btn--sm btn--icon"
              onClick={() => setReloadKey((key) => key + 1)}
              aria-label="Refresh weather"
              title="Refresh weather"
            >
              <RefreshCw size={11} />
            </button>
          </div>
          {error ? (
            <p style={{ fontSize: 9, color: "var(--danger)", margin: "8px 0 0" }}>
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
      <p style={{ fontSize: 9, color: "var(--faint)", margin: 0, lineHeight: 1.5 }}>
        Weather from Open-Meteo. Optional and only loaded when you open it. The
        city can be changed any time.
      </p>
    </div>
  );
}
