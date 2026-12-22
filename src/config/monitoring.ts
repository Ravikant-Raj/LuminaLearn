/**
 * Monitoring Configuration
 * Specifies metrics, dashboards, and alerting rules for LuminaLearn
 */

export const MONITORING_CONFIG = {
  // =========================================================================
  // APPLICATION PERFORMANCE METRICS
  // =========================================================================
  applicationMetrics: {
    // Page load performance
    pageLoadTime: {
      metric: "browser.page_load_time",
      unit: "milliseconds",
      threshold: {
        warning: 3000,
        critical: 5000,
      },
      slo: "95th percentile < 2.5s",
    },

    // Core Web Vitals
    largestContentfulPaint: {
      metric: "browser.web_vitals.lcp",
      unit: "milliseconds",
      threshold: {
        good: 2500,
        needsImprovement: 4000,
      },
      slo: "75th percentile < 2.5s",
    },

    firstInputDelay: {
      metric: "browser.web_vitals.fid",
      unit: "milliseconds",
      threshold: {
        good: 100,
        needsImprovement: 300,
      },
      slo: "75th percentile < 100ms",
    },

    cumulativeLayoutShift: {
      metric: "browser.web_vitals.cls",
      unit: "score",
      threshold: {
        good: 0.1,
        needsImprovement: 0.25,
      },
      slo: "75th percentile < 0.1",
    },

    // JavaScript errors
    jsErrors: {
      metric: "browser.errors.frontend_errors",
      unit: "count",
      threshold: {
        warning: 10,
        critical: 50,
      },
      slo: "< 1 error per 10k sessions",
    },

    // API latency
    apiLatency: {
      metric: "trace.web.request.duration",
      unit: "milliseconds",
      threshold: {
        warning: 1000,
        critical: 3000,
      },
      slo: "p95 < 500ms",
      byEndpoint: true,
    },
  },

  // =========================================================================
  // DATABASE METRICS
  // =========================================================================
  databaseMetrics: {
    queryTime: {
      metric: "database.query.duration",
      unit: "milliseconds",
      threshold: {
        warning: 500,
        critical: 1000,
      },
      slo: "p95 < 200ms",
    },

    connectionPoolUsage: {
      metric: "database.connection_pool.usage",
      unit: "percentage",
      threshold: {
        warning: 70,
        critical: 90,
      },
      slo: "< 50%",
    },

    activeConnections: {
      metric: "database.active_connections",
      unit: "count",
      threshold: {
        warning: 80,
        critical: 95,
      },
    },

    errorRate: {
      metric: "database.errors",
      unit: "percentage",
      threshold: {
        warning: 0.1,
        critical: 1.0,
      },
      slo: "< 0.01%",
    },

    replicationLag: {
      metric: "database.replication_lag",
      unit: "milliseconds",
      threshold: {
        warning: 1000,
        critical: 5000,
      },
      slo: "< 100ms",
    },
  },

  // =========================================================================
  // INFRASTRUCTURE METRICS
  // =========================================================================
  infrastructureMetrics: {
    cpuUtilization: {
      metric: "system.cpu.utilization",
      unit: "percentage",
      threshold: {
        warning: 70,
        critical: 90,
      },
      slo: "< 60%",
    },

    memoryUtilization: {
      metric: "system.memory.utilization",
      unit: "percentage",
      threshold: {
        warning: 75,
        critical: 90,
      },
      slo: "< 70%",
    },

    diskUtilization: {
      metric: "system.disk.utilization",
      unit: "percentage",
      threshold: {
        warning: 80,
        critical: 95,
      },
      slo: "< 70%",
    },

    networkLatency: {
      metric: "network.latency",
      unit: "milliseconds",
      threshold: {
        warning: 100,
        critical: 300,
      },
      slo: "< 50ms",
    },
  },

  // =========================================================================
  // BUSINESS METRICS
  // =========================================================================
  businessMetrics: {
    activeUsers: {
      metric: "business.active_users",
      unit: "count",
      tracking: "hourly",
    },

    loginSuccessRate: {
      metric: "business.login_success_rate",
      unit: "percentage",
      slo: "> 99.5%",
    },

    courseCompletionRate: {
      metric: "business.course_completion_rate",
      unit: "percentage",
      tracking: "daily",
    },

    userEngagementTime: {
      metric: "business.engagement_time",
      unit: "minutes",
      tracking: "daily",
    },

    apiUsageByTenant: {
      metric: "business.api_usage",
      unit: "requests",
      tracking: "hourly",
    },
  },

  // =========================================================================
  // SECURITY METRICS
  // =========================================================================
  securityMetrics: {
    failedLoginAttempts: {
      metric: "security.failed_login_attempts",
      unit: "count",
      threshold: {
        warning: 5,
        critical: 20,
      },
      trackBy: "ip_address",
    },

    sqlInjectionAttempts: {
      metric: "security.sql_injection_attempts",
      unit: "count",
      threshold: {
        warning: 1,
        critical: 5,
      },
    },

    xssAttempts: {
      metric: "security.xss_attempts",
      unit: "count",
      threshold: {
        warning: 1,
        critical: 5,
      },
    },

    unauthorizedAccessAttempts: {
      metric: "security.unauthorized_access",
      unit: "count",
      threshold: {
        warning: 10,
        critical: 50,
      },
    },

    certificateExpiry: {
      metric: "security.certificate_expiry",
      unit: "days",
      threshold: {
        warning: 30,
        critical: 7,
      },
    },
  },
};

