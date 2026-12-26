export const CARD_VERSION = "0.1.0";
const CARD_TAG = "spotterr-card";
const DEFAULT_TITLE = "Spotterr";
const DEFAULT_MAX_RESULTS = 8;
const MIN_MAX_RESULTS = 1;
const MAX_MAX_RESULTS = 20;
const TMDB_POSTER_BASE = "https://image.tmdb.org/t/p/w185";
const SAFE_POSTER_PATH_RE = /^\/[A-Za-z0-9._/-]+$/;

console.info(
  `%c SPOTTERR %c v${CARD_VERSION} `,
  "background:#03a9f4;color:#ffffff;font-weight:600;padding:2px 4px;border-radius:3px 0 0 3px;",
  "background:#263238;color:#ffffff;font-weight:500;padding:2px 4px;border-radius:0 3px 3px 0;"
);

/**
 * Clamp and normalize max_results from card configuration.
 * @param {unknown} value
 * @returns {number}
 */
export function normalizeMaxResults(value) {
  if (value === undefined || value === null || value === "") {
    return DEFAULT_MAX_RESULTS;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_MAX_RESULTS;
  }
  const rounded = Math.trunc(parsed);
  return Math.min(MAX_MAX_RESULTS, Math.max(MIN_MAX_RESULTS, rounded));
}

/**
 * Defensively map Seerr media_info.status (numeric or string) to Dutch display info.
 * @param {unknown} rawStatus
 * @returns {{ code: string, label: string, tone: string } | null}
 */
export function mapMediaStatus(rawStatus) {
  if (rawStatus === null || rawStatus === undefined || rawStatus === "") {
    return null;
  }

  const normalized =
    typeof rawStatus === "number"
      ? rawStatus
      : String(rawStatus).trim().toLowerCase();

  if (normalized === 2 || normalized === "2" || normalized === "pending") {
    return { code: "pending", label: "In afwachting", tone: "warning" };
  }
  if (normalized === 3 || normalized === "3" || normalized === "processing") {
    return { code: "processing", label: "In behandeling", tone: "warning" };
  }
  if (
    normalized === 4 ||
    normalized === "4" ||
    normalized === "partially_available" ||
    normalized === "partially available"
  ) {
    return { code: "partially_available", label: "Gedeeltelijk", tone: "info" };
  }
  if (normalized === 5 || normalized === "5" || normalized === "available") {
    return { code: "available", label: "Beschikbaar", tone: "success" };
  }

  return null;
}

/**
 * Validate a TMDB poster path and return the full image URL or null.
 * @param {unknown} rawPath
 * @returns {string | null}
 */
export function buildPosterUrl(rawPath) {
  if (typeof rawPath !== "string") {
    return null;
  }
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.includes("..") || !SAFE_POSTER_PATH_RE.test(trimmed)) {
    return null;
  }
  return `${TMDB_POSTER_BASE}${trimmed}`;
}

/**
 * Extract a 4-digit year string from a date value.
 * @param {unknown} dateValue
 * @returns {string}
 */
function extractYear(dateValue) {
  if (typeof dateValue !== "string") {
    return "";
  }
  const trimmed = dateValue.trim();
  if (trimmed.length < 4) {
    return "";
  }
  const candidate = trimmed.slice(0, 4);
  return /^\d{4}$/.test(candidate) ? candidate : "";
}

/**
 * Parse a positive integer ID defensively.
 * @param {unknown} rawId
 * @returns {number | null}
 */
function parsePositiveInt(rawId) {
  if (typeof rawId === "number") {
    return Number.isSafeInteger(rawId) && rawId >= 1 ? rawId : null;
  }
  if (typeof rawId === "string" && /^\d+$/.test(rawId.trim())) {
    const parsed = Number(rawId.trim());
    return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
  }
  return null;
}

/**
 * Normalize a raw Seerr search result item, supporting both snake_case and camelCase fields.
 * Filters out "person" items and items without a valid movie/tv type or numeric ID.
 * @param {Record<string, unknown>} raw
 * @returns {object | null}
 */
export function normalizeMediaItem(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const rawType = raw.media_type ?? raw.mediaType;
  const mediaType = typeof rawType === "string" ? rawType.trim().toLowerCase() : "";
  if (mediaType === "person" || (mediaType !== "movie" && mediaType !== "tv")) {
    return null;
  }

  const mediaId = parsePositiveInt(raw.id ?? raw.tmdb_id ?? raw.tmdbId);
  if (mediaId === null) {
    return null;
  }

  const primaryTitle =
    mediaType === "movie"
      ? raw.title ??
        raw.original_title ??
        raw.originalTitle ??
        raw.name ??
        raw.original_name ??
        raw.originalName
      : raw.name ??
        raw.original_name ??
        raw.originalName ??
        raw.title ??
        raw.original_title ??
        raw.originalTitle;

  const title =
    typeof primaryTitle === "string" && primaryTitle.trim()
      ? primaryTitle.trim()
      : "Onbekende titel";

  const rawDate =
    mediaType === "movie"
      ? raw.release_date ?? raw.releaseDate ?? raw.first_air_date ?? raw.firstAirDate
      : raw.first_air_date ?? raw.firstAirDate ?? raw.release_date ?? raw.releaseDate;

  const year = extractYear(rawDate);
  const posterUrl = buildPosterUrl(raw.poster_path ?? raw.posterPath);
  const overview = typeof raw.overview === "string" ? raw.overview.trim() : "";
  const mediaInfo = raw.media_info ?? raw.mediaInfo ?? null;
  const status = mapMediaStatus(
    mediaInfo && typeof mediaInfo === "object" ? mediaInfo.status : null
  );

  return {
    key: `${mediaType}:${mediaId}`,
    mediaId,
    mediaType,
    title,
    year,
    posterUrl,
    overview,
    status,
  };
}

