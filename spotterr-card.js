export const CARD_VERSION = "0.2.0";
const CARD_TAG = "spotterr-card";
const DEFAULT_TITLE = "Spotterr";
const DEFAULT_MAX_RESULTS = 8;
const DEFAULT_DETAILS_REST_COMMAND = "spotterr_media_details";
const MIN_MAX_RESULTS = 1;
const MAX_MAX_RESULTS = 20;
const MAX_DETAIL_CONCURRENCY = 3;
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
 * Normalize raw Seerr media status (number or string) to a canonical code.
 * @param {unknown} rawStatus
 * @returns {"unknown" | "pending" | "processing" | "partially_available" | "available" | null}
 */
export function normalizeMediaStatusCode(rawStatus) {
  if (rawStatus === null || rawStatus === undefined || rawStatus === "") {
    return null;
  }

  const normalized =
    typeof rawStatus === "number"
      ? rawStatus
      : String(rawStatus).trim().toLowerCase();

  if (normalized === 1 || normalized === "1" || normalized === "unknown") {
    return "unknown";
  }
  if (normalized === 2 || normalized === "2" || normalized === "pending") {
    return "pending";
  }
  if (normalized === 3 || normalized === "3" || normalized === "processing") {
    return "processing";
  }
  if (
    normalized === 4 ||
    normalized === "4" ||
    normalized === "partially_available" ||
    normalized === "partially available"
  ) {
    return "partially_available";
  }
  if (normalized === 5 || normalized === "5" || normalized === "available") {
    return "available";
  }

  return null;
}

/**
 * Defensively map Seerr media_info.status (numeric or string) to Dutch display info.
 * @param {unknown} rawStatus
 * @param {{ context?: "search" | "requests", showNotDownloaded?: boolean }} [options]
 * @returns {{ code: string, label: string, tone: string } | null}
 */
export function mapMediaStatus(rawStatus, options = {}) {
  const { context = "search", showNotDownloaded = false } = options;
  const code = normalizeMediaStatusCode(rawStatus);

  if (code === "pending") {
    return { code: "pending", label: "In afwachting", tone: "pending" };
  }
  if (code === "processing") {
    return { code: "processing", label: "In behandeling", tone: "warning" };
  }
  if (code === "partially_available") {
    return { code: "partially_available", label: "Gedeeltelijk", tone: "partial" };
  }
  if (code === "available") {
    return {
      code: "available",
      label: context === "requests" ? "Beschikbaar" : "Gedownload",
      tone: "success",
    };
  }
  if (showNotDownloaded && (code === null || code === "unknown")) {
    return { code: "not_downloaded", label: "Niet gedownload", tone: "neutral" };
  }

  return null;
}

/**
 * Map a Seerr request + media status combination to display info and filter bucket.
 * @param {unknown} requestStatus
 * @param {unknown} mediaStatus
 * @returns {{ code: string, label: string, tone: string, filterBucket: string }}
 */
export function mapRequestStatus(requestStatus, mediaStatus) {
  const mediaCode = normalizeMediaStatusCode(mediaStatus);
  const reqNorm =
    requestStatus === null || requestStatus === undefined || requestStatus === ""
      ? null
      : typeof requestStatus === "number"
        ? requestStatus
        : String(requestStatus).trim().toLowerCase();

  if (reqNorm === 3 || reqNorm === "3" || reqNorm === "declined") {
    return {
      code: "declined",
      label: "Afgewezen",
      tone: "error",
      filterBucket: "other",
    };
  }
  if (reqNorm === 4 || reqNorm === "4" || reqNorm === "failed") {
    return {
      code: "failed",
      label: "Mislukt",
      tone: "error",
      filterBucket: "other",
    };
  }

  if (mediaCode === "available" || reqNorm === 5 || reqNorm === "5" || reqNorm === "completed") {
    return {
      code: "available",
      label: "Beschikbaar",
      tone: "success",
      filterBucket: "available",
    };
  }
  if (reqNorm === 1 || reqNorm === "1" || reqNorm === "pending") {
    return {
      code: "pending",
      label: "In afwachting",
      tone: "pending",
      filterBucket: "pending",
    };
  }
  if (mediaCode === "partially_available") {
    return {
      code: "partially_available",
      label: "Gedeeltelijk",
      tone: "partial",
      filterBucket: "processing",
    };
  }
  if (mediaCode === "processing") {
    return {
      code: "processing",
      label: "In behandeling",
      tone: "warning",
      filterBucket: "processing",
    };
  }
  if (mediaCode === "pending") {
    return {
      code: "pending",
      label: "In afwachting",
      tone: "pending",
      filterBucket: "pending",
    };
  }
  if (reqNorm === 2 || reqNorm === "2" || reqNorm === "approved") {
    return {
      code: "processing",
      label: "In behandeling",
      tone: "warning",
      filterBucket: "processing",
    };
  }

  return {
    code: "pending",
    label: "In afwachting",
    tone: "pending",
    filterBucket: "pending",
  };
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
 * Parse a positive finite vote average.
 * @param {unknown} rawScore
 * @returns {number | null}
 */
function parseVoteAverage(rawScore) {
  if (rawScore === null || rawScore === undefined || rawScore === "") {
    return null;
  }
  const num = Number(rawScore);
  if (!Number.isFinite(num) || num <= 0) {
    return null;
  }
  return num;
}

/**
 * Format TMDB vote average in Dutch notation with 1 decimal (e.g. "★ 7,3").
 * @param {number | null} score
 * @returns {string}
 */
export function formatVoteAverage(score) {
  if (typeof score !== "number" || !Number.isFinite(score) || score <= 0) {
    return "";
  }
  return `★ ${score.toFixed(1).replace(".", ",")}`;
}

/**
 * Format movie runtime in minutes (e.g. "2u 4m" or "45 min").
 * @param {number | null} minutes
 * @returns {string}
 */
export function formatRuntime(minutes) {
  if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes < 1) {
    return "";
  }
  const total = Math.round(minutes);
  if (total < 60) {
    return `${total} min`;
  }
  const hours = Math.floor(total / 60);
  const rem = total % 60;
  return rem > 0 ? `${hours}u ${rem}m` : `${hours}u`;
}

/**
 * Format regular season count in Dutch (e.g. "1 seizoen" or "5 seizoenen").
 * @param {number | null} count
 * @returns {string}
 */
export function formatSeasonCount(count) {
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 1) {
    return "";
  }
  return count === 1 ? "1 seizoen" : `${count} seizoenen`;
}

/**
 * Format an ISO date string into a compact Dutch date (e.g. "15 jan 2026").
 * @param {unknown} rawDate
 * @returns {string}
 */
