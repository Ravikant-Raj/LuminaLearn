/**
 * Performance configuration for LuminaLearn.
 *
 * Values here reflect this project's actual routes and data model (subjects,
 * topics, notes, drawings, resources), not a generic course platform.
 */

// ===========================================================================
// API CACHE POLICY
// ===========================================================================

export const CACHE_POLICIES = {
  /** Authenticated, per-user data: never shared or cached. */
  private: "private, no-store, max-age=0, must-revalidate",
  /** Public / reference data that may sit on the CDN briefly. */
  publicShort: "public, max-age=60, s-maxage=300, stale-while-revalidate=60",
  /** Immutable build output. */
  immutable: "public, max-age=31536000, immutable",
} as const;

/** Routes whose responses must never be cached by intermediaries. */
export const NO_CACHE_ROUTES = [
  "/api/notes",
  "/api/drawings",
  "/api/resources",
  "/api/subjects",
  "/api/topics",
  "/api/favorites",
  "/api/progress",
  "/api/profile",
  "/api/search",
  "/api/comments",
  "/api/shares",
  "/api/permissions",
  "/api/analytics",
] as const;

// ===========================================================================
// IMAGE OPTIMIZATION
// ===========================================================================

export const IMAGE_CONFIG = {
  deviceSizes: [640, 750, 828, 1080, 1200, 1920],
  imageSizes: [32, 48, 64, 96, 128, 256],
  formats: ["image/avif", "image/webp"],
  /** Quality targets for Supabase-hosted assets and YouTube thumbnails. */
  quality: {
    thumbnail: 75,
    content: 85,
  },
  minimumCacheTTL: 60,
} as const;

// ===========================================================================
// DATABASE GUIDANCE
// ===========================================================================

export const DATABASE_GUIDANCE = {
  tableIndexes: [
    { table: "notes", columns: ["user_id", "last_edited_at"], reason: "recents + dashboard queries" },
    { table: "topics", columns: ["subject_id", "parent_id", "sort_order"], reason: "tree assembly" },
    { table: "comments", columns: ["note_id", "created_at"], reason: "thread hydration" },
    { table: "shares", columns: ["resource_id", "revoked_at"], reason: "active share lookups" },
    {
      table: "permissions",
      columns: ["user_id", "resource_type", "resource_id"],
      reason: "authorization checks",
    },
    { table: "activity_logs", columns: ["resource_id", "timestamp"], reason: "timeline feeds" },
  ],
  resultCaching: {
    /** Lists are user-scoped, so cache client-side rather than in a shared tier. */
    strategy: "client-side via React Query / SWR semantics",
    note: "Avoid server caching for user-scoped content to prevent cross-user leakage.",
  },
  slowQueryThresholdMs: 100,
} as const;

// ===========================================================================
// PERFORMANCE BUDGETS
// ===========================================================================

export const PERFORMANCE_BUDGETS = {
  webVitals: {
    largestContentfulPaint: 2500,
    firstInputDelay: 100,
    cumulativeLayoutShift: 0.1,
  },
  apiLatency: {
    p95Ms: 500,
    p99Ms: 1000,
    errorRate: 0.001,
  },
  bundles: {
    firstLoadJsKb: 250,
    noteEditorChunkKb: 150,
    excalidrawChunkKb: 300,
  },
} as const;

// ===========================================================================
// CLIENT PERFORMANCE
// ===========================================================================

export const CLIENT_PERFORMANCE = {
  /** Debounce window for global search input. */
  searchDebounceMs: 200,
  /** Autosave debounce for the rich note editor. */
  noteAutosaveDebounceMs: 800,
  /** Debounce for persisting Excalidraw scenes. */
  drawingAutosaveDebounceMs: 2000,
  /** Page sizes for paginated lists. */
  defaultPageSize: 20,
  maxPageSize: 100,
} as const;