/**
 * Strictly parse comma-separated season input into sorted unique positive integers (>= 1).
 * @param {string} input
 * @returns {{ valid: true, seasons: number[] } | { valid: false, error: string }}
 */
export function parseSeasonsInput(input) {
  if (typeof input !== "string" || !input.trim()) {
    return {
      valid: false,
      error: "Vul minimaal één seizoen in (bijv. 2 of 2, 3).",
    };
  }

  const parts = input.split(",");
  const unique = new Set();

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      return {
        valid: false,
        error: "Gebruik alleen gehele getallen vanaf 1, gescheiden door komma's.",
      };
    }

    const num = Number(trimmed);
    if (!Number.isSafeInteger(num) || num < 1) {
      return {
        valid: false,
        error: "Seizoensnummers moeten gehele getallen van 1 of hoger zijn.",
      };
    }

    unique.add(num);
  }

  const seasons = Array.from(unique).sort((a, b) => a - b);
  if (seasons.length === 0) {
    return {
      valid: false,
      error: "Vul minimaal één geldig seizoen in.",
    };
  }

  return { valid: true, seasons };
}

/**
 * Format a list of seasons in natural Dutch ("Seizoen 1" or "Seizoenen 2, 3").
 * @param {number[]} seasons
 * @returns {string}
 */
export function formatSeasonsLabel(seasons) {
  if (!Array.isArray(seasons) || seasons.length === 0) {
    return "";
  }
  return seasons.length === 1
    ? `Seizoen ${seasons[0]}`
    : `Seizoenen ${seasons.join(", ")}`;
}

/**
 * Build and validate the overseerr.request_media service payload.
 * Hard safety brake: TV requests MUST include a non-empty array of positive integers in seasons.
 * @param {{ configEntryId: string, mediaType: string, mediaId: number, seasons?: number[] }} params
 * @returns {{ config_entry_id: string, media_type: string, media_id: number, seasons?: number[] }}
 */
export function buildRequestPayload({ configEntryId, mediaType, mediaId, seasons }) {
  const entryId = typeof configEntryId === "string" ? configEntryId.trim() : "";
  if (!entryId) {
    throw new Error("Geen Seerr-instantie geselecteerd.");
  }

  if (mediaType !== "movie" && mediaType !== "tv") {
    throw new Error("Ongeldig mediatype voor aanvraag.");
  }

  if (!Number.isSafeInteger(mediaId) || mediaId < 1) {
    throw new Error("Ongeldig media-ID voor aanvraag.");
  }

  const payload = {
    config_entry_id: entryId,
    media_type: mediaType,
    media_id: mediaId,
  };

  if (mediaType === "tv") {
    if (
      !Array.isArray(seasons) ||
      seasons.length === 0 ||
      !seasons.every((s) => Number.isSafeInteger(s) && s >= 1)
    ) {
      throw new Error(
        "Veiligheidscontrole: voor een serie moet minimaal één geldig seizoen worden opgegeven."
      );
    }

    const sanitizedSeasons = Array.from(new Set(seasons)).sort((a, b) => a - b);
    if (sanitizedSeasons.length === 0) {
      throw new Error(
        "Veiligheidscontrole: seizoenslijst mag niet leeg zijn."
      );
    }

    payload.seasons = sanitizedSeasons;
  }

  return payload;
}

/**
 * Extract a readable error message from Home Assistant WebSocket errors.
 * @param {unknown} err
 * @param {string} fallback
 * @returns {string}
 */
function extractErrorMessage(err, fallback) {
  if (!err) {
    return fallback;
  }
  if (typeof err === "string" && err.trim()) {
    return err.trim();
  }
  if (typeof err === "object") {
    const candidate =
      err.message ??
      err.body?.message ??
      err.error?.message ??
      err.code;
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }
  return fallback;
}

/**
 * Check whether a movie status should disable requesting.
 * @param {{ code: string } | null} status
 * @returns {boolean}
 */
function isMovieRequestBlocked(status) {
  if (!status) {
    return false;
  }
  return (
    status.code === "pending" ||
    status.code === "processing" ||
    status.code === "available"
  );
}

