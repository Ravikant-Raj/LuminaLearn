/**
 * Security Headers & Content Security Policy Configuration
 * Protects against XSS, clickjacking, and other web vulnerabilities
 */

export const SECURITY_HEADERS = {
  // Prevent MIME type sniffing
  "X-Content-Type-Options": "nosniff",

  // Prevent clickjacking attacks
  "X-Frame-Options": "DENY",

  // Enable XSS protection in older browsers
  "X-XSS-Protection": "1; mode=block",

  // Referrer policy - control what referrer info is shared
  "Referrer-Policy": "strict-origin-when-cross-origin",

  // Permissions policy - disable unnecessary APIs
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",

  // HSTS - force HTTPS connections
  "Strict-Transport-Security":
    "max-age=31536000; includeSubDomains; preload",

  // Additional security headers
  "X-Permitted-Cross-Domain-Policies": "none",
};

export const CONTENT_SECURITY_POLICY = {
  // Development CSP (more permissive for development)
  development: {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'", // Only for development
      "https://cdn.jsdelivr.net",
      "https://unpkg.com",
      "https://www.googletagmanager.com",
      "https://www.google-analytics.com",
    ],
    "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
    "img-src": ["'self'", "data:", "https:", "blob:"],
    "font-src": ["'self'", "https://fonts.gstatic.com"],
    "connect-src": [
      "'self'",
      "http://localhost:3000",
      "https://nntrcudssblnpnnmktry.supabase.co",
      "https://analytics.google.com",
      "https://*.sentry.io",
      "https://datadoghq.com",
    ],
    "media-src": ["'self'", "blob:", "https:"],
    "object-src": ["'none'"],
    "frame-ancestors": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
  },

  // Production CSP (strict)
  production: {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "https://cdn.jsdelivr.net",
      "https://www.googletagmanager.com",
      "https://www.google-analytics.com",
    ],
    "style-src": ["'self'", "https://fonts.googleapis.com"],
    "img-src": ["'self'", "data:", "https://nntrcudssblnpnnmktry.supabase.co"],
    "font-src": ["'self'", "https://fonts.gstatic.com"],
    "connect-src": [
      "'self'",
      "https://luminalearn.vercel.app",
      "https://nntrcudssblnpnnmktry.supabase.co",
      "https://analytics.google.com",
      "https://*.sentry.io",
    ],
    "media-src": ["'self'", "https://nntrcudssblnpnnmktry.supabase.co"],
    "object-src": ["'none'"],
    "frame-ancestors": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "upgrade-insecure-requests": [],
  },

  // Reporting endpoint for CSP violations
  reportUri: "/api/security/csp-report",
};

/**
 * Formats CSP directives into header string
 */
export function formatCSPHeader(csp: Record<string, string[]>): string {
  return Object.entries(csp)
    .filter(([, values]) => values.length > 0 || typeof values === "string")
    .map(([key, values]) => {
      if (Array.isArray(values)) {
        return `${key} ${values.join(" ")}`;
      }
      return key;
    })
    .join("; ");
}

/**
 * Get appropriate CSP based on environment
 */
export function getCSPForEnvironment(): Record<string, string[]> {
  const env = process.env.NODE_ENV || "development";
  return env === "production"
    ? CONTENT_SECURITY_POLICY.production
    : CONTENT_SECURITY_POLICY.development;
}

/**
 * Additional security recommendations
 */
export const SECURITY_RECOMMENDATIONS = {
  // CORS configuration
  cors: {
    allowedOrigins: [
      "http://localhost:3000",
      "https://luminalearn.vercel.app",
    ],
    allowedMethods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "X-CSRF-Token",
    ],
    credentials: true,
    maxAge: 86400,
  },

  // CSRF protection
  csrf: {
    enabled: true,
    tokenLength: 32,
    tokenHeader: "X-CSRF-Token",
    cookieName: "csrf-token",
    cookieSecure: true,
    cookieHttpOnly: true,
    cookieSameSite: "Strict",
  },

  // Rate limiting
  rateLimiting: {
    enabled: true,
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100,
    skipSuccessfulRequests: false,
  },

  // Input validation
  inputValidation: {
    maxJsonSize: "1mb",
    maxUrlEncodedSize: "1mb",
    sanitizeHtml: true,
    stripUnknownTags: true,
  },

  // Password requirements
  passwordPolicy: {
    minLength: 12,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    specialChars: "!@#$%^&*()_+-=[]{}|;:,.<>?",
    expirationDays: 90,
    historyCount: 5, // Cannot reuse last 5 passwords
  },

  // Session security
  sessionSecurity: {
    cookieSecure: true,
    cookieHttpOnly: true,
    cookieSameSite: "Strict",
    sessionTimeout: 3600, // 1 hour
    absoluteTimeout: 86400, // 24 hours
    regenerateOnLogin: true,
    regenerateOnPrivilegeChange: true,
  },

  // TLS/SSL configuration
  tls: {
    minVersion: "TLSv1.3",
    cipherSuites: [
      "TLS_AES_256_GCM_SHA384",
      "TLS_CHACHA20_POLY1305_SHA256",
      "TLS_AES_128_GCM_SHA256",
    ],
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  },

  // API security
  apiSecurity: {
    requireAuthentication: true,
    requireHttps: true,
    apiVersioning: true,
    deprecationHeaders: true,
  },

  // Logging and monitoring
  logging: {
    logSecurityEvents: true,
    logFailedAuthentication: true,
    logPrivilegeChanges: true,
    logDataAccess: true,
    logConfiguration: true,
    retentionDays: 90,
  },
};