// =========================================================================
// DASHBOARD SPECIFICATIONS
// =========================================================================
export const DASHBOARDS = {
  // Main operations dashboard
  operations: {
    name: "Operations Overview",
    description: "Real-time system health and performance metrics",
    widgets: [
      {
        type: "metric",
        title: "Current Status",
        metrics: ["uptime_percentage", "error_rate", "api_latency_p95"],
      },
      {
        type: "timeseries",
        title: "Page Load Time Trend",
        metric: "browser.page_load_time",
        groupBy: "environment",
      },
      {
        type: "timeseries",
        title: "Database Query Duration",
        metric: "database.query.duration",
        groupBy: "operation_type",
      },
      {
        type: "gauge",
        title: "CPU Utilization",
        metric: "system.cpu.utilization",
      },
      {
        type: "gauge",
        title: "Memory Utilization",
        metric: "system.memory.utilization",
      },
      {
        type: "timeseries",
        title: "Active Connections",
        metric: "database.active_connections",
      },
      {
        type: "heatmap",
        title: "Error Rate by Endpoint",
        metric: "api.error_rate",
        groupBy: "endpoint",
      },
    ],
  },

  // User experience dashboard
  userExperience: {
    name: "User Experience",
    description: "Core Web Vitals and frontend performance",
    widgets: [
      {
        type: "metric",
        title: "Core Web Vitals Summary",
        metrics: ["lcp", "fid", "cls"],
      },
      {
        type: "timeseries",
        title: "Largest Contentful Paint (LCP)",
        metric: "browser.web_vitals.lcp",
        percentiles: [50, 75, 95],
      },
      {
        type: "timeseries",
        title: "First Input Delay (FID)",
        metric: "browser.web_vitals.fid",
        percentiles: [50, 75, 95],
      },
      {
        type: "timeseries",
        title: "Cumulative Layout Shift (CLS)",
        metric: "browser.web_vitals.cls",
        percentiles: [50, 75, 95],
      },
      {
        type: "timeseries",
        title: "JavaScript Errors",
        metric: "browser.errors.frontend_errors",
      },
    ],
  },

  // Database health dashboard
  database: {
    name: "Database Health",
    description: "Database performance and reliability",
    widgets: [
      {
        type: "metric",
        title: "Database Status",
        metrics: ["connection_status", "replication_status"],
      },
      {
        type: "timeseries",
        title: "Query Duration by Operation",
        metric: "database.query.duration",
        groupBy: "operation_type",
      },
      {
        type: "timeseries",
        title: "Connection Pool Usage",
        metric: "database.connection_pool.usage",
      },
      {
        type: "timeseries",
        title: "Database Error Rate",
        metric: "database.errors",
      },
      {
        type: "timeseries",
        title: "Replication Lag",
        metric: "database.replication_lag",
      },
      {
        type: "table",
        title: "Slow Queries",
        metric: "database.slow_queries",
        limit: 10,
      },
    ],
  },

  // Business metrics dashboard
  business: {
    name: "Business Metrics",
    description: "Key business performance indicators",
    widgets: [
      {
        type: "metric",
        title: "Active Users (24h)",
        metric: "business.active_users",
      },
      {
        type: "metric",
        title: "Login Success Rate",
        metric: "business.login_success_rate",
      },
      {
        type: "timeseries",
        title: "Active Users Over Time",
        metric: "business.active_users",
        resolution: "1h",
      },
      {
        type: "timeseries",
        title: "Course Completion Rate",
        metric: "business.course_completion_rate",
        resolution: "1d",
      },
      {
        type: "timeseries",
        title: "API Usage by Endpoint",
        metric: "business.api_usage",
        groupBy: "endpoint",
      },
    ],
  },

  // Security dashboard
  security: {
    name: "Security Monitoring",
    description: "Security threats and attack attempts",
    widgets: [
      {
        type: "metric",
        title: "Active Threats",
        metrics: [
          "failed_login_attempts",
          "sql_injection_attempts",
          "unauthorized_access",
        ],
      },
      {
        type: "timeseries",
        title: "Failed Login Attempts",
        metric: "security.failed_login_attempts",
        groupBy: "ip_address",
      },
      {
        type: "timeseries",
        title: "Attack Detection Events",
        metric: "security.detection_events",
        groupBy: "attack_type",
      },
      {
        type: "gauge",
        title: "SSL Certificate Expiry (Days)",
        metric: "security.certificate_expiry",
      },
      {
        type: "table",
        title: "Blocked IPs",
        metric: "security.blocked_ips",
        limit: 20,
      },
    ],
  },

  // Deployment dashboard
  deployment: {
    name: "Deployment Status",
    description: "Deployment history and rollback information",
    widgets: [
      {
        type: "metric",
        title: "Current Version",
        metric: "deployment.current_version",
      },
      {
        type: "timeseries",
        title: "Deployment Timeline",
        metric: "deployment.events",
      },
      {
        type: "table",
        title: "Recent Deployments",
        metric: "deployment.history",
        limit: 10,
      },
      {
        type: "metric",
        title: "Deployment Success Rate",
        metric: "deployment.success_rate",
      },
    ],
  },
};