const CARD_STYLES = `
  :host {
    display: block;
    color: var(--primary-text-color);
  }

  [hidden] {
    display: none !important;
  }

  ha-card {
    background: var(--ha-card-background, var(--card-background-color));
    border-radius: var(--ha-card-border-radius, 12px);
    color: var(--primary-text-color);
    overflow: hidden;
  }

  .card-inner {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .card-title {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--primary-text-color);
  }

  .search-form {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .search-input-wrap {
    position: relative;
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
  }

  .search-input {
    width: 100%;
    box-sizing: border-box;
    padding: 9px 34px 9px 12px;
    font: inherit;
    font-size: 0.95rem;
    color: var(--primary-text-color);
    background: var(--card-background-color, var(--ha-card-background));
    border: 1px solid var(--divider-color);
    border-radius: 10px;
    outline: none;
    transition: border-color 0.15s ease;
  }

  .search-input::placeholder {
    color: var(--secondary-text-color);
  }

  .search-input:focus {
    border-color: var(--primary-color);
  }

  .clear-btn {
    position: absolute;
    right: 6px;
    width: 26px;
    height: 26px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--secondary-text-color);
    font-size: 1.1rem;
    line-height: 1;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .clear-btn:hover {
    color: var(--primary-text-color);
    background: color-mix(in srgb, var(--divider-color) 45%, transparent);
  }

  .clear-btn[hidden] {
    display: none;
  }

  .btn {
    appearance: none;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.2;
    padding: 9px 14px;
    border-radius: 10px;
    border: 1px solid var(--divider-color);
    background: transparent;
    color: var(--primary-text-color);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    white-space: nowrap;
    transition: background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
  }

  .btn:hover:not(:disabled) {
    background: color-mix(in srgb, var(--divider-color) 35%, transparent);
  }

  .btn:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  .btn-primary {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 16%, transparent);
    color: var(--primary-text-color);
  }

  .btn-primary:hover:not(:disabled) {
    background: color-mix(in srgb, var(--primary-color) 26%, transparent);
  }

  .btn-compact {
    font-size: 0.8125rem;
    padding: 7px 12px;
    border-radius: 8px;
  }

  .btn-confirm {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 22%, transparent);
    color: var(--primary-text-color);
  }

  .btn-confirm:hover:not(:disabled) {
    background: color-mix(in srgb, var(--primary-color) 32%, transparent);
  }

  .filter-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .chip {
    appearance: none;
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 500;
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid var(--divider-color);
    background: transparent;
    color: var(--secondary-text-color);
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  }

  .chip:hover {
    color: var(--primary-text-color);
    border-color: color-mix(in srgb, var(--primary-color) 50%, var(--divider-color));
  }

  .chip[aria-pressed="true"] {
    color: var(--primary-text-color);
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 16%, transparent);
    font-weight: 600;
  }

  .notice {
    font-size: 0.875rem;
    line-height: 1.45;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--divider-color);
    color: var(--secondary-text-color);
    background: color-mix(in srgb, var(--divider-color) 18%, transparent);
  }

  .notice-warning {
    color: var(--primary-text-color);
    border-color: color-mix(in srgb, var(--warning-color) 65%, transparent);
    background: color-mix(in srgb, var(--warning-color) 14%, transparent);
  }

  .notice-error {
    color: var(--error-color);
    border-color: color-mix(in srgb, var(--error-color) 65%, transparent);
    background: color-mix(in srgb, var(--error-color) 12%, transparent);
  }

  .state-box {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    text-align: center;
    padding: 18px 12px;
    font-size: 0.875rem;
    color: var(--secondary-text-color);
  }

  .spinner {
    width: 15px;
    height: 15px;
    border: 2px solid var(--divider-color);
    border-top-color: var(--primary-color);
    border-radius: 50%;
    animation: spotterr-spin 0.75s linear infinite;
    flex-shrink: 0;
  }

  @keyframes spotterr-spin {
    to {
      transform: rotate(360deg);
    }
  }

  .results-list {
    display: flex;
    flex-direction: column;
  }

  .result-row {
    display: flex;
    gap: 12px;
    padding: 12px 0;
    border-top: 1px solid var(--divider-color);
    align-items: flex-start;
  }

  .result-row:first-child {
    padding-top: 4px;
    border-top: none;
  }

  .result-row:last-child {
    padding-bottom: 2px;
  }

  .poster-wrap {
    width: 56px;
    height: 84px;
    border-radius: 8px;
    overflow: hidden;
    flex-shrink: 0;
    background: color-mix(in srgb, var(--divider-color) 45%, transparent);
    border: 1px solid var(--divider-color);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .poster-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .poster-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    width: 100%;
    height: 100%;
    padding: 4px;
    box-sizing: border-box;
    text-align: center;
    color: var(--secondary-text-color);
    font-size: 0.65rem;
    line-height: 1.15;
  }

  .poster-placeholder svg {
    width: 20px;
    height: 20px;
    fill: currentColor;
    opacity: 0.7;
  }

  .result-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .result-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px;
  }

  .result-title {
    font-size: 0.96rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--primary-text-color);
    word-break: break-word;
  }

  .result-year {
    font-size: 0.8125rem;
    color: var(--secondary-text-color);
  }

  .meta-badges {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .badge {
    font-size: 0.72rem;
    font-weight: 600;
    line-height: 1.2;
    padding: 2px 7px;
    border-radius: 6px;
    border: 1px solid var(--divider-color);
    color: var(--secondary-text-color);
    background: color-mix(in srgb, var(--divider-color) 22%, transparent);
  }

  .badge-status-warning {
    color: var(--warning-color);
    border-color: color-mix(in srgb, var(--warning-color) 55%, transparent);
    background: color-mix(in srgb, var(--warning-color) 12%, transparent);
  }

  .badge-status-info {
    color: var(--primary-color);
    border-color: color-mix(in srgb, var(--primary-color) 55%, transparent);
    background: color-mix(in srgb, var(--primary-color) 12%, transparent);
  }

  .badge-status-success {
    color: var(--success-color);
    border-color: color-mix(in srgb, var(--success-color) 55%, transparent);
    background: color-mix(in srgb, var(--success-color) 12%, transparent);
  }

  .result-overview {
    margin: 0;
    font-size: 0.8125rem;
    line-height: 1.4;
    color: var(--secondary-text-color);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .actions-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 2px;
  }

  .custom-season-box {
    margin-top: 4px;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--divider-color);
    background: color-mix(in srgb, var(--divider-color) 14%, transparent);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .custom-season-form {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .season-input {
    flex: 1;
    min-width: 0;
    box-sizing: border-box;
    padding: 7px 10px;
    font: inherit;
    font-size: 0.8125rem;
    color: var(--primary-text-color);
    background: var(--card-background-color, var(--ha-card-background));
    border: 1px solid var(--divider-color);
    border-radius: 8px;
    outline: none;
  }

  .season-input::placeholder {
    color: var(--secondary-text-color);
  }

  .season-input:focus {
    border-color: var(--primary-color);
  }

  .inline-error {
    font-size: 0.78rem;
    line-height: 1.35;
    color: var(--error-color);
  }

  .inline-success {
    font-size: 0.8rem;
    font-weight: 600;
    line-height: 1.35;
    color: var(--success-color);
    padding: 6px 9px;
    border-radius: 8px;
    border: 1px solid color-mix(in srgb, var(--success-color) 55%, transparent);
    background: color-mix(in srgb, var(--success-color) 12%, transparent);
  }

  .confirm-bar {
    margin-top: 4px;
    padding: 9px 10px;
    border-radius: 8px;
    border: 1px solid color-mix(in srgb, var(--primary-color) 55%, transparent);
    background: color-mix(in srgb, var(--primary-color) 10%, transparent);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .confirm-text {
    font-size: 0.825rem;
    line-height: 1.35;
    color: var(--primary-text-color);
  }

  .confirm-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: flex-end;
  }
`;

