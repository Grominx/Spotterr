export const CARD_VERSION = "0.3.1";
const CARD_TAG = "spotterr-card";
const DEFAULT_TITLE = "Spotterr";
const DEFAULT_SHOW_LOGO = true;
const DEFAULT_MAX_RESULTS = 8;
const DEFAULT_DETAILS_REST_COMMAND = "spotterr_media_details";
const MIN_MAX_RESULTS = 1;
const MAX_MAX_RESULTS = 20;
const MAX_DETAIL_CONCURRENCY = 3;
const TMDB_POSTER_BASE = "https://image.tmdb.org/t/p/w185";
const SAFE_POSTER_PATH_RE = /^\/[A-Za-z0-9._/-]+$/;
const SAFE_YOUTUBE_KEY_RE = /^[A-Za-z0-9_-]{6,20}$/;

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
 * Return today's local date as YYYY-MM-DD.
 * @param {Date} [now]
 * @returns {string}
 */
export function getLocalTodayIso(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Normalize raw Seerr media status (number or string) to a canonical code.
 * @param {unknown} rawStatus
 * @returns {"unknown" | "pending" | "processing" | "partially_available" | "available" | "blacklisted" | "deleted" | null}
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
  if (normalized === 6 || normalized === "6" || normalized === "blacklisted") {
    return "blacklisted";
  }
  if (normalized === 7 || normalized === "7" || normalized === "deleted") {
    return "deleted";
  }

  return null;
}

/**
 * Map Seerr status to calm Dutch badge display info.
 * Status 1/unknown/missing yields null (no badge). Status 7/deleted returns a subtle hint.
 * @param {unknown} rawStatus
 * @returns {{ code: string, label: string, tone: string, title?: string } | null}
 */