// =========================================================================
// ALERTING RULES
// =========================================================================
export const ALERT_RULES = {
  // Critical alerts
  critical: [
    {
      name: "Service Down",
      metric: "uptime_percentage",
      condition: "< 50",
      duration: "1m",
      severity: "critical",
      channels: ["slack", "pagerduty", "email"],
    },
    {
      name: "Database Connection Lost",
      metric: "database.connection_status",
      condition: "== disconnected",
      duration: "1m",
      severity: "critical",
      channels: ["slack", "pagerduty"],
    },
    {
      name: "High Error Rate",
      metric: "api.error_rate",
      condition: "> 10%",
      duration: "5m",
      severity: "critical",
      channels: ["slack", "pagerduty"],
    },
    {
      name: "Memory Usage Critical",
      metric: "system.memory.utilization",
      condition: "> 90%",
      duration: "2m",
      severity: "critical",
      channels: ["slack", "pagerduty"],
    },
  ],

  // Warning alerts
  warning: [
    {
      name: "High API Latency",
      metric: "api.latency_p95",
      condition: "> 1000ms",
      duration: "5m",
      severity: "warning",
      channels: ["slack"],
    },
    {
      name: "High Database Query Time",
      metric: "database.query.duration",
      condition: "p95 > 500ms",
      duration: "10m",
      severity: "warning",
      channels: ["slack"],
    },
    {
      name: "Memory Usage High",
      metric: "system.memory.utilization",
      condition: "> 75%",
      duration: "5m",
      severity: "warning",
      channels: ["slack"],
    },
    {
      name: "CPU Usage High",
      metric: "system.cpu.utilization",
      condition: "> 70%",
      duration: "10m",
      severity: "warning",
      channels: ["slack"],
    },
    {
      name: "Failed Login Spike",
      metric: "security.failed_login_attempts",
      condition: "> 20 in 5m",
      duration: "5m",
      severity: "warning",
      channels: ["slack"],
    },
    {
      name: "Certificate Expiring Soon",
      metric: "security.certificate_expiry",
      condition: "< 30 days",
      duration: "once",
      severity: "warning",
      channels: ["slack", "email"],
    },
  ],

  // Info alerts
  info: [
    {
      name: "High Active Users",
      metric: "business.active_users",
      condition: "> 1000",
      duration: "5m",
      severity: "info",
      channels: ["slack"],
    },
  ],
};

// =========================================================================
// NOTIFICATION CHANNELS
// =========================================================================
export const NOTIFICATION_CHANNELS = {
  slack: {
    type: "webhook",
    url: process.env.SLACK_WEBHOOK_URL,
    messageTemplate: "default",
  },
  email: {
    type: "email",
    recipients: [process.env.ALERT_EMAIL],
    htmlTemplate: "alert",
  },
  pagerduty: {
    type: "webhook",
    url: process.env.PAGERDUTY_WEBHOOK_URL,
    serviceKey: process.env.PAGERDUTY_SERVICE_KEY,
  },
};