const BaseElement = typeof HTMLElement !== "undefined" ? HTMLElement : class {};

export class SpotterrCard extends BaseElement {
  static getStubConfig() {
    return {
      title: DEFAULT_TITLE,
      max_results: DEFAULT_MAX_RESULTS,
    };
  }

  static getConfigForm() {
    return {
      schema: [
        {
          name: "title",
          default: DEFAULT_TITLE,
          selector: {
            text: {},
          },
        },
        {
          name: "config_entry_id",
          selector: {
            config_entry: {
              integration: "overseerr",
            },
          },
        },
        {
          name: "max_results",
          default: DEFAULT_MAX_RESULTS,
          selector: {
            number: {
              min: MIN_MAX_RESULTS,
              max: MAX_MAX_RESULTS,
              mode: "box",
            },
          },
        },
      ],
      computeLabel: (schema) => {
        const labels = {
          title: "Titel",
          config_entry_id: "Seerr-instantie",
          max_results: "Maximaal aantal resultaten",
        };
        return labels[schema.name] ?? schema.name;
      },
      computeHelper: (schema) => {
        const helpers = {
          title: "Optionele koptekst van de kaart (standaard: Spotterr).",
          config_entry_id:
            "Optioneel. Laat leeg om automatisch de eerste geladen Seerr-integratie te gebruiken.",
          max_results: "Maximaal aantal getoonde zoekresultaten (1 t/m 20, standaard 8).",
        };
        return helpers[schema.name] ?? undefined;
      },
    };
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._hass = null;
    this._config = {
      title: DEFAULT_TITLE,
      config_entry_id: "",
      max_results: DEFAULT_MAX_RESULTS,
    };

    this._autoEntryAttempted = false;
    this._autoEntryPromise = null;
    this._resolvedEntryId = "";
    this._entryError = "";

    this._query = "";
    this._lastSearchedQuery = "";
    this._activeFilter = "all";
    this._isSearching = false;
    this._searchError = "";
    this._hasSearched = false;
    this._results = [];
    this._searchRequestSeq = 0;

    /** @type {Map<string, { customOpen: boolean, customDraft: string, customError: string, pendingConfirm: { seasons?: number[] } | null, submitting: boolean, successMessage: string, requestError: string, movieRequested: boolean }>} */
    this._itemStates = new Map();

    this._shellBuilt = false;
    this._refs = {};
  }

  setConfig(config) {
    if (!config || typeof config !== "object") {
      throw new Error("Ongeldige kaartconfiguratie voor Spotterr.");
    }

    const title =
      config.title === undefined || config.title === null
        ? DEFAULT_TITLE
        : String(config.title).trim();

    const configEntryId =
      typeof config.config_entry_id === "string"
        ? config.config_entry_id.trim()
        : "";

    const maxResults = normalizeMaxResults(config.max_results);
    const prevConfiguredEntryId = this._config.config_entry_id;

    this._config = {
      title,
      config_entry_id: configEntryId,
      max_results: maxResults,
    };

    if (configEntryId) {
      this._entryError = "";
    } else if (prevConfiguredEntryId && !this._resolvedEntryId) {
      this._autoEntryAttempted = false;
      this._entryError = "";
    }

    this._ensureShell();
    this._renderHeader();
    this._renderEntryBanner();
    this._renderResultsArea();

    if (!configEntryId && this._hass && !this._autoEntryAttempted) {
      this._resolveConfigEntryId();
    }
  }

  set hass(hass) {
    this._hass = hass;
    if (
      hass &&
      !this._config.config_entry_id &&
      !this._autoEntryAttempted &&
      !this._autoEntryPromise
    ) {
      this._resolveConfigEntryId();
    }
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    const visibleCount = this._getVisibleResults().length;
    if (visibleCount === 0) {
      return 3;
    }
    return Math.min(20, 3 + visibleCount * 2);
  }

  connectedCallback() {
    this._ensureShell();
    this._renderAll();
  }

  _getActiveConfigEntryId() {
    return this._config.config_entry_id || this._resolvedEntryId || "";
  }