export function mapMediaStatus(rawStatus) {
  const code = normalizeMediaStatusCode(rawStatus);

  if (code === "available") {
    return { code: "available", label: "Op NAS", tone: "success" };
  }
  if (code === "pending" || code === "processing") {
    return { code: "in_queue", label: "In queue", tone: "warning" };
  }
  if (code === "partially_available") {
    return { code: "partially_available", label: "Gedeeltelijk", tone: "partial" };
  }
  if (code === "blacklisted") {
    return { code: "blacklisted", label: "Geblokkeerd", tone: "blocked" };
  }
  if (code === "deleted") {
    return {
      code: "deleted",
      label: "Eerder op NAS",
      tone: "hint",
      title: "Eerder op NAS",
    };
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
 * Format TMDB vote average in Dutch notation with 1 decimal (e.g. "★ 6,8").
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
 * Format movie runtime in minutes (e.g. "2u 4m" or "55 min").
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
 * Format released and optional upcoming season counts in Dutch (e.g. "2 seizoenen" or "2 seizoenen (+1 TBA)").
 * @param {number | null} releasedCount
 * @param {number} [upcomingCount]
 * @returns {string}
 */
export function formatSeasonCount(releasedCount, upcomingCount = 0) {
  const released =
    typeof releasedCount === "number" && Number.isSafeInteger(releasedCount) && releasedCount >= 0
      ? releasedCount
      : null;
  const upcoming =
    typeof upcomingCount === "number" && Number.isSafeInteger(upcomingCount) && upcomingCount > 0
      ? upcomingCount
      : 0;

  if (released !== null && released > 0) {
    const base = released === 1 ? "1 seizoen" : `${released} seizoenen`;
    return upcoming > 0 ? `${base} (+${upcoming} TBA)` : base;
  }
  if (upcoming > 0) {
    return `+${upcoming} TBA`;
  }
  return "";
}

/**
 * Determine whether a TV season is announced / not yet released.
 * @param {Record<string, unknown>} season
 * @param {string} [todayIso]
 * @returns {{ isUpcoming: boolean, airYear: string }}
 */
export function evaluateSeasonRelease(season, todayIso = getLocalTodayIso()) {
  const rawAirDate = season?.airDate ?? season?.air_date;
  const airDate = typeof rawAirDate === "string" ? rawAirDate.trim() : "";
  const airYear = extractYear(airDate);

  const rawEpCount = season?.episodeCount ?? season?.episode_count;
  const hasZeroEpisodes =
    rawEpCount !== undefined &&
    rawEpCount !== null &&
    rawEpCount !== "" &&
    Number(rawEpCount) === 0;

  const isFutureDate =
    /^\d{4}-\d{2}-\d{2}/.test(airDate) && airDate.slice(0, 10) > todayIso;

  const isUpcoming = !airDate || hasZeroEpisodes || isFutureDate;
  return { isUpcoming, airYear };
}

/**
 * Extract up to 2 genre names from a detail response.
 * @param {unknown} rawGenres
 * @returns {string[]}
 */
export function extractGenres(rawGenres) {
  if (!Array.isArray(rawGenres)) {
    return [];
  }
  const result = [];
  const seen = new Set();
  for (const entry of rawGenres) {
    const name =
      typeof entry === "string"
        ? entry.trim()
        : entry && typeof entry === "object" && typeof entry.name === "string"
          ? entry.name.trim()
          : "";
    if (!name || seen.has(name.toLowerCase())) {
      continue;
    }
    seen.add(name.toLowerCase());
    result.push(name);
    if (result.length >= 2) {
      break;
    }
  }
  return result;
}

/**
 * Extract top 3 cast member names sorted by order when present.
 * @param {unknown} rawCredits
 * @returns {string[]}
 */
export function extractTopCast(rawCredits) {
  const cast =
    rawCredits && typeof rawCredits === "object" && Array.isArray(rawCredits.cast)
      ? rawCredits.cast
      : [];
  if (cast.length === 0) {
    return [];
  }

  const indexed = cast.map((member, index) => ({
    name:
      member && typeof member === "object" && typeof member.name === "string"
        ? member.name.trim()
        : "",
    order:
      member &&
      typeof member === "object" &&
      typeof member.order === "number" &&
      Number.isFinite(member.order)
        ? member.order
        : Number.MAX_SAFE_INTEGER,
    index,
  }));

  indexed.sort((a, b) => a.order - b.order || a.index - b.index);

  const result = [];
  const seen = new Set();
  for (const entry of indexed) {
    if (!entry.name || seen.has(entry.name.toLowerCase())) {
      continue;
    }
    seen.add(entry.name.toLowerCase());
    result.push(entry.name);
    if (result.length >= 3) {
      break;
    }
  }
  return result;
}

/**
 * Validate and extract the first YouTube Trailer (or fallback Teaser) URL from relatedVideos.
 * Strictly requires https://www.youtube.com/ or https://youtu.be/ (or safe YouTube key).
 * @param {unknown} rawVideos
 * @returns {string | null}
 */
export function extractTrailerUrl(rawVideos) {
  if (!Array.isArray(rawVideos) || rawVideos.length === 0) {
    return null;
  }

  const resolveSafeYoutubeUrl = (video) => {
    if (!video || typeof video !== "object") {
      return null;
    }
    const site = typeof video.site === "string" ? video.site.trim().toLowerCase() : "";
    if (site && site !== "youtube") {
      return null;
    }

    if (typeof video.url === "string") {
      const trimmedUrl = video.url.trim();
      if (
        trimmedUrl.startsWith("https://www.youtube.com/") ||
        trimmedUrl.startsWith("https://youtu.be/")
      ) {
        try {
          const parsed = new URL(trimmedUrl);
          if (
            parsed.protocol === "https:" &&
            (parsed.hostname === "www.youtube.com" || parsed.hostname === "youtu.be")
          ) {
            return parsed.href;
          }
        } catch (_err) {
          // Fall through to key check
        }
      }
    }

    if (typeof video.key === "string") {
      const trimmedKey = video.key.trim();
      if (SAFE_YOUTUBE_KEY_RE.test(trimmedKey)) {
        return `https://www.youtube.com/watch?v=${trimmedKey}`;
      }
    }

    return null;
  };

  for (const desiredType of ["trailer", "teaser"]) {
    for (const video of rawVideos) {
      if (!video || typeof video !== "object") continue;
      const vType = typeof video.type === "string" ? video.type.trim().toLowerCase() : "";
      if (vType !== desiredType) continue;
      const safeUrl = resolveSafeYoutubeUrl(video);
      if (safeUrl) {
        return safeUrl;
      }
    }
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
  const voteAverage = parseVoteAverage(raw.vote_average ?? raw.voteAverage);
  const mediaInfo = raw.media_info ?? raw.mediaInfo ?? null;
  const rawStatus =
    mediaInfo && typeof mediaInfo === "object" ? mediaInfo.status : null;
  const status = mapMediaStatus(rawStatus);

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
    releasedSeasonCount: null,
    upcomingSeasonCount: 0,
    genres: [],
    cast: [],
    trailerUrl: null,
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
 * @param {string} [todayIso]
 * @returns {object | null}
 */
export function parseDetailsResponse(response, mediaType, todayIso = getLocalTodayIso()) {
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
  const genres = extractGenres(data.genres);
  const cast = extractTopCast(data.credits);
  const trailerUrl = extractTrailerUrl(data.relatedVideos ?? data.related_videos);

  const mediaInfo = data.mediaInfo ?? data.media_info ?? null;
  const rawMediaStatus =
    mediaInfo && typeof mediaInfo === "object" ? mediaInfo.status : null;
  const mediaStatusCode = normalizeMediaStatusCode(rawMediaStatus);

  let seasons = null;
  let releasedSeasonCount = null;
  let upcomingSeasonCount = 0;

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
      // Always filter out Specials (seasonNumber === 0) and invalid numbers
      const num = parsePositiveInt(s.seasonNumber ?? s.season_number);
      if (num === null || seen.has(num)) continue;
      seen.add(num);

      const { isUpcoming, airYear } = evaluateSeasonRelease(s, todayIso);
      regularSeasons.push({
        seasonNumber: num,
        statusCode: statusBySeason.get(num) ?? null,
        isUpcoming,
        airYear,
      });
    }

    regularSeasons.sort((a, b) => a.seasonNumber - b.seasonNumber);

    if (regularSeasons.length > 0) {
      seasons = regularSeasons;
      releasedSeasonCount = regularSeasons.filter((s) => !s.isUpcoming).length;
      upcomingSeasonCount = regularSeasons.filter((s) => s.isUpcoming).length;
    } else {
      releasedSeasonCount = parsePositiveInt(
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
    genres,
    cast,
    trailerUrl,
    mediaStatusCode,
    rawMediaStatus,
    seasons,
    releasedSeasonCount,
    upcomingSeasonCount,
  };
}

/**
 * Check whether a TV season chip is open and selectable to request.
 * Open = released and not status 5 (available), 2/3 (in queue), or 6 (blacklisted).
 * Status 7 (deleted), status 4 (partially_available), status 1 (unknown) and null are open.
 * @param {{ isUpcoming?: boolean, statusCode?: string | null }} season
 * @returns {boolean}
 */
export function isSeasonRequestable(season) {
  if (!season || season.isUpcoming) {
    return false;
  }
  const code = season.statusCode;
  return (
    code !== "available" &&
    code !== "pending" &&
    code !== "processing" &&
    code !== "blacklisted"
  );
}

/**
 * Determine whether a search result is fully on NAS (used for subtle dimming).
 * For series, only released regular seasons count (announced/upcoming seasons are ignored).
 * @param {object} item
 * @returns {boolean}
 */
export function isItemFullyOnNas(item) {
  if (!item || typeof item !== "object") {
    return false;
  }
  if (item.mediaType === "movie") {
    return item.status?.code === "available";
  }
  if (item.mediaType === "tv") {
    if (Array.isArray(item.seasons) && item.seasons.length > 0) {
      const released = item.seasons.filter((s) => !s.isUpcoming);
      return released.length > 0 && released.every((s) => s.statusCode === "available");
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
 * Format the central TV action button label for chosen seasons ("Seizoen 2 aanvragen" or "S2, S3 aanvragen").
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
 * Status 5 (Op NAS), 2/3 (In queue) and 6 (Geblokkeerd) disable requests.
 * Status 7 (deleted), 4, 1 and null remain requestable.
 * @param {{ code: string } | null} status
 * @returns {boolean}
 */
function isMovieRequestBlocked(status) {
  if (!status) {
    return false;
  }
  return (
    status.code === "available" ||
    status.code === "in_queue" ||
    status.code === "blacklisted"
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
    gap: 10px;
    min-width: 0;
  }

  .card-logo {
    width: 30px;
    height: 30px;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .card-logo svg {
    width: 100%;
    height: 100%;
    display: block;
  }

  .card-title {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 600;
    line-height: 1.25;
    color: var(--primary-text-color);
    min-width: 0;
    overflow-wrap: anywhere;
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
    text-decoration: none;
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

  .btn-muted {
    border-color: var(--divider-color);
    background: transparent;
    color: var(--secondary-text-color);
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
    opacity: 0.58;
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

  .badge-status-blocked {
    color: var(--error-color);
    border-color: color-mix(in srgb, var(--error-color) 45%, var(--divider-color));
    background: color-mix(in srgb, var(--error-color) 10%, transparent);
  }

  .badge-status-hint {
    color: var(--secondary-text-color);
    border-color: var(--divider-color);
    border-style: dashed;
    background: transparent;
    font-weight: 500;
  }

  .overview-wrap {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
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

  .expanded-details {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    width: 100%;
    min-width: 0;
  }

  .cast-line {
    font-size: 0.78rem;
    line-height: 1.35;
    color: var(--secondary-text-color);
    overflow-wrap: anywhere;
  }

  .trailer-link {
    font-size: 0.76rem;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 6px;
    border: 1px solid var(--divider-color);
    color: var(--primary-text-color);
    background: color-mix(in srgb, var(--divider-color) 18%, transparent);
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    transition: border-color 0.15s ease, background-color 0.15s ease;
  }

  .trailer-link:hover {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 12%, transparent);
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

  .season-chip.is-queued {
    color: var(--warning-color);
    border-color: color-mix(in srgb, var(--warning-color) 50%, transparent);
    background: color-mix(in srgb, var(--warning-color) 12%, transparent);
  }

  .season-chip.is-blocked {
    color: var(--secondary-text-color);
    border-color: color-mix(in srgb, var(--error-color) 40%, var(--divider-color));
    background: color-mix(in srgb, var(--divider-color) 20%, transparent);
    opacity: 0.7;
  }

  .season-chip.is-upcoming {
    color: var(--secondary-text-color);
    border-color: var(--divider-color);
    border-style: dotted;
    background: transparent;
    opacity: 0.65;
    font-weight: 500;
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

  @media (max-width: 420px) {
    .card-inner {
      padding: 12px;
    }

    .card-header {
      gap: 8px;
    }

    .card-logo {
      width: 28px;
      height: 28px;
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
      show_logo: DEFAULT_SHOW_LOGO,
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
          name: "show_logo",
          default: DEFAULT_SHOW_LOGO,
          selector: {
            boolean: {},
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
          show_logo: "Logo tonen",
          config_entry_id: "Seerr-instantie",
          max_results: "Maximaal aantal resultaten",
          details_rest_command: "REST-commando voor details",
        };
        return labels[schema.name] ?? schema.name;
      },
      computeHelper: (schema) => {
        const helpers = {
          title: "Optionele koptekst van de kaart (standaard: Spotterr).",
          show_logo: "Toon het Spotterr-logo links naast de kaarttitel (standaard ingeschakeld).",
          config_entry_id:
            "Optioneel. Laat leeg om automatisch de eerste geladen Seerr-integratie te gebruiken.",
          max_results: "Maximaal aantal getoonde zoekresultaten (1 t/m 20, standaard 8).",
          details_rest_command:
            "Optioneel. Haalt via Home Assistant rest_command statussen, seizoenen, genres, cast en trailer op.",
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
      show_logo: DEFAULT_SHOW_LOGO,
      config_entry_id: "",
      max_results: DEFAULT_MAX_RESULTS,
      details_rest_command: DEFAULT_DETAILS_REST_COMMAND,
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

    // Session cache for optional rest_command details (`${mediaType}:${mediaId}`)
    this._detailsCache = new Map();
    this._detailsInFlight = new Map();

    // Per search result UI state
    this._itemStates = new Map();

    // Mounted DOM row refs for targeted in-place updates during detail enrichment
    this._searchRowEls = new Map();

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

    const showLogo =
      config.show_logo === undefined || config.show_logo === null
        ? DEFAULT_SHOW_LOGO
        : Boolean(config.show_logo);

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
      show_logo: showLogo,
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
        detailsExpanded: false,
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

  _getVisibleResults() {
    const filtered = this._results.filter((item) => {
      if (this._activeFilter === "all") {
        return true;
      }
      return item.mediaType === this._activeFilter;
    });
    return filtered.slice(0, this._config.max_results);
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
    if (Array.isArray(details.genres) && details.genres.length > 0) {
      item.genres = details.genres;
    }
    if (Array.isArray(details.cast) && details.cast.length > 0) {
      item.cast = details.cast;
    }
    if (details.trailerUrl) {
      item.trailerUrl = details.trailerUrl;
    }

    if (item.mediaType === "movie") {
      if (details.runtime !== null) {
        item.runtime = details.runtime;
      }
      const effectiveRaw = state.movieRequested
        ? "pending"
        : details.rawMediaStatus ?? item.rawStatus;
      item.status = mapMediaStatus(effectiveRaw);
    } else if (item.mediaType === "tv") {
      if (details.releasedSeasonCount !== null) {
        item.releasedSeasonCount = details.releasedSeasonCount;
      }
      item.upcomingSeasonCount = details.upcomingSeasonCount ?? 0;

      if (Array.isArray(details.seasons) && details.seasons.length > 0) {
        item.seasons = details.seasons.map((s) => {
          const isLocallyRequested = state.localRequestedSeasons.has(s.seasonNumber);
          const effectiveCode =
            isLocallyRequested && isSeasonRequestable(s)
              ? "pending"
              : s.statusCode;
          return {
            seasonNumber: s.seasonNumber,
            statusCode: effectiveCode,
            isUpcoming: s.isUpcoming,
            airYear: s.airYear,
          };
        });

        // Remove any chips that are no longer requestable
        for (const selectedNum of Array.from(state.selectedSeasons)) {
          const seasonEntry = item.seasons.find((s) => s.seasonNumber === selectedNum);
          if (!seasonEntry || !isSeasonRequestable(seasonEntry)) {
            state.selectedSeasons.delete(selectedNum);
          }
        }

        const released = item.seasons.filter((s) => !s.isUpcoming);
        if (released.length > 0 && released.every((s) => s.statusCode === "available")) {
          item.status = mapMediaStatus(5);
        } else {
          const effectiveRaw = details.rawMediaStatus ?? item.rawStatus;
          item.status = mapMediaStatus(effectiveRaw);
        }
      } else {
        const effectiveRaw = details.rawMediaStatus ?? item.rawStatus;
        item.status = mapMediaStatus(effectiveRaw);
      }
    }

    return item;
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

  _refreshSingleSearchRow(item) {
    const existingRow = this._searchRowEls.get(item.key);
    if (!existingRow || !existingRow.parentNode) {
      return;
    }
    const replacement = this._createResultRow(item);
    existingRow.replaceWith(replacement);
    this._searchRowEls.set(item.key, replacement);
  }

  _createLogoElement() {
    const svgNS = "http://www.w3.org/2000/svg";
    const wrap = document.createElement("span");
    wrap.className = "card-logo";
    wrap.setAttribute("aria-hidden", "true");

    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 32 32");
    svg.setAttribute("fill", "none");
    svg.setAttribute("focusable", "false");

    // Dark anthracite rounded square with subtle border for dark HA themes
    const bg = document.createElementNS(svgNS, "rect");
    bg.setAttribute("x", "0.75");
    bg.setAttribute("y", "0.75");
    bg.setAttribute("width", "30.5");
    bg.setAttribute("height", "30.5");
    bg.setAttribute("rx", "7.25");
    bg.setAttribute("fill", "#17191B");
    bg.setAttribute("stroke", "rgba(255,255,255,0.08)");
    bg.setAttribute("stroke-width", "1.25");

    // White magnifying glass lens
    const lens = document.createElementNS(svgNS, "circle");
    lens.setAttribute("cx", "14.2");
    lens.setAttribute("cy", "14.2");
    lens.setAttribute("r", "7.2");
    lens.setAttribute("stroke", "#FFFFFF");
    lens.setAttribute("stroke-width", "2.4");

    // Diagonal straight handle with equal stroke width and rounded cap
    const handle = document.createElementNS(svgNS, "line");
    handle.setAttribute("x1", "19.4");
    handle.setAttribute("y1", "19.4");
    handle.setAttribute("x2", "24.8");
    handle.setAttribute("y2", "24.8");
    handle.setAttribute("stroke", "#FFFFFF");
    handle.setAttribute("stroke-width", "2.4");
    handle.setAttribute("stroke-linecap", "round");

    // Warm Plex-orange rounded play triangle centered in the lens
    const play = document.createElementNS(svgNS, "path");
    play.setAttribute(
      "d",
      "M 12.1 12.0 Q 12.1 11.0 13.0 11.5 L 16.7 13.7 Q 17.6 14.2 16.7 14.7 L 13.0 16.9 Q 12.1 17.4 12.1 16.4 Z"
    );
    play.setAttribute("fill", "#E5A00D");

    svg.appendChild(bg);
    svg.appendChild(lens);
    svg.appendChild(handle);
    svg.appendChild(play);
    wrap.appendChild(svg);
    return wrap;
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
    const logoWrap = this._createLogoElement();
    const titleEl = document.createElement("h2");
    titleEl.className = "card-title";
    header.appendChild(logoWrap);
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

    // Three filter chips: Alles, Series, Films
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

    inner.appendChild(header);
    inner.appendChild(entryBanner);
    inner.appendChild(searchForm);
    inner.appendChild(filterBar);
    inner.appendChild(resultsArea);

    card.appendChild(inner);
    this.shadowRoot.replaceChildren(styleEl, card);

    this._refs = {
      header,
      logoWrap,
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
    const showLogo = Boolean(this._config.show_logo);
    this._refs.header.hidden = !hasTitle && !showLogo;
    this._refs.logoWrap.hidden = !showLogo;
    this._refs.titleEl.hidden = !hasTitle;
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
    const fullyOnNas = isItemFullyOnNas(item);

    const row = document.createElement("div");
    row.className = fullyOnNas ? "result-row is-downloaded" : "result-row";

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

    // Metadata badges: Serie/Film + calm status badge + compact metadata (score, runtime/seasons, genres)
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
      if (item.status.title) {
        statusBadge.title = item.status.title;
      }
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
      const countText = formatSeasonCount(
        item.releasedSeasonCount,
        item.upcomingSeasonCount
      );
      if (countText) {
        metaParts.push(countText);
      }
    }
    if (Array.isArray(item.genres) && item.genres.length > 0) {
      metaParts.push(item.genres.join(" · "));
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

    // Expandable details: overview (clamped 2 lines), cast (top 3), trailer link
    const hasCast = Array.isArray(item.cast) && item.cast.length > 0;
    const hasTrailer = Boolean(item.trailerUrl);
    const hasExpandableContent = Boolean(item.overview) || hasCast || hasTrailer;

    if (hasExpandableContent) {
      const overviewWrap = document.createElement("div");
      overviewWrap.className = "overview-wrap";

      const toggleDetails = () => {
        state.detailsExpanded = !state.detailsExpanded;
        this._refreshSingleSearchRow(item);
      };

      if (item.overview) {
        const overviewEl = document.createElement("p");
        overviewEl.className = state.detailsExpanded
          ? "result-overview"
          : "result-overview clamped";
        overviewEl.textContent = item.overview;
        overviewEl.addEventListener("click", toggleDetails);
        overviewWrap.appendChild(overviewEl);
      }

      if (state.detailsExpanded && (hasCast || hasTrailer)) {
        const extraDetails = document.createElement("div");
        extraDetails.className = "expanded-details";

        if (hasCast) {
          const castLine = document.createElement("div");
          castLine.className = "cast-line";
          castLine.textContent = `Cast: ${item.cast.join(", ")}`;
          extraDetails.appendChild(castLine);
        }

        if (hasTrailer) {
          const trailerLink = document.createElement("a");
          trailerLink.className = "trailer-link";
          trailerLink.href = item.trailerUrl;
          trailerLink.target = "_blank";
          trailerLink.rel = "noopener noreferrer";
          trailerLink.textContent = "▶ Trailer";
          extraDetails.appendChild(trailerLink);
        }

        overviewWrap.appendChild(extraDetails);
      }

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "overview-toggle";
      toggleBtn.textContent = state.detailsExpanded ? "Minder" : "Meer";
      toggleBtn.setAttribute("aria-expanded", state.detailsExpanded ? "true" : "false");
      toggleBtn.addEventListener("click", toggleDetails);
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

        if (season.isUpcoming) {
          chip.className = "season-chip is-upcoming";
          chip.textContent = season.airYear
            ? `S${sNum} · ${season.airYear}`
            : `S${sNum} · TBA`;
          chip.disabled = true;
          chip.title = "Nog niet uitgebracht";
          chip.setAttribute("aria-label", `Seizoen ${sNum} nog niet uitgebracht`);
        } else if (sCode === "available") {
          chip.className = "season-chip is-available";
          chip.textContent = `S${sNum} ✓`;
          chip.disabled = true;
          chip.title = "Op NAS";
          chip.setAttribute("aria-label", `Seizoen ${sNum} op NAS`);
        } else if (sCode === "pending" || sCode === "processing") {
          chip.className = "season-chip is-queued";
          chip.textContent = `S${sNum} ⏳`;
          chip.disabled = true;
          chip.title = "In queue";
          chip.setAttribute("aria-label", `Seizoen ${sNum} in queue`);
        } else if (sCode === "blacklisted") {
          chip.className = "season-chip is-blocked";
          chip.textContent = `S${sNum}`;
          chip.disabled = true;
          chip.title = "Geblokkeerd";
          chip.setAttribute("aria-label", `Seizoen ${sNum} geblokkeerd`);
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
          if (isPartial) {
            chip.title = "Gedeeltelijk op NAS";
          } else if (sCode === "deleted") {
            chip.title = "Eerder op NAS";
          }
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
      if (state.movieRequested || item.status?.code === "in_queue") {
        requestBtn.textContent = "In queue";
        requestBtn.disabled = true;
      } else if (item.status?.code === "available") {
        requestBtn.textContent = "Op NAS";
        requestBtn.disabled = true;
      } else if (item.status?.code === "blacklisted") {
        requestBtn.textContent = "Geblokkeerd";
        requestBtn.disabled = true;
      } else if (blockedByStatus) {
        requestBtn.textContent = item.status.label;
        requestBtn.disabled = true;
      } else {
        requestBtn.textContent = "Aanvragen";
        if (item.status?.code === "deleted") {
          requestBtn.title = "Eerder op NAS";
        }
        requestBtn.disabled = state.submitting;
        requestBtn.addEventListener("click", () => {
          state.requestError = "";
          state.successMessage = "";
          state.pendingConfirm = {};
          this._refreshSingleSearchRow(item);
        });
      }
      actionsRow.appendChild(requestBtn);
    } else if (hasSeasonChips) {
      // TV series with season list: ONE central action button below the chips
      const selectedSorted = Array.from(state.selectedSeasons).sort((a, b) => a - b);
      const releasedSeasons = item.seasons.filter((s) => !s.isUpcoming);
      const season1Entry = item.seasons.find((s) => s.seasonNumber === 1);
      const season1Open = Boolean(season1Entry && isSeasonRequestable(season1Entry));
      const allReleasedOnNas =
        releasedSeasons.length > 0 &&
        releasedSeasons.every((s) => s.statusCode === "available");
      const allReleasedBlocked =
        releasedSeasons.length > 0 &&
        releasedSeasons.every((s) => s.statusCode === "blacklisted");

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";

      if (selectedSorted.length > 0) {
        actionBtn.className = "btn btn-primary btn-compact";
        actionBtn.textContent = formatSelectedSeasonsButtonLabel(selectedSorted);
        actionBtn.disabled = state.submitting;
        actionBtn.addEventListener("click", () => {
          state.requestError = "";
          state.successMessage = "";
          state.pendingConfirm = { seasons: selectedSorted };
          this._refreshSingleSearchRow(item);
        });
      } else if (season1Open) {
        actionBtn.className = "btn btn-primary btn-compact";
        actionBtn.textContent = "Seizoen 1 aanvragen";
        actionBtn.disabled = state.submitting;
        actionBtn.addEventListener("click", () => {
          state.requestError = "";
          state.successMessage = "";
          state.pendingConfirm = { seasons: [1] };
          this._refreshSingleSearchRow(item);
        });
      } else {
        actionBtn.className = "btn btn-muted btn-compact";
        actionBtn.disabled = true;
        if (allReleasedOnNas) {
          actionBtn.textContent = "Alles op NAS";
        } else if (allReleasedBlocked) {
          actionBtn.textContent = "Geblokkeerd";
        } else if (releasedSeasons.length === 0) {
          actionBtn.textContent = "Nog niet uitgebracht";
        } else {
          actionBtn.textContent = "Kies een seizoen";
        }
      }

      actionsRow.appendChild(actionBtn);
    } else {
      // Fallback without rest_command or season list: Season 1 + manual Ander seizoen
      const isSeriesBlocked = item.status?.code === "blacklisted";
      const season1LocallyQueued = state.localRequestedSeasons.has(1);

      const season1Btn = document.createElement("button");
      season1Btn.type = "button";
      season1Btn.className = "btn btn-primary btn-compact";

      if (isSeriesBlocked) {
        season1Btn.textContent = "Geblokkeerd";
        season1Btn.disabled = true;
      } else if (season1LocallyQueued) {
        season1Btn.textContent = "S1 in queue";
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

      if (!isSeriesBlocked) {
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

  _updateLocalStatusAfterRequest(item, payload) {
    const state = this._getItemState(item.key);
    const cached = this._detailsCache.get(item.key);

    if (item.mediaType === "movie") {
      state.movieRequested = true;
      item.rawStatus = "pending";
      item.status = mapMediaStatus("pending");
      if (cached) {
        cached.rawMediaStatus = "pending";
        cached.mediaStatusCode = "pending";
      }
      return;
    }

    if (item.mediaType === "tv" && Array.isArray(payload.seasons)) {
      for (const sNum of payload.seasons) {
        state.localRequestedSeasons.add(sNum);
      }
      state.selectedSeasons.clear();

      if (Array.isArray(item.seasons)) {
        item.seasons = item.seasons.map((s) =>
          payload.seasons.includes(s.seasonNumber) && isSeasonRequestable(s)
            ? { ...s, statusCode: "pending" }
            : s
        );
      }

      if (!item.status || item.status.code === "deleted") {
        item.rawStatus = "pending";
        item.status = mapMediaStatus("pending");
      }

      if (cached && Array.isArray(cached.seasons)) {
        cached.seasons = cached.seasons.map((s) =>
          payload.seasons.includes(s.seasonNumber) && isSeasonRequestable(s)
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