export function formatDutchDate(rawDate) {
  if (typeof rawDate !== "string" || !rawDate.trim()) {
    return "";
  }
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  try {
    return new Intl.DateTimeFormat("nl-NL", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch (_err) {
    return rawDate.slice(0, 10);
  }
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
  const voteAverage = parseVoteAverage(raw.vote_average ?? raw.voteAverage);
  const mediaInfo = raw.media_info ?? raw.mediaInfo ?? null;
  const rawStatus =
    mediaInfo && typeof mediaInfo === "object" ? mediaInfo.status : null;
  const status = mapMediaStatus(rawStatus, { context: "search" });

  return {
    key: `${mediaType}:${mediaId}`,
    mediaId,
    mediaType,
    title,
    year,
    posterUrl,
    overview,
    voteAverage,
    runtime: null,
    seasonCount: null,
    seasons: null,
    detailLoaded: false,
    rawStatus,
    status,
  };
}

/**
 * Defensively parse a rest_command details response from Home Assistant.
 * Skips non-200 HTTP responses and invalid JSON cleanly.
 * @param {unknown} response
 * @param {"movie" | "tv"} mediaType
 * @returns {object | null}
 */
export function parseDetailsResponse(response, mediaType) {
  if (!response || typeof response !== "object") {
    return null;
  }

  const payload =
    response.response && typeof response.response === "object"
      ? response.response
      : response;

  const httpStatus = payload.status;
  if (httpStatus !== undefined && Number(httpStatus) !== 200) {
    return null;
  }

  const rawContent = payload.content;
  if (rawContent === undefined || rawContent === null || rawContent === "") {
    return null;
  }

  let data = rawContent;
  if (typeof rawContent === "string") {
    try {
      data = JSON.parse(rawContent);
    } catch (_err) {
      return null;
    }
  }

  if (!data || typeof data !== "object") {
    return null;
  }

  const primaryTitle =
    mediaType === "movie"
      ? data.title ?? data.originalTitle ?? data.original_title ?? data.name
      : data.name ?? data.originalName ?? data.original_name ?? data.title;
  const title =
    typeof primaryTitle === "string" && primaryTitle.trim()
      ? primaryTitle.trim()
      : "";

  const rawDate =
    mediaType === "movie"
      ? data.releaseDate ?? data.release_date ?? data.firstAirDate ?? data.first_air_date
      : data.firstAirDate ?? data.first_air_date ?? data.releaseDate ?? data.release_date;

  const year = extractYear(rawDate);
  const posterUrl = buildPosterUrl(data.posterPath ?? data.poster_path);
  const overview = typeof data.overview === "string" ? data.overview.trim() : "";
  const voteAverage = parseVoteAverage(data.voteAverage ?? data.vote_average);
  const runtime =
    mediaType === "movie" ? parsePositiveInt(data.runtime) : null;

  const mediaInfo = data.mediaInfo ?? data.media_info ?? null;
  const rawMediaStatus =
    mediaInfo && typeof mediaInfo === "object" ? mediaInfo.status : null;
  const mediaStatusCode = normalizeMediaStatusCode(rawMediaStatus);

  let seasons = null;
  let seasonCount = null;

  if (mediaType === "tv") {
    const statusBySeason = new Map();
    const infoSeasons =
      mediaInfo && typeof mediaInfo === "object" && Array.isArray(mediaInfo.seasons)
        ? mediaInfo.seasons
        : [];
    for (const entry of infoSeasons) {
      if (!entry || typeof entry !== "object") continue;
      const num = parsePositiveInt(entry.seasonNumber ?? entry.season_number);
      if (num === null) continue;
      const code = normalizeMediaStatusCode(entry.status);
      if (code) {
        statusBySeason.set(num, code);
      }
    }

    const rawSeasons = Array.isArray(data.seasons) ? data.seasons : [];
    const seen = new Set();
    const regularSeasons = [];
    for (const s of rawSeasons) {
      if (!s || typeof s !== "object") continue;
      const num = parsePositiveInt(s.seasonNumber ?? s.season_number);
      if (num === null || seen.has(num)) continue;
      seen.add(num);
      regularSeasons.push({
        seasonNumber: num,
        statusCode: statusBySeason.get(num) ?? null,
      });
    }

    regularSeasons.sort((a, b) => a.seasonNumber - b.seasonNumber);

    if (regularSeasons.length > 0) {
      seasons = regularSeasons;
      seasonCount = regularSeasons.length;
    } else {
      seasonCount = parsePositiveInt(
        data.numberOfSeasons ?? data.number_of_seasons
      );
    }
  }

  return {
    title,
    year,
    posterUrl,
    overview,
    voteAverage,
    runtime,
    mediaStatusCode,
    rawMediaStatus,
    seasons,
    seasonCount,
  };
}

/**
 * Normalize a single request entry from overseerr.get_requests.
 * @param {Record<string, unknown>} raw
 * @returns {object | null}
 */
export function normalizeRequestItem(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const media =
    raw.media && typeof raw.media === "object" ? raw.media : {};

  const rawType =
    raw.type ??
    raw.media_type ??
    raw.mediaType ??
    media.media_type ??
    media.mediaType;
  const mediaType =
    typeof rawType === "string" ? rawType.trim().toLowerCase() : "";
  if (mediaType !== "movie" && mediaType !== "tv") {
    return null;
  }

  const mediaId = parsePositiveInt(
    media.tmdb_id ??
      media.tmdbId ??
      raw.tmdb_id ??
      raw.tmdbId ??
      raw.media_id ??
      raw.mediaId ??
      media.id
  );

  const requestId =
    parsePositiveInt(raw.id ?? raw.request_id ?? raw.requestId) ??
    mediaId ??
    0;

  const primaryTitle =
    mediaType === "movie"
      ? raw.title ??
        media.title ??
        media.original_title ??
        media.originalTitle ??
        raw.name ??
        media.name
      : raw.name ??
        media.name ??
        media.original_name ??
        media.originalName ??
        raw.title ??
        media.title;

  const title =
    typeof primaryTitle === "string" && primaryTitle.trim()
      ? primaryTitle.trim()
      : "";

  const rawDate =
    mediaType === "movie"
      ? raw.release_date ??
        raw.releaseDate ??
        media.release_date ??
        media.releaseDate
      : raw.first_air_date ??
        raw.firstAirDate ??
        media.first_air_date ??
        media.firstAirDate;

  const year = extractYear(rawDate);
  const posterUrl = buildPosterUrl(
    raw.poster_path ?? raw.posterPath ?? media.poster_path ?? media.posterPath
  );

  const seasons = [];
  if (mediaType === "tv" && Array.isArray(raw.seasons)) {
    const seen = new Set();
    for (const entry of raw.seasons) {
      const num =
        typeof entry === "object" && entry !== null
          ? parsePositiveInt(entry.seasonNumber ?? entry.season_number)
          : parsePositiveInt(entry);
      if (num !== null && !seen.has(num)) {
        seen.add(num);
        seasons.push(num);
      }
    }
    seasons.sort((a, b) => a - b);
  }

  const createdAtRaw =
    raw.created_at ?? raw.createdAt ?? raw.updated_at ?? raw.updatedAt ?? "";
  const createdAtLabel = formatDutchDate(createdAtRaw);

  const statusInfo = mapRequestStatus(raw.status, media.status);

  return {
    key: `req:${requestId}:${mediaType}:${mediaId ?? "x"}`,
    mediaKey: mediaId !== null ? `${mediaType}:${mediaId}` : "",
    requestId,
    mediaId,
    mediaType,
    title,
    year,
    posterUrl,
    seasons,
    createdAtLabel,
    status: statusInfo,
  };
}

/**
 * Determine whether a search result is fully downloaded (used for subtle dimming).
 * @param {object} item
 * @returns {boolean}
 */
export function isItemFullyDownloaded(item) {
  if (!item || typeof item !== "object") {
    return false;
  }
  if (item.mediaType === "movie") {
    return item.status?.code === "available";
  }
  if (item.mediaType === "tv") {
    if (Array.isArray(item.seasons) && item.seasons.length > 0) {
      return item.seasons.every((s) => s.statusCode === "available");
    }
    return item.status?.code === "available";
  }
  return false;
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
 * Format the action button label for chip-selected seasons ("Seizoen 2 aanvragen" or "S2, S3 aanvragen").
 * @param {number[]} seasons
 * @returns {string}
 */
export function formatSelectedSeasonsButtonLabel(seasons) {
  if (!Array.isArray(seasons) || seasons.length === 0) {
    return "";
  }
  if (seasons.length === 1) {
    return `Seizoen ${seasons[0]} aanvragen`;
  }
  return `${seasons.map((n) => `S${n}`).join(", ")} aanvragen`;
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
 * Execute an async worker over items with a strict concurrency limit.
 * @template T
 * @param {T[]} items
 * @param {number} limit
 * @param {(item: T) => Promise<void>} worker
 */
export async function runWithConcurrency(items, limit, worker) {
  if (!Array.isArray(items) || items.length === 0) {
    return;
  }
  const maxWorkers = Math.max(1, Math.min(limit, items.length));
  let index = 0;
  const runners = Array.from({ length: maxWorkers }, async () => {
    while (index < items.length) {
      const current = items[index++];
      await worker(current);
    }
  });
  await Promise.all(runners);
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
    min-width: 0;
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

  .tabs-bar {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px;
    padding: 3px;
    border-radius: 10px;
    border: 1px solid var(--divider-color);
    background: color-mix(in srgb, var(--divider-color) 20%, transparent);
  }

  .tab-btn {
    appearance: none;
    font: inherit;
    font-size: 0.85rem;
    font-weight: 500;
    padding: 7px 10px;
    border: 1px solid transparent;
    border-radius: 8px;
    background: transparent;
    color: var(--secondary-text-color);
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
  }

  .tab-btn:hover {
    color: var(--primary-text-color);
  }

  .tab-btn[aria-selected="true"] {
    background: var(--card-background-color, var(--ha-card-background));
    border-color: color-mix(in srgb, var(--primary-color) 45%, var(--divider-color));
    color: var(--primary-text-color);
    font-weight: 600;
  }

  .tab-panel {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .search-form {
    display: flex;
    gap: 8px;
    align-items: center;
    min-width: 0;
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
    max-width: 100%;
    box-sizing: border-box;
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
    white-space: normal;
    text-align: center;
  }

  .btn-confirm {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 22%, transparent);
    color: var(--primary-text-color);
  }

  .btn-confirm:hover:not(:disabled) {
    background: color-mix(in srgb, var(--primary-color) 32%, transparent);
  }

  .toolbar-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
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
    overflow-wrap: anywhere;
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
    min-width: 0;
  }

  .result-row {
    display: flex;
    gap: 12px;
    padding: 12px 0;
    border-top: 1px solid var(--divider-color);
    align-items: flex-start;
    min-width: 0;
  }

  .result-row:first-child {
    padding-top: 4px;
    border-top: none;
  }

  .result-row:last-child {
    padding-bottom: 2px;
  }

  .result-row.is-downloaded .poster-wrap {
    opacity: 0.6;
  }

  .result-row.is-downloaded .result-title {
    opacity: 0.78;
  }

  .result-row.is-downloaded .result-overview,
  .result-row.is-downloaded .meta-details {
    opacity: 0.68;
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
    transition: opacity 0.15s ease;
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
    overflow-wrap: anywhere;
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

  .meta-details {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem;
    color: var(--secondary-text-color);
  }

  .meta-dot {
    opacity: 0.6;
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

  .badge-status-pending {
    color: var(--primary-color);
    border-color: color-mix(in srgb, var(--primary-color) 55%, transparent);
    background: color-mix(in srgb, var(--primary-color) 12%, transparent);
  }

  .badge-status-partial {
    color: var(--warning-color);
    border-color: color-mix(in srgb, var(--success-color) 45%, var(--warning-color));
    background: color-mix(in srgb, var(--warning-color) 12%, color-mix(in srgb, var(--success-color) 8%, transparent));
  }

  .badge-status-success {
    color: var(--success-color);
    border-color: color-mix(in srgb, var(--success-color) 55%, transparent);
    background: color-mix(in srgb, var(--success-color) 14%, transparent);
  }

  .badge-status-neutral {
    color: var(--secondary-text-color);
    border-color: var(--divider-color);
    background: transparent;
  }

  .badge-status-error {
    color: var(--error-color);
    border-color: color-mix(in srgb, var(--error-color) 55%, transparent);
    background: color-mix(in srgb, var(--error-color) 12%, transparent);
  }

  .overview-wrap {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
  }

  .result-overview {
    margin: 0;
    font-size: 0.8125rem;
    line-height: 1.4;
    color: var(--secondary-text-color);
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  .result-overview.clamped {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .overview-toggle {
    appearance: none;
    padding: 0;
    border: none;
    background: transparent;
    color: var(--primary-color);
    font: inherit;
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
  }

  .overview-toggle:hover {
    text-decoration: underline;
  }

  .seasons-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 2px;
  }

  .season-chip {
    appearance: none;
    font: inherit;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.2;
    padding: 4px 8px;
    border-radius: 7px;
    border: 1px solid var(--divider-color);
    background: transparent;
    color: var(--primary-text-color);
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease;
  }

  .season-chip:hover:not(:disabled) {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 10%, transparent);
  }

  .season-chip:disabled {
    cursor: default;
  }

  .season-chip.is-selected {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 20%, transparent);
    color: var(--primary-text-color);
  }

  .season-chip.is-available {
    color: var(--success-color);
    border-color: color-mix(in srgb, var(--success-color) 50%, transparent);
    background: color-mix(in srgb, var(--success-color) 12%, transparent);
  }

  .season-chip.is-partial {
    color: var(--warning-color);
    border-color: color-mix(in srgb, var(--success-color) 45%, var(--warning-color));
    background: color-mix(in srgb, var(--warning-color) 12%, color-mix(in srgb, var(--success-color) 8%, transparent));
  }

  .season-chip.is-partial.is-selected {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 20%, transparent);
    color: var(--primary-text-color);
  }

  .season-chip.is-pending {
    color: var(--primary-color);
    border-color: color-mix(in srgb, var(--primary-color) 45%, transparent);
    background: color-mix(in srgb, var(--primary-color) 10%, transparent);
  }

  .season-chip.is-processing {
    color: var(--warning-color);
    border-color: color-mix(in srgb, var(--warning-color) 50%, transparent);
    background: color-mix(in srgb, var(--warning-color) 12%, transparent);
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
    min-width: 0;
  }

  .custom-season-form {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .season-input {
    flex: 1 1 120px;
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
    overflow-wrap: anywhere;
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
    min-width: 0;
  }

  .confirm-text {
    font-size: 0.825rem;
    line-height: 1.35;
    color: var(--primary-text-color);
    overflow-wrap: anywhere;
  }

  .confirm-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: flex-end;
  }

  .request-meta-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem;
    color: var(--secondary-text-color);
  }

  @media (max-width: 420px) {
    .card-inner {
      padding: 12px;
    }

    .result-row {
      gap: 10px;
    }

    .poster-wrap {
      width: 50px;
      height: 75px;
    }

    .confirm-actions {
      justify-content: stretch;
    }

    .confirm-actions .btn {
      flex: 1 1 auto;
    }
  }
`;

const BaseElement = typeof HTMLElement !== "undefined" ? HTMLElement : class {};

export class SpotterrCard extends BaseElement {
  static getStubConfig() {
    return {
      title: DEFAULT_TITLE,
      max_results: DEFAULT_MAX_RESULTS,
      details_rest_command: DEFAULT_DETAILS_REST_COMMAND,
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
        {
          name: "details_rest_command",
          default: DEFAULT_DETAILS_REST_COMMAND,
          selector: {
            text: {},
          },
        },
      ],
      computeLabel: (schema) => {
        const labels = {
          title: "Titel",
          config_entry_id: "Seerr-instantie",
          max_results: "Maximaal aantal resultaten",
          details_rest_command: "REST-commando voor details",
        };
        return labels[schema.name] ?? schema.name;
      },
      computeHelper: (schema) => {
        const helpers = {
          title: "Optionele koptekst van de kaart (standaard: Spotterr).",
          config_entry_id:
            "Optioneel. Laat leeg om automatisch de eerste geladen Seerr-integratie te gebruiken.",
          max_results: "Maximaal aantal getoonde zoekresultaten (1 t/m 20, standaard 8).",
          details_rest_command:
            "Optioneel. Haalt via Home Assistant rest_command live downloadstatus, metadata en seizoenen op.",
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
      details_rest_command: DEFAULT_DETAILS_REST_COMMAND,
    };

    this._autoEntryAttempted = false;
    this._autoEntryPromise = null;
    this._resolvedEntryId = "";
    this._entryError = "";

    this._activeTab = "search";

    // Search tab state
    this._query = "";
    this._lastSearchedQuery = "";
    this._activeFilter = "all";
    this._isSearching = false;
    this._searchError = "";
    this._hasSearched = false;
    this._results = [];
    this._searchRequestSeq = 0;

    // Requests tab state
    this._requestsLoaded = false;
    this._requestsDirty = true;
    this._requestsLoading = false;
    this._requestsError = "";
    this._requestsFilter = "all";
    this._requests = [];
    this._requestsSeq = 0;

    // Session cache for optional rest_command details (`${mediaType}:${mediaId}`)
    this._detailsCache = new Map();
    this._detailsInFlight = new Map();

    // Per search result UI state
    this._itemStates = new Map();

    // Mounted DOM row refs for targeted in-place updates during detail enrichment
    this._searchRowEls = new Map();
    this._requestRowEls = new Map();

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

    const detailsRestCommand =
      config.details_rest_command === undefined || config.details_rest_command === null
        ? DEFAULT_DETAILS_REST_COMMAND
        : String(config.details_rest_command).trim();

    const prevConfiguredEntryId = this._config.config_entry_id;
    const prevRestCommand = this._config.details_rest_command;

    this._config = {
      title,
      config_entry_id: configEntryId,
      max_results: maxResults,
      details_rest_command: detailsRestCommand,
    };

    if (prevRestCommand !== detailsRestCommand) {
      this._detailsCache.clear();
      this._detailsInFlight.clear();
    }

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
    this._renderRequestsArea();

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
    if (this._activeTab === "requests") {
      const visibleRequests = this._getVisibleRequests().length;
      return visibleRequests === 0 ? 4 : Math.min(20, 4 + visibleRequests * 2);
    }
    const visibleCount = this._getVisibleResults().length;
    if (visibleCount === 0) {
      return 3;
    }
    return Math.min(20, 4 + visibleCount * 2);
  }

  connectedCallback() {
    this._ensureShell();
    this._renderAll();
  }

  _getActiveConfigEntryId() {
    return this._config.config_entry_id || this._resolvedEntryId || "";
  }

  _isDetailsRestCommandAvailable() {
    const cmd = this._config.details_rest_command;
    if (!cmd) {
      return false;
    }
    return Boolean(this._hass?.services?.rest_command?.[cmd]);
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
        selectedSeasons: new Set(),
        overviewExpanded: false,
        pendingConfirm: null,
        submitting: false,
        successMessage: "",
        requestError: "",
        movieRequested: false,
        localRequestedSeasons: new Set(),
      };
      this._itemStates.set(key, state);
    }
    return state;
  }

  _clearAllTransientErrors() {
    this._searchError = "";
    this._requestsError = "";
    for (const state of this._itemStates.values()) {
      state.requestError = "";
      state.customError = "";
    }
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

  _getVisibleRequests() {
    return this._requests.filter((req) => {
      if (this._requestsFilter === "all") {
        return true;
      }
      return req.status.filterBucket === this._requestsFilter;
    });
  }

  _applyDetailsToSearchItem(item, details) {
    if (!details) {
      return item;
    }

    const state = this._getItemState(item.key);
    item.detailLoaded = true;

    if (details.voteAverage !== null) {
      item.voteAverage = details.voteAverage;
    }
    if (details.overview && !item.overview) {
      item.overview = details.overview;
    }
    if (details.posterUrl && !item.posterUrl) {
      item.posterUrl = details.posterUrl;
    }
    if (details.year && !item.year) {
      item.year = details.year;
    }

    if (item.mediaType === "movie") {
      if (details.runtime !== null) {
        item.runtime = details.runtime;
      }
      const effectiveRaw = state.movieRequested
        ? "pending"
        : details.rawMediaStatus ?? item.rawStatus;
      item.status = mapMediaStatus(effectiveRaw, {
        context: "search",
        showNotDownloaded: true,
      });
    } else if (item.mediaType === "tv") {
      if (details.seasonCount !== null) {
        item.seasonCount = details.seasonCount;
      }
      if (Array.isArray(details.seasons) && details.seasons.length > 0) {
        item.seasons = details.seasons.map((s) => {
          const isLocallyRequested = state.localRequestedSeasons.has(s.seasonNumber);
          const effectiveCode =
            isLocallyRequested && (!s.statusCode || s.statusCode === "unknown" || s.statusCode === "partially_available")
              ? "pending"
              : s.statusCode;
          return {
            seasonNumber: s.seasonNumber,
            statusCode: effectiveCode,
          };
        });

        // Remove any chips that are no longer selectable
        for (const selectedNum of Array.from(state.selectedSeasons)) {
          const seasonEntry = item.seasons.find((s) => s.seasonNumber === selectedNum);
          if (
            !seasonEntry ||
            seasonEntry.statusCode === "available" ||
            seasonEntry.statusCode === "pending" ||
            seasonEntry.statusCode === "processing"
          ) {
            state.selectedSeasons.delete(selectedNum);
          }
        }

        if (item.seasons.every((s) => s.statusCode === "available")) {
          item.status = mapMediaStatus(5, { context: "search" });
        } else {
          const effectiveRaw = details.rawMediaStatus ?? item.rawStatus;
          item.status = mapMediaStatus(effectiveRaw, { context: "search" });
        }
      } else {
        const effectiveRaw = details.rawMediaStatus ?? item.rawStatus;
        item.status = mapMediaStatus(effectiveRaw, { context: "search" });
      }
    }

    return item;
  }

  _applyDetailsToRequestItem(req, details) {
    if (!details) {
      return req;
    }
    if (!req.title && details.title) {
      req.title = details.title;
    }
    if (!req.year && details.year) {
      req.year = details.year;
    }
    if (!req.posterUrl && details.posterUrl) {
      req.posterUrl = details.posterUrl;
    }
    return req;
  }

  async _fetchMediaDetails(mediaType, mediaId) {
    if (!this._isDetailsRestCommandAvailable()) {
      return null;
    }
    if (!this._hass || typeof this._hass.callWS !== "function") {
      return null;
    }
    if ((mediaType !== "movie" && mediaType !== "tv") || !Number.isSafeInteger(mediaId) || mediaId < 1) {
      return null;
    }

    const cacheKey = `${mediaType}:${mediaId}`;
    if (this._detailsCache.has(cacheKey)) {
      return this._detailsCache.get(cacheKey);
    }

    if (this._detailsInFlight.has(cacheKey)) {
      return this._detailsInFlight.get(cacheKey);
    }

    const commandName = this._config.details_rest_command;
    const promise = (async () => {
      try {
        const res = await this._hass.callWS({
          type: "call_service",
          domain: "rest_command",
          service: commandName,
          service_data: {
            media_type: mediaType,
            media_id: mediaId,
          },
          return_response: true,
        });
        const parsed = parseDetailsResponse(res, mediaType);
        if (parsed) {
          this._detailsCache.set(cacheKey, parsed);
        }
        return parsed;
      } catch (_err) {
        return null;
      } finally {
        this._detailsInFlight.delete(cacheKey);
      }
    })();

    this._detailsInFlight.set(cacheKey, promise);
    return promise;
  }

  async _enrichSearchResults(items, searchSeq) {
    if (!this._isDetailsRestCommandAvailable() || !Array.isArray(items) || items.length === 0) {
      return;
    }

    const toFetch = items.filter((item) => !item.detailLoaded);
    if (toFetch.length === 0) {
      return;
    }

    await runWithConcurrency(toFetch, MAX_DETAIL_CONCURRENCY, async (item) => {
      if (searchSeq !== this._searchRequestSeq) {
        return;
      }
      const details = await this._fetchMediaDetails(item.mediaType, item.mediaId);
      if (searchSeq !== this._searchRequestSeq || !details) {
        return;
      }
      this._applyDetailsToSearchItem(item, details);
      this._refreshSingleSearchRow(item);
    });
  }

  async _enrichRequestItems(requests, requestsSeq) {
    if (!this._isDetailsRestCommandAvailable() || !Array.isArray(requests) || requests.length === 0) {
      return;
    }

    const needsEnrichment = requests.filter(
      (req) => req.mediaId !== null && (!req.title || !req.posterUrl || !req.year)
    );
    if (needsEnrichment.length === 0) {
      return;
    }

    await runWithConcurrency(needsEnrichment, MAX_DETAIL_CONCURRENCY, async (req) => {
      if (requestsSeq !== this._requestsSeq) {
        return;
      }
      const details = await this._fetchMediaDetails(req.mediaType, req.mediaId);
      if (requestsSeq !== this._requestsSeq || !details) {
        return;
      }
      this._applyDetailsToRequestItem(req, details);
      this._refreshSingleRequestRow(req);
    });
  }

  _refreshSingleSearchRow(item) {
    const existingRow = this._searchRowEls.get(item.key);
    if (!existingRow || !existingRow.parentNode) {
      return;
    }
    const replacement = this._createResultRow(item);
    existingRow.replaceWith(replacement);
    this._searchRowEls.set(item.key, replacement);
  }

  _refreshSingleRequestRow(req) {
    const existingRow = this._requestRowEls.get(req.key);
    if (!existingRow || !existingRow.parentNode) {
      return;
    }
    const replacement = this._createRequestRow(req);
    existingRow.replaceWith(replacement);
    this._requestRowEls.set(req.key, replacement);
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

    // Top tab bar ("Zoeken" / "Aanvragen")
    const tabsBar = document.createElement("div");
    tabsBar.className = "tabs-bar";
    tabsBar.setAttribute("role", "tablist");
    tabsBar.setAttribute("aria-label", "Spotterr weergave");

    const tabButtons = new Map();
    const tabDefs = [
      { id: "search", label: "Zoeken" },
      { id: "requests", label: "Aanvragen" },
    ];

    for (const def of tabDefs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", def.id === this._activeTab ? "true" : "false");
      btn.textContent = def.label;
      btn.addEventListener("click", () => {
        this._switchTab(def.id);
      });
      tabsBar.appendChild(btn);
      tabButtons.set(def.id, btn);
    }

    // Search panel
    const searchPanel = document.createElement("div");
    searchPanel.className = "tab-panel";
    searchPanel.setAttribute("role", "tabpanel");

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
      this._searchRequestSeq++;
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

    // Search filter chips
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
        this._enrichSearchResults(this._getVisibleResults(), this._searchRequestSeq);
      });
      filterBar.appendChild(chip);
      filterButtons.set(def.id, chip);
    }

    const resultsArea = document.createElement("div");

    searchPanel.appendChild(searchForm);
    searchPanel.appendChild(filterBar);
    searchPanel.appendChild(resultsArea);

    // Requests panel ("Aanvragen")
    const requestsPanel = document.createElement("div");
    requestsPanel.className = "tab-panel";
    requestsPanel.setAttribute("role", "tabpanel");
    requestsPanel.hidden = true;

    const requestsToolbar = document.createElement("div");
    requestsToolbar.className = "toolbar-row";

    const requestsFilterBar = document.createElement("div");
    requestsFilterBar.className = "filter-bar";
    requestsFilterBar.setAttribute("role", "group");
    requestsFilterBar.setAttribute("aria-label", "Filter aanvragen");

    const requestsFilterButtons = new Map();
    const requestFilterDefs = [
      { id: "all", label: "Alles" },
      { id: "processing", label: "In behandeling" },
      { id: "pending", label: "In afwachting" },
      { id: "available", label: "Beschikbaar" },
    ];

    for (const def of requestFilterDefs) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = def.label;
      chip.setAttribute("aria-pressed", def.id === this._requestsFilter ? "true" : "false");
      chip.addEventListener("click", () => {
        if (this._requestsFilter === def.id) {
          return;
        }
        this._requestsFilter = def.id;
        this._renderRequestsFilterChips();
        this._renderRequestsArea();
      });
      requestsFilterBar.appendChild(chip);
      requestsFilterButtons.set(def.id, chip);
    }

    const refreshRequestsBtn = document.createElement("button");
    refreshRequestsBtn.type = "button";
    refreshRequestsBtn.className = "btn btn-compact";
    refreshRequestsBtn.textContent = "Verversen";
    refreshRequestsBtn.setAttribute("aria-label", "Aanvragen verversen");
    refreshRequestsBtn.addEventListener("click", () => {
      this._loadRequests(true);
    });

    requestsToolbar.appendChild(requestsFilterBar);
    requestsToolbar.appendChild(refreshRequestsBtn);

    const requestsArea = document.createElement("div");

    requestsPanel.appendChild(requestsToolbar);
    requestsPanel.appendChild(requestsArea);

    inner.appendChild(header);
    inner.appendChild(entryBanner);
    inner.appendChild(tabsBar);
    inner.appendChild(searchPanel);
    inner.appendChild(requestsPanel);

    card.appendChild(inner);
    this.shadowRoot.replaceChildren(styleEl, card);

    this._refs = {
      header,
      titleEl,
      entryBanner,
      tabButtons,
      searchPanel,
      searchInput,
      clearBtn,
      searchBtn,
      filterButtons,
      resultsArea,
      requestsPanel,
      requestsFilterButtons,
      refreshRequestsBtn,
      requestsArea,
    };
    this._shellBuilt = true;
  }

  _switchTab(tabId) {
    if (this._activeTab === tabId) {
      return;
    }
    this._activeTab = tabId;
    this._clearAllTransientErrors();
    this._renderTabs();
    this._renderResultsArea();
    this._renderRequestsArea();

    if (tabId === "requests" && (!this._requestsLoaded || this._requestsDirty)) {
      this._loadRequests(false);
    }
  }

  _renderAll() {
    this._renderHeader();
    this._renderEntryBanner();
    this._renderTabs();
    this._updateSearchControls();
    this._renderFilterChips();
    this._renderRequestsFilterChips();
    this._renderResultsArea();
    this._renderRequestsArea();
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

  _renderTabs() {
    if (!this._shellBuilt) {
      return;
    }
    for (const [id, btn] of this._refs.tabButtons.entries()) {
      btn.setAttribute("aria-selected", id === this._activeTab ? "true" : "false");
    }
    this._refs.searchPanel.hidden = this._activeTab !== "search";
    this._refs.requestsPanel.hidden = this._activeTab !== "requests";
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

  _renderRequestsFilterChips() {
    if (!this._shellBuilt) {
      return;
    }
    for (const [id, chip] of this._refs.requestsFilterButtons.entries()) {
      chip.setAttribute("aria-pressed", id === this._requestsFilter ? "true" : "false");
    }
  }

  _updateRequestsControls() {
    if (!this._shellBuilt) {
      return;
    }
    this._refs.refreshRequestsBtn.disabled = this._requestsLoading;
    this._refs.refreshRequestsBtn.textContent = this._requestsLoading
      ? "Laden..."
      : "Verversen";
  }

  async _ensureEntryIdForAction() {
    let entryId = this._getActiveConfigEntryId();
    if (!entryId && this._autoEntryPromise) {
      entryId = await this._autoEntryPromise;
    } else if (!entryId && !this._autoEntryAttempted) {
      entryId = await this._resolveConfigEntryId();
    }
    return entryId;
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

    const entryId = await this._ensureEntryIdForAction();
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

      // Immediately apply any already-cached session details
      for (const item of items) {
        const cached = this._detailsCache.get(item.key);
        if (cached) {
          this._applyDetailsToSearchItem(item, cached);
        }
      }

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
        if (!this._searchError && this._results.length > 0) {
          this._enrichSearchResults(this._getVisibleResults(), requestSeq);
        }
      }
    }
  }

  async _loadRequests(forceRefresh) {
    if (!forceRefresh && this._requestsLoading) {
      return;
    }

    if (!this._hass || typeof this._hass.callWS !== "function") {
      this._requestsError = "Geen actieve verbinding met Home Assistant.";
      this._renderRequestsArea();
      return;
    }

    const entryId = await this._ensureEntryIdForAction();
    if (!entryId) {
      this._requestsError =
        this._entryError ||
        "Selecteer eerst een Seerr-instantie in de kaartinstellingen.";
      this._renderRequestsArea();
      return;
    }

    const reqSeq = ++this._requestsSeq;
    this._requestsLoading = true;
    this._requestsError = "";
    this._updateRequestsControls();
    this._renderRequestsArea();

    try {
      const res = await this._hass.callWS({
        type: "call_service",
        domain: "overseerr",
        service: "get_requests",
        service_data: {
          config_entry_id: entryId,
          sort_order: "added",
        },
        return_response: true,
      });

      if (reqSeq !== this._requestsSeq) {
        return;
      }

      const rawList = res?.response?.requests ?? res?.requests ?? [];
      const parsed = Array.isArray(rawList)
        ? rawList.map((raw) => normalizeRequestItem(raw)).filter(Boolean)
        : [];

      // Apply already-cached details immediately
      for (const req of parsed) {
        if (req.mediaKey && this._detailsCache.has(req.mediaKey)) {
          this._applyDetailsToRequestItem(req, this._detailsCache.get(req.mediaKey));
        }
      }

      this._requests = parsed;
      this._requestsLoaded = true;
      this._requestsDirty = false;
      this._requestsError = "";
    } catch (err) {
      if (reqSeq !== this._requestsSeq) {
        return;
      }
      this._requestsError = extractErrorMessage(
        err,
        "Kon aanvragen niet ophalen uit Seerr."
      );
    } finally {
      if (reqSeq === this._requestsSeq) {
        this._requestsLoading = false;
        this._updateRequestsControls();
        this._renderRequestsArea();
        if (!this._requestsError && this._requests.length > 0) {
          this._enrichRequestItems(this._requests, reqSeq);
        }
      }
    }
  }

  _renderResultsArea() {
    if (!this._shellBuilt) {
      return;
    }
    const container = this._refs.resultsArea;
    this._searchRowEls.clear();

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
      const row = this._createResultRow(item);
      this._searchRowEls.set(item.key, row);
      list.appendChild(row);
    }

    container.replaceChildren(list);
  }

  _renderRequestsArea() {
    if (!this._shellBuilt) {
      return;
    }
    const container = this._refs.requestsArea;
    this._requestRowEls.clear();

    if (this._requestsLoading) {
      const box = document.createElement("div");
      box.className = "state-box";
      const spinner = document.createElement("span");
      spinner.className = "spinner";
      spinner.setAttribute("aria-hidden", "true");
      const label = document.createElement("span");
      label.textContent = "Aanvragen ophalen...";
      box.appendChild(spinner);
      box.appendChild(label);
      container.replaceChildren(box);
      return;
    }

    if (this._requestsError) {
      const errBox = document.createElement("div");
      errBox.className = "notice notice-error";
      errBox.textContent = this._requestsError;
      container.replaceChildren(errBox);
      return;
    }

    if (!this._requestsLoaded) {
      const box = document.createElement("div");
      box.className = "state-box";
      box.textContent = "Open dit tabblad of klik op Verversen om aanvragen te laden.";
      container.replaceChildren(box);
      return;
    }

    const visible = this._getVisibleRequests();
    if (visible.length === 0) {
      const box = document.createElement("div");
      box.className = "state-box";
      box.textContent =
        this._requests.length === 0
          ? "Er zijn nog geen aanvragen gevonden in Seerr."
          : "Geen aanvragen met deze status.";
      container.replaceChildren(box);
      return;
    }

    const list = document.createElement("div");
    list.className = "results-list";

    for (const req of visible) {
      const row = this._createRequestRow(req);
      this._requestRowEls.set(req.key, row);
      list.appendChild(row);
    }

    container.replaceChildren(list);
  }

  _createPosterElement(posterUrl, mediaType, altText) {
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
        mediaType === "tv"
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

    if (posterUrl) {
      const img = document.createElement("img");
      img.className = "poster-img";
      img.src = posterUrl;
      img.alt = altText;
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
    const fullyDownloaded = isItemFullyDownloaded(item);

    const row = document.createElement("div");
    row.className = fullyDownloaded ? "result-row is-downloaded" : "result-row";

    row.appendChild(this._createPosterElement(item.posterUrl, item.mediaType, item.title));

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

    // Metadata badges: Serie/Film + status badge + compact metadata (score, runtime/seasons)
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

    const metaParts = [];
    const scoreText = formatVoteAverage(item.voteAverage);
    if (scoreText) {
      metaParts.push(scoreText);
    }
    if (item.mediaType === "movie") {
      const runtimeText = formatRuntime(item.runtime);
      if (runtimeText) {
        metaParts.push(runtimeText);
      }
    } else if (item.mediaType === "tv") {
      const countText = formatSeasonCount(item.seasonCount);
      if (countText) {
        metaParts.push(countText);
      }
    }

    if (metaParts.length > 0) {
      const metaDetails = document.createElement("span");
      metaDetails.className = "meta-details";
      metaParts.forEach((part, idx) => {
        if (idx > 0) {
          const dot = document.createElement("span");
          dot.className = "meta-dot";
          dot.textContent = "•";
          metaDetails.appendChild(dot);
        }
        const span = document.createElement("span");
        span.textContent = part;
        metaDetails.appendChild(span);
      });
      badges.appendChild(metaDetails);
    }

    body.appendChild(badges);

    // Expandable overview (default 2 lines with "Meer" / "Minder")
    if (item.overview) {
      const overviewWrap = document.createElement("div");
      overviewWrap.className = "overview-wrap";

      const overviewEl = document.createElement("p");
      overviewEl.className = state.overviewExpanded
        ? "result-overview"
        : "result-overview clamped";
      overviewEl.textContent = item.overview;

      const toggleOverview = () => {
        state.overviewExpanded = !state.overviewExpanded;
        this._refreshSingleSearchRow(item);
      };

      overviewEl.addEventListener("click", toggleOverview);

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "overview-toggle";
      toggleBtn.textContent = state.overviewExpanded ? "Minder" : "Meer";
      toggleBtn.setAttribute("aria-expanded", state.overviewExpanded ? "true" : "false");
      toggleBtn.addEventListener("click", toggleOverview);

      overviewWrap.appendChild(overviewEl);
      overviewWrap.appendChild(toggleBtn);
      body.appendChild(overviewWrap);
    }

    // Series clickable season chips when detail seasons are available
    const hasSeasonChips =
      item.mediaType === "tv" &&
      Array.isArray(item.seasons) &&
      item.seasons.length > 0;

    if (hasSeasonChips) {
      const chipsRow = document.createElement("div");
      chipsRow.className = "seasons-chips";
      chipsRow.setAttribute("role", "group");
      chipsRow.setAttribute("aria-label", `Seizoenen voor ${item.title}`);

      for (const season of item.seasons) {
        const chip = document.createElement("button");
        chip.type = "button";
        const sNum = season.seasonNumber;
        const sCode = season.statusCode;

        if (sCode === "available") {
          chip.className = "season-chip is-available";
          chip.textContent = `S${sNum} ✓`;
          chip.disabled = true;
          chip.setAttribute("aria-label", `Seizoen ${sNum} gedownload`);
        } else if (sCode === "pending") {
          chip.className = "season-chip is-pending";
          chip.textContent = `S${sNum} ⏳`;
          chip.disabled = true;
          chip.setAttribute("aria-label", `Seizoen ${sNum} in afwachting`);
        } else if (sCode === "processing") {
          chip.className = "season-chip is-processing";
          chip.textContent = `S${sNum} ⏳`;
          chip.disabled = true;
          chip.setAttribute("aria-label", `Seizoen ${sNum} in behandeling`);
        } else {
          const isSelected = state.selectedSeasons.has(sNum);
          const isPartial = sCode === "partially_available";
          chip.className = isPartial
            ? isSelected
              ? "season-chip is-partial is-selected"
              : "season-chip is-partial"
            : isSelected
              ? "season-chip is-selected"
              : "season-chip";
          chip.textContent = isPartial ? `S${sNum} ~` : `S${sNum}`;
          chip.disabled = state.submitting;
          chip.setAttribute("aria-pressed", isSelected ? "true" : "false");
          chip.addEventListener("click", () => {
            if (state.selectedSeasons.has(sNum)) {
              state.selectedSeasons.delete(sNum);
            } else {
              state.selectedSeasons.add(sNum);
            }
            state.pendingConfirm = null;
            state.requestError = "";
            state.successMessage = "";
            this._refreshSingleSearchRow(item);
          });
        }

        chipsRow.appendChild(chip);
      }

      body.appendChild(chipsRow);
    }

    // Action buttons
    const actionsRow = document.createElement("div");
    actionsRow.className = "actions-row";

    if (item.mediaType === "movie") {
      const requestBtn = document.createElement("button");
      requestBtn.type = "button";
      requestBtn.className = "btn btn-primary btn-compact";

      const blockedByStatus = isMovieRequestBlocked(item.status);
      if (item.status?.code === "available") {
        requestBtn.textContent = "Al gedownload";
        requestBtn.disabled = true;
      } else if (state.movieRequested) {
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
          this._refreshSingleSearchRow(item);
        });
      }
      actionsRow.appendChild(requestBtn);
    } else {
      // TV series: Season 1 primary + either selected chips button OR manual fallback (no bulk all-seasons option)
      const season1Entry = hasSeasonChips
        ? item.seasons.find((s) => s.seasonNumber === 1)
        : null;
      const season1Status =
        season1Entry?.statusCode ??
        (state.localRequestedSeasons.has(1) ? "pending" : null);

      const season1Btn = document.createElement("button");
      season1Btn.type = "button";
      season1Btn.className = "btn btn-primary btn-compact";

      if (season1Status === "available") {
        season1Btn.textContent = "S1 gedownload";
        season1Btn.disabled = true;
      } else if (season1Status === "pending" || season1Status === "processing") {
        season1Btn.textContent = "S1 aangevraagd";
        season1Btn.disabled = true;
      } else {
        season1Btn.textContent = "Seizoen 1";
        season1Btn.disabled = state.submitting;
        season1Btn.addEventListener("click", () => {
          state.customOpen = false;
          state.customError = "";
          state.requestError = "";
          state.successMessage = "";
          state.pendingConfirm = { seasons: [1] };
          this._refreshSingleSearchRow(item);
        });
      }
      actionsRow.appendChild(season1Btn);

      if (hasSeasonChips) {
        const selectedSorted = Array.from(state.selectedSeasons).sort((a, b) => a - b);
        if (selectedSorted.length > 0) {
          const requestSelectedBtn = document.createElement("button");
          requestSelectedBtn.type = "button";
          requestSelectedBtn.className = "btn btn-primary btn-compact";
          requestSelectedBtn.textContent = formatSelectedSeasonsButtonLabel(selectedSorted);
          requestSelectedBtn.disabled = state.submitting;
          requestSelectedBtn.addEventListener("click", () => {
            state.requestError = "";
            state.successMessage = "";
            state.pendingConfirm = { seasons: selectedSorted };
            this._refreshSingleSearchRow(item);
          });
          actionsRow.appendChild(requestSelectedBtn);
        }
      } else {
        // Fallback manual input button when rest_command is unavailable or returns no seasons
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
          this._refreshSingleSearchRow(item);
        });
        actionsRow.appendChild(otherSeasonBtn);
      }
    }

    body.appendChild(actionsRow);

    // Fallback manual custom season input for TV series
    if (item.mediaType === "tv" && !hasSeasonChips && state.customOpen) {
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
        this._refreshSingleSearchRow(item);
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
        state.customError = "";
        this._refreshSingleSearchRow(item);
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

  _createRequestRow(req) {
    const row = document.createElement("div");
    row.className = "result-row";

    const fallbackTitle =
      req.mediaId !== null
        ? `${req.mediaType === "tv" ? "Serie" : "Film"} #${req.mediaId}`
        : "Onbekende titel";
    const displayTitle = req.title || fallbackTitle;

    row.appendChild(this._createPosterElement(req.posterUrl, req.mediaType, displayTitle));

    const body = document.createElement("div");
    body.className = "result-body";

    const heading = document.createElement("div");
    heading.className = "result-heading";
    const titleSpan = document.createElement("span");
    titleSpan.className = "result-title";
    titleSpan.textContent = displayTitle;
    heading.appendChild(titleSpan);

    if (req.year) {
      const yearSpan = document.createElement("span");
      yearSpan.className = "result-year";
      yearSpan.textContent = req.year;
      heading.appendChild(yearSpan);
    }
    body.appendChild(heading);

    const badges = document.createElement("div");
    badges.className = "meta-badges";

    const typeBadge = document.createElement("span");
    typeBadge.className = "badge";
    typeBadge.textContent = req.mediaType === "tv" ? "Serie" : "Film";
    badges.appendChild(typeBadge);

    const statusBadge = document.createElement("span");
    statusBadge.className = `badge badge-status-${req.status.tone}`;
    statusBadge.textContent = req.status.label;
    badges.appendChild(statusBadge);

    body.appendChild(badges);

    const infoParts = [];
    if (req.mediaType === "tv" && req.seasons.length > 0) {
      infoParts.push(formatSeasonsLabel(req.seasons));
    }
    if (req.createdAtLabel) {
      infoParts.push(`Aangevraagd op ${req.createdAtLabel}`);
    }

    if (infoParts.length > 0) {
      const metaLine = document.createElement("div");
      metaLine.className = "request-meta-line";
      infoParts.forEach((part, idx) => {
        if (idx > 0) {
          const dot = document.createElement("span");
          dot.className = "meta-dot";
          dot.textContent = "•";
          metaLine.appendChild(dot);
        }
        const span = document.createElement("span");
        span.textContent = part;
        metaLine.appendChild(span);
      });
      body.appendChild(metaLine);
    }

    row.appendChild(body);
    return row;
  }

  _updateLocalStatusAfterRequest(item, payload) {
    const state = this._getItemState(item.key);
    const cached = this._detailsCache.get(item.key);

    if (item.mediaType === "movie") {
      state.movieRequested = true;
      item.rawStatus = "pending";
      item.status = mapMediaStatus("pending", {
        context: "search",
        showNotDownloaded: item.detailLoaded,
      });
      if (cached) {
        cached.rawMediaStatus = "pending";
        cached.mediaStatusCode = "pending";
      }
      return;
    }

    if (item.mediaType === "tv" && Array.isArray(payload.seasons)) {
      for (const sNum of payload.seasons) {
        state.localRequestedSeasons.add(sNum);
        state.selectedSeasons.delete(sNum);
      }

      if (Array.isArray(item.seasons)) {
        item.seasons = item.seasons.map((s) =>
          payload.seasons.includes(s.seasonNumber) &&
          s.statusCode !== "available" &&
          s.statusCode !== "processing"
            ? { ...s, statusCode: "pending" }
            : s
        );
      }

      if (!item.status || item.status.code === "not_downloaded") {
        item.rawStatus = "pending";
        item.status = mapMediaStatus("pending", { context: "search" });
      }

      if (cached && Array.isArray(cached.seasons)) {
        cached.seasons = cached.seasons.map((s) =>
          payload.seasons.includes(s.seasonNumber) &&
          s.statusCode !== "available" &&
          s.statusCode !== "processing"
            ? { ...s, statusCode: "pending" }
            : s
        );
      }
    }
  }

  async _submitRequest(item, seasons) {
    const state = this._getItemState(item.key);
    if (state.submitting) {
      return;
    }

    if (!this._hass || typeof this._hass.callWS !== "function") {
      state.requestError = "Geen actieve verbinding met Home Assistant.";
      this._refreshSingleSearchRow(item);
      return;
    }

    const entryId = await this._ensureEntryIdForAction();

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
      this._refreshSingleSearchRow(item);
      return;
    }

    state.submitting = true;
    state.requestError = "";
    state.successMessage = "";
    this._refreshSingleSearchRow(item);

    try {
      await this._hass.callWS({
        type: "call_service",
        domain: "overseerr",
        service: "request_media",
        service_data: payload,
        return_response: true,
      });

      state.pendingConfirm = null;
      state.customOpen = false;
      state.customDraft = "";
      state.customError = "";
      state.requestError = "";

      this._updateLocalStatusAfterRequest(item, payload);
      this._requestsDirty = true;

      if (item.mediaType === "tv") {
        state.successMessage = `${formatSeasonsLabel(payload.seasons)} aangevraagd`;
      } else {
        state.successMessage = "Film aangevraagd";
      }
    } catch (err) {
      state.requestError = extractErrorMessage(
        err,
        "Aanvraag mislukt. Controleer of CSRF Protection uit staat in Seerr."
      );
    } finally {
      state.submitting = false;
      this._refreshSingleSearchRow(item);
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