  async _resolveConfigEntryId() {
    if (
      this._config.config_entry_id ||
      this._autoEntryAttempted ||
      this._autoEntryPromise ||
      !this._hass ||
      typeof this._hass.callWS !== "function"
    ) {
      return this._getActiveConfigEntryId();
    }

    this._autoEntryAttempted = true;
    this._autoEntryPromise = (async () => {
      try {
        const entries = await this._hass.callWS({
          type: "config_entries/get",
          domain: "overseerr",
        });

        if (this._config.config_entry_id) {
          this._entryError = "";
          return this._config.config_entry_id;
        }

        const loadedEntry = Array.isArray(entries)
          ? entries.find(
              (entry) =>
                entry &&
                entry.state === "loaded" &&
                typeof entry.entry_id === "string" &&
                entry.entry_id.trim()
            )
          : null;

        if (loadedEntry) {
          this._resolvedEntryId = loadedEntry.entry_id.trim();
          this._entryError = "";
        } else {
          this._resolvedEntryId = "";
          this._entryError =
            "Geen geladen Seerr-integratie gevonden. Selecteer een Seerr-instantie in de kaartinstellingen.";
        }
      } catch (_err) {
        if (!this._config.config_entry_id) {
          this._resolvedEntryId = "";
          this._entryError =
            "Kon de Seerr-instantie niet automatisch ophalen (mogelijk geen beheerdersrechten of geen Seerr-integratie). Selecteer een Seerr-instantie in de kaartinstellingen.";
        }
      } finally {
        this._autoEntryPromise = null;
        this._renderEntryBanner();
      }
      return this._getActiveConfigEntryId();
    })();

    return this._autoEntryPromise;
  }

  _getItemState(key) {
    let state = this._itemStates.get(key);
    if (!state) {
      state = {
        customOpen: false,
        customDraft: "",
        customError: "",
        pendingConfirm: null,
        submitting: false,
        successMessage: "",
        requestError: "",
        movieRequested: false,
      };
      this._itemStates.set(key, state);
    }
    return state;
  }

  _getVisibleResults() {
    const filtered = this._results.filter((item) => {
      if (this._activeFilter === "all") {
        return true;
      }
      return item.mediaType === this._activeFilter;
    });
    return filtered.slice(0, this._config.max_results);
  }

