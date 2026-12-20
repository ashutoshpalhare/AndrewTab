import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertTriangle,
  Check,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Link2,
  Loader2,
  Search,
  Shuffle,
  Upload,
} from "lucide-react";
import { useApp } from "@/store/AppProvider";
import { normalizeUrl, readLocal, writeLocal } from "@/lib/storage";
import type { Wallpaper, WallpaperFit } from "@/lib/types";
import { WallpaperThumb } from "@/components/ui";
import { DEFAULT_WALLPAPERS } from "@/data/wallpapers";

type SourceId = "unsplash" | "upload" | "url";

interface UnsplashPhoto {
  id: string;
  description: string | null;
  alt_description: string | null;
  urls: { small: string; regular: string; full: string };
  user: { name: string; username: string; links: { html: string } };
  links: { html: string };
}

const FITS: { id: WallpaperFit; label: string }[] = [
  { id: "cover", label: "Cover" },
  { id: "contain", label: "Contain" },
  { id: "center", label: "Center" },
];

const sourceLabel: Record<SourceId, string> = {
  unsplash: "Unsplash",
  upload: "Upload",
  url: "Add URL",
};

export function WallpaperStudio() {
  const {
    wallpaper,
    settings,
    setWallpaper,
    addWallpaper,
    removeWallpaper,
    updateWallpaperPrefs,
    resolveWallpaper,
    uploadWallpaper,
    notify,
  } = useApp();
  const [source, setSource] = useState<SourceId>("unsplash");
  const [preview, setPreview] = useState<Wallpaper>(wallpaper.active);
  const [fit, setFit] = useState<WallpaperFit>(wallpaper.fit);
  const [blur, setBlur] = useState(wallpaper.blur);
  const [overlay, setOverlay] = useState(wallpaper.overlay);
  const [busy, setBusy] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [previewState, setPreviewState] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const fileInput = useRef<HTMLInputElement>(null);

  const previewSrc = resolveWallpaper(preview);

  // Track load / error state for the preview so broken or still-loading images
  // are communicated instead of showing an empty frame.
  useEffect(() => {
    setPreviewState(previewSrc ? "loading" : "error");
  }, [previewSrc]);

  // Unsplash
  const [unsplashKey, setUnsplashKey] = useState(() =>
    readLocal("unsplashKey", "")
  );
  const [keyDraft, setKeyDraft] = useState(() => readLocal("unsplashKey", ""));
  const [unsplashQuery, setUnsplashQuery] = useState("quiet landscape");
  const [photos, setPhotos] = useState<UnsplashPhoto[]>([]);
  const [searching, setSearching] = useState(false);
  const [unsplashError, setUnsplashError] = useState("");

  // URL
  const [url, setUrl] = useState("");
  const [urlName, setUrlName] = useState("");
  const [urlError, setUrlError] = useState("");
  const [checkingUrl, setCheckingUrl] = useState(false);

  const isApplied = wallpaper.active.id === preview.id;

  const saveUnsplashKey = () => {
    const key = keyDraft.trim();
    setUnsplashKey(key);
    writeLocal("unsplashKey", key);
    setUnsplashError("");
    notify(key ? "Unsplash key saved locally" : "Unsplash key cleared", "success");
  };

  const searchUnsplash = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!unsplashKey) {
      setUnsplashError("Add your free Unsplash Access Key first.");
      return;
    }
    setSearching(true);
    setUnsplashError("");
    try {
      const response = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
          unsplashQuery.trim() || "landscape"
        )}&per_page=9&orientation=landscape&content_filter=high`,
        {
          headers: {
            Authorization: `Client-ID ${unsplashKey}`,
            "Accept-Version": "v1",
          },
        }
      );
      if (!response.ok) {
        if (response.status === 401) {
          setUnsplashError("That key was not accepted. Check your Unsplash access key.");
        } else if (response.status === 403) {
          setUnsplashError("The Unsplash rate limit was reached. Try again in a little while.");
        } else {
          setUnsplashError(`Unsplash returned an error (${response.status}).`);
        }
        return;
      }
      const json = (await response.json()) as { results?: UnsplashPhoto[] };
      setPhotos(json.results ?? []);
      if (!json.results?.length) {
        setUnsplashError("No photos found. Try a broader search.");
      }
    } catch {
      setUnsplashError("Could not reach Unsplash. Check your connection and try again.");
    } finally {
      setSearching(false);
    }
  };

  const applyUnsplashPhoto = (photo: UnsplashPhoto) => {
    const item: Wallpaper = {
      id: `unsplash-${photo.id}`,
      name: photo.description ?? photo.alt_description ?? "Unsplash photo",
      kind: "unsplash",
      url: photo.urls.full,
      author: photo.user.name,
      credit: `Photo by ${photo.user.name} on Unsplash`,
      link: photo.links.html,
      addedAt: Date.now(),
    };
    setPreview(item);
    notify("Preview loaded — apply when ready");
  };

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      notify("Use a JPG, PNG or WebP image", "error");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      notify("That image is larger than 15 MB", "error");
      return;
    }
    setBusy(true);
    setUploadName(file.name);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read file"));
        reader.readAsDataURL(file);
      });
      const name = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      const item = await uploadWallpaper(dataUrl, name);
      setPreview(item);
      notify("Wallpaper saved locally", "success");
    } catch {
      notify("Could not store that image locally", "error");
    } finally {
      setBusy(false);
    }
  };

  const verifyUrl = async (applyOnly = false) => {
    setUrlError("");
    const normalized = normalizeUrl(url);
    if (!normalized) {
      setUrlError("Enter a complete image URL, for example https://images.example.com/photo.jpg");
      return;
    }
    setCheckingUrl(true);
    try {
      await new Promise<void>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Image failed to load"));
        image.src = normalized;
      });
      const domain = new URL(normalized).hostname.replace(/^www\./, "");
      const existing = wallpaper.saved.find((item) => item.url === normalized);
      const item: Wallpaper =
        existing ?? {
          id: `url-${Date.now().toString(36)}`,
          name: urlName.trim() || domain,
          kind: "url",
          url: normalized,
          credit: `Linked from ${domain}`,
          addedAt: Date.now(),
        };
      if (!existing) addWallpaper(item);
      setPreview(item);
      if (applyOnly) {
        setWallpaper(item);
      } else {
        notify("Image verified and saved", "success");
      }
    } catch {
      setUrlError("That URL did not load as an image. Make sure it links directly to a JPG, PNG or WebP.");
    } finally {
      setCheckingUrl(false);
    }
  };

  const applyPreview = () => {
    if (!previewSrc) {
      notify("The image is still loading. Try again in a moment.", "error");
      return;
    }
    updateWallpaperPrefs({ fit, blur, overlay });
    setWallpaper(preview);
  };

  const shuffle = () => {
    const pool = wallpaper.saved.filter((item) => item.id !== wallpaper.active.id);
    if (!pool.length) {
      notify("Save more wallpapers to shuffle between them");
      return;
    }
    const next = pool[Math.floor(Math.random() * pool.length)];
    setPreview(next);
    setWallpaper(next);
    updateWallpaperPrefs({ fit, blur, overlay });
  };

  const resetPreviewState = (item: Wallpaper) => {
    setPreview(item);
    setFit(wallpaper.fit);
    setBlur(wallpaper.blur);
    setOverlay(wallpaper.overlay);
  };

  return (
    <section className="workspace" aria-label="Wallpaper studio">
      <header className="workspace__head">
        <div>
          <span className="eyebrow">Make it yours</span>
          <h1 className="workspace__title">Wallpaper studio</h1>
          <p className="workspace__sub">
            Choose a quiet backdrop, then tune the fit and light. Everything is
            remembered on this device.
          </p>
        </div>
        <button type="button" className="btn" onClick={shuffle} title="Pick a random saved wallpaper">
          <Shuffle size={14} /> Shuffle
        </button>
      </header>

      <div className="workspace__body" style={{ paddingBottom: 96 }}>
        <div className="wallpaper-layout">
          <div className="wallpaper-preview">
            <div
              className="wallpaper-preview__image"
              style={{
                background:
                  previewState === "error"
                    ? "linear-gradient(135deg, #2f4034, #17231b)"
                    : "#2c3b31",
              }}
              aria-hidden="true"
            />
            {previewState !== "error" && previewSrc ? (
              <img
                className="wallpaper-preview__img"
                src={previewSrc}
                alt={`Preview of ${preview.name}`}
                style={{
                  objectFit:
                    fit === "cover" ? "cover" : fit === "contain" ? "contain" : "none",
                  filter: blur > 0 ? `blur(${blur}px)` : undefined,
                  transform: blur > 0 ? "scale(1.045)" : undefined,
                  opacity: previewState === "ready" ? 1 : 0,
                }}
                onLoad={() => setPreviewState("ready")}
                onError={() => setPreviewState("error")}
              />
            ) : null}
            {previewState === "loading" ? (
              <div className="wallpaper-preview__state" role="status">
                <Loader2 size={18} className="spin" />
                <span>Loading image…</span>
              </div>
            ) : null}
            {previewState === "error" ? (
              <div className="wallpaper-preview__state" role="alert">
                <AlertTriangle size={18} />
                <span>
                  {previewSrc
                    ? "This image could not be loaded. Try re-uploading or using another source."
                    : "The preview is unavailable. Uploaded images are stored locally — re-upload if it was cleared."}
                </span>
              </div>
            ) : null}
            <div
              className="wallpaper-preview__shade"
              style={{
                background: `linear-gradient(180deg, rgba(9,16,11,${0.08 + overlay / 320}), rgba(9,16,11,${0.18 + overlay / 180}))`,
              }}
            />
            <div className="wallpaper-preview__top">
              <span className="wallpaper-preview__badge">
                <span
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 99,
                    background: isApplied ? "#b6d8bd" : "#f3cf9a",
                  }}
                />
                {isApplied ? "Current wallpaper" : "Preview"}
              </span>
              <span className="wallpaper-preview__badge">
                {fit === "cover" ? "Fill" : fit === "contain" ? "Fit" : "Actual"} ·{" "}
                {settings.theme === "system" ? "System" : settings.theme}
              </span>
            </div>
            <div className="wallpaper-preview__caption">
              <div style={{ minWidth: 0 }}>
                <strong>{preview.name}</strong>
                <span>{preview.credit ?? "From your collection"}</span>
              </div>
              <button
                type="button"
                className="btn btn--primary"
                onClick={applyPreview}
                style={{ flex: "0 0 auto" }}
              >
                <Check size={13} />
                {isApplied ? "Apply changes" : "Set wallpaper"}
              </button>
            </div>
          </div>

          <div className="wallpaper-controls thin-scroll">
            <div className="source-tabs" role="tablist" aria-label="Wallpaper source">
              {(["unsplash", "upload", "url"] as SourceId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={source === id}
                  data-active={source === id}
                  onClick={() => setSource(id)}
                >
                  {id === "unsplash" ? (
                    <Search size={11} />
                  ) : id === "upload" ? (
                    <Upload size={11} />
                  ) : (
                    <Link2 size={11} />
                  )}
                  {sourceLabel[id]}
                </button>
              ))}
            </div>

            {source === "unsplash" ? (
              <div>
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <p className="field-label" style={{ margin: 0 }}>
                    Unsplash
                  </p>
                  <a
                    href="https://unsplash.com/developers"
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      fontSize: 9.5,
                      color: "var(--accent)",
                      fontWeight: 700,
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 3,
                    }}
                  >
                    Get a free key <ExternalLink size={9} />
                  </a>
                </div>
                <div className="row" style={{ gap: 5 }}>
                  <div style={{ position: "relative", flex: 1 }}>
                    <KeyRound
                      size={12}
                      style={{
                        position: "absolute",
                        left: 10,
                        top: 13,
                        color: "var(--faint)",
                      }}
                    />
                    <input
                      className="input"
                      type="password"
                      value={keyDraft}
                      onChange={(event) => setKeyDraft(event.target.value)}
                      placeholder={unsplashKey ? "Key saved locally" : "Unsplash access key"}
                      aria-label="Unsplash access key"
                      autoComplete="off"
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={saveUnsplashKey}
                  >
                    {unsplashKey && keyDraft === unsplashKey ? "Saved" : "Save"}
                  </button>
                </div>
                <p style={{ fontSize: 9, color: "var(--faint)", margin: "6px 0 10px" }}>
                  Optional. Your key is stored only in this browser and sent
                  directly to Unsplash.
                </p>
                <form className="row" onSubmit={searchUnsplash} style={{ gap: 5 }}>
                  <input
                    className="input"
                    value={unsplashQuery}
                    onChange={(event) => setUnsplashQuery(event.target.value)}
                    placeholder="Mountains, mist, quiet light…"
                    aria-label="Search Unsplash"
                  />
                  <button
                    type="submit"
                    className="btn btn--sm"
                    disabled={searching}
                    aria-label="Search Unsplash photos"
                  >
                    {searching ? (
                      <Loader2 size={12} className="spin" />
                    ) : (
                      <Search size={12} />
                    )}
                  </button>
                </form>
                {unsplashError ? (
                  <p style={{ fontSize: 9.5, color: "var(--danger)", marginTop: 7 }}>
                    {unsplashError}
                  </p>
                ) : null}
                {photos.length ? (
                  <div className="unsplash-results thin-scroll">
                    {photos.map((photo) => (
                      <button
                        key={photo.id}
                        type="button"
                        className="unsplash-photo"
                        onClick={() => applyUnsplashPhoto(photo)}
                        title={`Preview photo by ${photo.user.name}`}
                      >
                        <img
                          src={photo.urls.small}
                          alt={photo.alt_description ?? "Unsplash photo"}
                          loading="lazy"
                        />
                        <span>{photo.user.name}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {source === "upload" ? (
              <div>
                <p className="field-label">From your device</p>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  style={{ display: "none" }}
                  onChange={handleUpload}
                  aria-label="Upload a wallpaper"
                />
                <button
                  type="button"
                  className="dropzone"
                  style={{ width: "100%" }}
                  onClick={() => fileInput.current?.click()}
                  disabled={busy}
                >
                  {busy ? (
                    <Loader2 size={20} className="spin" />
                  ) : (
                    <ImagePlus size={20} />
                  )}
                  <strong>{busy ? "Saving locally…" : "Choose an image"}</strong>
                  JPG, PNG or WebP · up to 15 MB
                </button>
                {uploadName ? (
                  <p
                    style={{
                      fontSize: 9.5,
                      color: "var(--faint)",
                      margin: "8px 0 0",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Check size={10} /> {uploadName} stored in IndexedDB
                  </p>
                ) : null}
                <p style={{ fontSize: 9.5, color: "var(--faint)", lineHeight: 1.5, marginTop: 9 }}>
                  Uploads never leave this browser. Preview the image, then set
                  it as your wallpaper.
                </p>
              </div>
            ) : null}

            {source === "url" ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void verifyUrl();
                }}
              >
                <label className="field-label" htmlFor="wallpaper-url">
                  Direct image URL
                </label>
                <input
                  id="wallpaper-url"
                  className="input"
                  value={url}
                  onChange={(event) => {
                    setUrl(event.target.value);
                    setUrlError("");
                  }}
                  placeholder="https://images.example.com/photo.jpg"
                  spellCheck={false}
                />
                <input
                  className="input"
                  style={{ marginTop: 6 }}
                  value={urlName}
                  onChange={(event) => setUrlName(event.target.value)}
                  placeholder="Name (optional)"
                  maxLength={40}
                  aria-label="Wallpaper name"
                />
                {urlError ? (
                  <p style={{ fontSize: 9.5, color: "var(--danger)", marginTop: 6 }}>
                    {urlError}
                  </p>
                ) : null}
                <div className="row" style={{ gap: 5, marginTop: 8 }}>
                  <button
                    type="submit"
                    className="btn btn--sm"
                    style={{ flex: 1 }}
                    disabled={checkingUrl}
                  >
                    {checkingUrl ? (
                      <Loader2 size={11} className="spin" />
                    ) : (
                      <Link2 size={11} />
                    )}
                    Preview
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm btn--primary"
                    style={{ flex: 1 }}
                    disabled={checkingUrl}
                    onClick={() => void verifyUrl(true)}
                  >
                    Save & apply
                  </button>
                </div>
                <p style={{ fontSize: 9, color: "var(--faint)", marginTop: 7, lineHeight: 1.5 }}>
                  The image must be publicly accessible. Many sites block hotlinking.
                </p>
              </form>
            ) : null}

            <div
              style={{
                height: 1,
                background: "var(--stroke)",
                margin: "16px 0 13px",
              }}
            />

            <p className="field-label">Framing</p>
            <div className="segmented" style={{ width: "100%" }}>
              {FITS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  style={{ flex: 1, justifyContent: "center" }}
                  data-active={fit === option.id}
                  onClick={() => setFit(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="slider-row" style={{ marginTop: 15 }}>
              <div className="slider-row__head">
                <span>Soft blur</span>
                <span className="slider-row__value">{blur}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                value={blur}
                onChange={(event) => setBlur(Number(event.target.value))}
                aria-label="Wallpaper blur"
              />
            </div>
            <div className="slider-row">
              <div className="slider-row__head">
                <span>Dark overlay</span>
                <span className="slider-row__value">{overlay}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                value={overlay}
                onChange={(event) => setOverlay(Number(event.target.value))}
                aria-label="Dark overlay"
              />
            </div>

            <div className="row-between" style={{ marginTop: 12 }}>
              <div>
                <p style={{ margin: 0, fontSize: 10.5, fontWeight: 650 }}>
                  Auto rotation
                </p>
                <p style={{ margin: "2px 0 0", fontSize: 9, color: "var(--faint)" }}>
                  Cycle your saved wallpapers
                </p>
              </div>
              <select
                className="input"
                style={{ height: 32, width: 98, fontSize: 10 }}
                value={wallpaper.rotation}
                onChange={(event) =>
                  updateWallpaperPrefs({ rotation: Number(event.target.value) })
                }
                aria-label="Wallpaper rotation interval"
              >
                <option value={0}>Off</option>
                <option value={15}>15 min</option>
                <option value={60}>1 hour</option>
                <option value={1440}>1 day</option>
              </select>
            </div>

            <div
              style={{
                height: 1,
                background: "var(--stroke)",
                margin: "15px 0 13px",
              }}
            />

            <div className="row-between" style={{ marginBottom: 8 }}>
              <p className="field-label" style={{ margin: 0 }}>
                Saved wallpapers
              </p>
              <span style={{ fontSize: 9, color: "var(--faint)" }}>
                {wallpaper.saved.length}
              </span>
            </div>
            <div className="saved-grid">
              {wallpaper.saved.map((item) => (
                <WallpaperThumb
                  key={item.id}
                  wallpaper={item}
                  src={resolveWallpaper(item)}
                  active={item.id === wallpaper.active.id}
                  onSelect={() => resetPreviewState(item)}
                  onRemove={
                    item.kind === "default"
                      ? undefined
                      : () => {
                          const nextPreview =
                            wallpaper.active.id === item.id
                              ? DEFAULT_WALLPAPERS[0]
                              : wallpaper.active;
                          removeWallpaper(item.id);
                          if (preview.id === item.id) {
                            resetPreviewState(nextPreview);
                          }
                        }
                  }
                />
              ))}
            </div>
            <p style={{ margin: "9px 0 0", fontSize: 9, color: "var(--faint)", lineHeight: 1.5 }}>
              Included wallpapers remain available. Uploads and linked images
              can be removed with the × button.
            </p>
          </div>
        </div>
      </div>

    </section>
  );
}