  _ensureShell() {
    if (this._shellBuilt || !this.shadowRoot) {
      return;
    }

    const styleEl = document.createElement("style");
    styleEl.textContent = CARD_STYLES;

    const card = document.createElement("ha-card");
    const inner = document.createElement("div");
    inner.className = "card-inner";

    // Header
    const header = document.createElement("div");
    header.className = "card-header";
    const titleEl = document.createElement("h2");
    titleEl.className = "card-title";
    header.appendChild(titleEl);

    // Entry notice banner
    const entryBanner = document.createElement("div");
    entryBanner.hidden = true;

    // Search form
    const searchForm = document.createElement("form");
    searchForm.className = "search-form";
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this._performSearch();
    });

    const inputWrap = document.createElement("div");
    inputWrap.className = "search-input-wrap";

    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.className = "search-input";
    searchInput.placeholder = "Zoek een film of serie...";
    searchInput.setAttribute("aria-label", "Zoek een film of serie");
    searchInput.setAttribute("enterkeyhint", "search");
    searchInput.autocomplete = "off";
    searchInput.addEventListener("input", () => {
      this._query = searchInput.value;
      this._updateSearchControls();
    });

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "clear-btn";
    clearBtn.textContent = "×";
    clearBtn.hidden = true;
    clearBtn.setAttribute("aria-label", "Zoekveld wissen");
    clearBtn.addEventListener("click", () => {
      this._query = "";
      searchInput.value = "";
      this._searchError = "";
      this._hasSearched = false;
      this._lastSearchedQuery = "";
      this._results = [];
      this._itemStates.clear();
      this._updateSearchControls();
      this._renderResultsArea();
      searchInput.focus();
    });

    inputWrap.appendChild(searchInput);
    inputWrap.appendChild(clearBtn);

    const searchBtn = document.createElement("button");
    searchBtn.type = "submit";
    searchBtn.className = "btn btn-primary";
    searchBtn.textContent = "Zoeken";

    searchForm.appendChild(inputWrap);
    searchForm.appendChild(searchBtn);

    // Filter chips
    const filterBar = document.createElement("div");
    filterBar.className = "filter-bar";
    filterBar.setAttribute("role", "group");
    filterBar.setAttribute("aria-label", "Filter zoekresultaten");

    const filterButtons = new Map();
    const filterDefs = [
      { id: "all", label: "Alles" },
      { id: "tv", label: "Series" },
      { id: "movie", label: "Films" },
    ];

    for (const def of filterDefs) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = def.label;
      chip.setAttribute("aria-pressed", def.id === this._activeFilter ? "true" : "false");
      chip.addEventListener("click", () => {
        if (this._activeFilter === def.id) {
          return;
        }
        this._activeFilter = def.id;
        this._renderFilterChips();
        this._renderResultsArea();
      });
      filterBar.appendChild(chip);
      filterButtons.set(def.id, chip);
    }

    // Dynamic results & state area
    const resultsArea = document.createElement("div");

    inner.appendChild(header);
    inner.appendChild(entryBanner);
    inner.appendChild(searchForm);
    inner.appendChild(filterBar);
    inner.appendChild(resultsArea);

    card.appendChild(inner);
    this.shadowRoot.replaceChildren(styleEl, card);

    this._refs = {
      header,
      titleEl,
      entryBanner,
      searchInput,
      clearBtn,
      searchBtn,
      filterButtons,
      resultsArea,
    };
    this._shellBuilt = true;
  }

  _renderAll() {
    this._renderHeader();
    this._renderEntryBanner();
    this._updateSearchControls();
    this._renderFilterChips();
    this._renderResultsArea();
  }

  _renderHeader() {
    if (!this._shellBuilt) {
      return;
    }
    const hasTitle = Boolean(this._config.title);
    this._refs.header.hidden = !hasTitle;
    this._refs.titleEl.textContent = this._config.title;
  }

  _renderEntryBanner() {
    if (!this._shellBuilt) {
      return;
    }
    const banner = this._refs.entryBanner;
    if (this._entryError && !this._getActiveConfigEntryId()) {
      banner.hidden = false;
      banner.className = "notice notice-warning";
      banner.textContent = this._entryError;
    } else {
      banner.hidden = true;
      banner.textContent = "";
    }
  }

  _updateSearchControls() {
    if (!this._shellBuilt) {
      return;
    }
    const hasText = this._query.length > 0;
    this._refs.clearBtn.hidden = !hasText;
    this._refs.searchBtn.disabled = this._isSearching || !this._query.trim();
    this._refs.searchBtn.textContent = this._isSearching ? "Zoeken..." : "Zoeken";
  }

  _renderFilterChips() {
    if (!this._shellBuilt) {
      return;
    }
    for (const [id, chip] of this._refs.filterButtons.entries()) {
      chip.setAttribute("aria-pressed", id === this._activeFilter ? "true" : "false");
    }
  }

  async _performSearch() {
    const trimmedQuery = this._query.trim();
    if (!trimmedQuery) {
      return;
    }

    if (!this._hass || typeof this._hass.callWS !== "function") {
      this._searchError = "Geen actieve verbinding met Home Assistant.";
      this._renderResultsArea();
      return;
    }

    let entryId = this._getActiveConfigEntryId();
    if (!entryId && this._autoEntryPromise) {
      entryId = await this._autoEntryPromise;
    } else if (!entryId && !this._autoEntryAttempted) {
      entryId = await this._resolveConfigEntryId();
    }

    if (!entryId) {
      this._searchError =
        this._entryError ||
        "Selecteer eerst een Seerr-instantie in de kaartinstellingen.";
      this._renderResultsArea();
      return;
    }

    const requestSeq = ++this._searchRequestSeq;
    this._isSearching = true;
    this._searchError = "";
    this._hasSearched = true;
    this._lastSearchedQuery = trimmedQuery;
    this._itemStates.clear();
    this._updateSearchControls();
    this._renderResultsArea();

    try {
      const res = await this._hass.callWS({
        type: "call_service",
        domain: "overseerr",
        service: "search_media",
        service_data: {
          config_entry_id: entryId,
          query: trimmedQuery,
        },
        return_response: true,
      });

      if (requestSeq !== this._searchRequestSeq) {
        return;
      }

      const rawList = res?.response?.results ?? res?.results ?? [];
      const items = Array.isArray(rawList)
        ? rawList.map((raw) => normalizeMediaItem(raw)).filter(Boolean)
        : [];

      this._results = items;
      this._searchError = "";
    } catch (err) {
      if (requestSeq !== this._searchRequestSeq) {
        return;
      }
      this._results = [];
      this._searchError = extractErrorMessage(
        err,
        "Zoeken in Seerr is mislukt. Controleer de Seerr-integratie in Home Assistant."
      );
    } finally {
      if (requestSeq === this._searchRequestSeq) {
        this._isSearching = false;
        this._updateSearchControls();
        this._renderResultsArea();
      }
    }
  }

  _renderResultsArea() {
    if (!this._shellBuilt) {
      return;
    }
    const container = this._refs.resultsArea;

    if (this._isSearching) {
      const box = document.createElement("div");
      box.className = "state-box";
      const spinner = document.createElement("span");
      spinner.className = "spinner";
      spinner.setAttribute("aria-hidden", "true");
      const label = document.createElement("span");
      label.textContent = "Zoeken in Seerr...";
      box.appendChild(spinner);
      box.appendChild(label);
      container.replaceChildren(box);
      return;
    }

    if (this._searchError) {
      const errBox = document.createElement("div");
      errBox.className = "notice notice-error";
      errBox.textContent = this._searchError;
      container.replaceChildren(errBox);
      return;
    }

    if (!this._hasSearched) {
      const emptyBox = document.createElement("div");
      emptyBox.className = "state-box";
      emptyBox.textContent = "Typ een titel en druk op Enter of klik op Zoeken.";
      container.replaceChildren(emptyBox);
      return;
    }

    const visible = this._getVisibleResults();
    if (visible.length === 0) {
      const emptyBox = document.createElement("div");
      emptyBox.className = "state-box";
      if (this._results.length === 0) {
        emptyBox.textContent = `Geen resultaten gevonden voor "${this._lastSearchedQuery}".`;
      } else if (this._activeFilter === "tv") {
        emptyBox.textContent = `Geen series gevonden voor "${this._lastSearchedQuery}".`;
      } else {
        emptyBox.textContent = `Geen films gevonden voor "${this._lastSearchedQuery}".`;
      }
      container.replaceChildren(emptyBox);
      return;
    }

    const list = document.createElement("div");
    list.className = "results-list";

    for (const item of visible) {
      list.appendChild(this._createResultRow(item));
    }

    container.replaceChildren(list);
  }

  _createPosterElement(item) {
    const wrap = document.createElement("div");
    wrap.className = "poster-wrap";

    const buildPlaceholder = () => {
      const placeholder = document.createElement("div");
      placeholder.className = "poster-placeholder";
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute(
        "d",
        item.mediaType === "tv"
          ? "M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z"
          : "M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"
      );
      svg.appendChild(path);
      const caption = document.createElement("span");
      caption.textContent = "Geen poster";
      placeholder.appendChild(svg);
      placeholder.appendChild(caption);
      return placeholder;
    };

    if (item.posterUrl) {
      const img = document.createElement("img");
      img.className = "poster-img";
      img.src = item.posterUrl;
      img.alt = item.title;
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", () => {
        wrap.replaceChildren(buildPlaceholder());
      });
      wrap.appendChild(img);
    } else {
      wrap.appendChild(buildPlaceholder());
    }

    return wrap;
  }

  _createResultRow(item) {
    const state = this._getItemState(item.key);
    const row = document.createElement("div");
    row.className = "result-row";

    row.appendChild(this._createPosterElement(item));

    const body = document.createElement("div");
    body.className = "result-body";

    // Heading: title + year
    const heading = document.createElement("div");
    heading.className = "result-heading";
    const titleSpan = document.createElement("span");
    titleSpan.className = "result-title";
    titleSpan.textContent = item.title;
    heading.appendChild(titleSpan);

    if (item.year) {
      const yearSpan = document.createElement("span");
      yearSpan.className = "result-year";
      yearSpan.textContent = item.year;
      heading.appendChild(yearSpan);
    }
    body.appendChild(heading);

    // Metadata badges: Serie/Film + optional status badge
    const badges = document.createElement("div");
    badges.className = "meta-badges";

    const typeBadge = document.createElement("span");
    typeBadge.className = "badge";
    typeBadge.textContent = item.mediaType === "tv" ? "Serie" : "Film";
    badges.appendChild(typeBadge);

    if (item.status) {
      const statusBadge = document.createElement("span");
      statusBadge.className = `badge badge-status-${item.status.tone}`;
      statusBadge.textContent = item.status.label;
      badges.appendChild(statusBadge);
    }
    body.appendChild(badges);

    // Overview (max 2 lines)
    if (item.overview) {
      const overviewEl = document.createElement("p");
      overviewEl.className = "result-overview";
      overviewEl.textContent = item.overview;
      body.appendChild(overviewEl);
    }

    // Action buttons
    const actionsRow = document.createElement("div");
    actionsRow.className = "actions-row";

    if (item.mediaType === "movie") {
      const requestBtn = document.createElement("button");
      requestBtn.type = "button";
      requestBtn.className = "btn btn-primary btn-compact";

      const blockedByStatus = isMovieRequestBlocked(item.status);
      if (state.movieRequested) {
        requestBtn.textContent = "Aangevraagd";
        requestBtn.disabled = true;
      } else if (blockedByStatus) {
        requestBtn.textContent = item.status.label;
        requestBtn.disabled = true;
      } else {
        requestBtn.textContent = "Aanvragen";
        requestBtn.disabled = state.submitting;
        requestBtn.addEventListener("click", () => {
          state.requestError = "";
          state.successMessage = "";
          state.pendingConfirm = {};
          this._renderResultsArea();
        });
      }
      actionsRow.appendChild(requestBtn);
    } else {
      // TV series: Season 1 primary + Other season secondary (NEVER an "All seasons" button)
      const season1Btn = document.createElement("button");
      season1Btn.type = "button";
      season1Btn.className = "btn btn-primary btn-compact";
      season1Btn.textContent = "Seizoen 1";
      season1Btn.disabled = state.submitting;
      season1Btn.addEventListener("click", () => {
        state.customOpen = false;
        state.customError = "";
        state.requestError = "";
        state.successMessage = "";
        state.pendingConfirm = { seasons: [1] };
        this._renderResultsArea();
      });

      const otherSeasonBtn = document.createElement("button");
      otherSeasonBtn.type = "button";
      otherSeasonBtn.className = "btn btn-compact";
      otherSeasonBtn.textContent = "Ander seizoen";
      otherSeasonBtn.disabled = state.submitting;
      otherSeasonBtn.setAttribute("aria-expanded", state.customOpen ? "true" : "false");
      otherSeasonBtn.addEventListener("click", () => {
        state.customOpen = !state.customOpen;
        state.customError = "";
        state.requestError = "";
        if (state.customOpen) {
          state.pendingConfirm = null;
        }
        this._renderResultsArea();
      });

      actionsRow.appendChild(season1Btn);
      actionsRow.appendChild(otherSeasonBtn);
    }

    body.appendChild(actionsRow);

    // Custom season selector for TV series
    if (item.mediaType === "tv" && state.customOpen) {
      const customBox = document.createElement("div");
      customBox.className = "custom-season-box";

      const customForm = document.createElement("form");
      customForm.className = "custom-season-form";

      const seasonInput = document.createElement("input");
      seasonInput.type = "text";
      seasonInput.className = "season-input";
      seasonInput.placeholder = "bijv. 2 of 2, 3";
      seasonInput.value = state.customDraft;
      seasonInput.disabled = state.submitting;
      seasonInput.setAttribute("aria-label", `Seizoenen kiezen voor ${item.title}`);
      seasonInput.autocomplete = "off";

      const errorEl = document.createElement("div");
      errorEl.className = "inline-error";
      errorEl.hidden = !state.customError;
      errorEl.textContent = state.customError;

      seasonInput.addEventListener("input", () => {
        state.customDraft = seasonInput.value;
        if (state.customError) {
          state.customError = "";
          errorEl.hidden = true;
          errorEl.textContent = "";
        }
      });

      const chooseBtn = document.createElement("button");
      chooseBtn.type = "submit";
      chooseBtn.className = "btn btn-primary btn-compact";
      chooseBtn.textContent = "Kiezen";
      chooseBtn.disabled = state.submitting;

      customForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const parsed = parseSeasonsInput(state.customDraft);
        if (!parsed.valid) {
          state.customError = parsed.error;
          state.pendingConfirm = null;
          errorEl.hidden = false;
          errorEl.textContent = parsed.error;
          return;
        }
        state.customError = "";
        state.requestError = "";
        state.successMessage = "";
        state.pendingConfirm = { seasons: parsed.seasons };
        this._renderResultsArea();
      });

      customForm.appendChild(seasonInput);
      customForm.appendChild(chooseBtn);
      customBox.appendChild(customForm);
      customBox.appendChild(errorEl);
      body.appendChild(customBox);
    }

    // Mandatory inline confirmation bar before sending any request
    if (state.pendingConfirm) {
      const confirmBar = document.createElement("div");
      confirmBar.className = "confirm-bar";

      const confirmText = document.createElement("div");
      confirmText.className = "confirm-text";

      if (item.mediaType === "tv") {
        const seasonsLabel = formatSeasonsLabel(state.pendingConfirm.seasons);
        confirmText.textContent = `Wil je ${item.title} (${seasonsLabel}) aanvragen?`;
      } else {
        confirmText.textContent = `Wil je ${item.title} aanvragen?`;
      }

      const confirmActions = document.createElement("div");
      confirmActions.className = "confirm-actions";

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn btn-compact";
      cancelBtn.textContent = "Annuleren";
      cancelBtn.disabled = state.submitting;
      cancelBtn.addEventListener("click", () => {
        if (state.submitting) {
          return;
        }
        state.pendingConfirm = null;
        state.requestError = "";
        this._renderResultsArea();
      });

      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "btn btn-confirm btn-compact";
      confirmBtn.disabled = state.submitting;

      if (state.submitting) {
        const spinner = document.createElement("span");
        spinner.className = "spinner";
        spinner.setAttribute("aria-hidden", "true");
        const label = document.createElement("span");
        label.textContent = "Versturen...";
        confirmBtn.appendChild(spinner);
        confirmBtn.appendChild(label);
      } else {
        confirmBtn.textContent = "Bevestigen";
      }

      confirmBtn.addEventListener("click", () => {
        this._submitRequest(item, state.pendingConfirm.seasons);
      });

      confirmActions.appendChild(cancelBtn);
      confirmActions.appendChild(confirmBtn);
      confirmBar.appendChild(confirmText);
      confirmBar.appendChild(confirmActions);
      body.appendChild(confirmBar);
    }

    // Inline feedback messages
    if (state.successMessage) {
      const successEl = document.createElement("div");
      successEl.className = "inline-success";
      successEl.textContent = state.successMessage;
      body.appendChild(successEl);
    }

    if (state.requestError) {
      const errEl = document.createElement("div");
      errEl.className = "inline-error";
      errEl.textContent = state.requestError;
      body.appendChild(errEl);
    }

    row.appendChild(body);
    return row;
  }

  async _submitRequest(item, seasons) {
    const state = this._getItemState(item.key);
    if (state.submitting) {
      return;
    }

    if (!this._hass || typeof this._hass.callWS !== "function") {
      state.requestError = "Geen actieve verbinding met Home Assistant.";
      this._renderResultsArea();
      return;
    }

    let entryId = this._getActiveConfigEntryId();
    if (!entryId && this._autoEntryPromise) {
      entryId = await this._autoEntryPromise;
    }

    let payload;
    try {
      payload = buildRequestPayload({
        configEntryId: entryId,
        mediaType: item.mediaType,
        mediaId: item.mediaId,
        seasons,
      });

      // Double safety brake directly before the WebSocket call
      if (
        payload.media_type === "tv" &&
        (!Array.isArray(payload.seasons) ||
          payload.seasons.length === 0 ||
          !payload.seasons.every((s) => Number.isSafeInteger(s) && s >= 1))
      ) {
        throw new Error(
          "Veiligheidscontrole: voor een serie moet minimaal één geldig seizoen worden opgegeven."
        );
      }
    } catch (err) {
      state.requestError = extractErrorMessage(
        err,
        "Ongeldige aanvraaggegevens. Aanvraag niet verstuurd."
      );
      this._renderResultsArea();
      return;
    }

    state.submitting = true;
    state.requestError = "";
    state.successMessage = "";
    this._renderResultsArea();

    try {
      await this._hass.callWS({
        type: "call_service",
        domain: "overseerr",
        service: "request_media",
        service_data: payload,
      });

      state.pendingConfirm = null;
      state.customOpen = false;
      state.customDraft = "";
      state.customError = "";
      state.requestError = "";

      if (item.mediaType === "tv") {
        state.successMessage = `${formatSeasonsLabel(payload.seasons)} aangevraagd`;
      } else {
        state.movieRequested = true;
        state.successMessage = "Film aangevraagd";
      }
    } catch (err) {
      state.requestError = extractErrorMessage(
        err,
        "Aanvraag mislukt. Controleer of CSRF Protection uit staat in Seerr."
      );
    } finally {
      state.submitting = false;
      this._renderResultsArea();
    }
  }
}

if (typeof customElements !== "undefined" && !customElements.get(CARD_TAG)) {
  customElements.define(CARD_TAG, SpotterrCard);
}

if (typeof window !== "undefined") {
  window.customCards = window.customCards || [];
  if (!window.customCards.some((card) => card && card.type === CARD_TAG)) {
    window.customCards.push({
      type: CARD_TAG,
      name: "Spotterr",
      description:
        "Zoek films en series in Seerr en vraag gericht losse seizoenen aan.",
      preview: true,
    });
  }
}
