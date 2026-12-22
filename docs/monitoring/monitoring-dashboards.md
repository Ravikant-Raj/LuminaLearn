# Monitoring Dashboard Specifications - LuminaLearn

## Dashboard Architecture Overview

LuminaLearn uses a multi-dashboard approach for comprehensive monitoring across operations, performance, security, and business metrics.

## Dashboard 1: Operations Overview

**Purpose**: Real-time system health, infrastructure status, and incident awareness
**Audience**: DevOps, SRE, On-Call Engineer
**Update Frequency**: Real-time (5-second refresh)
**Access**: Public dashboard (read-only)

### Widgets

#### 1.1 Service Status Summary
- **Type**: Status indicator cards
- **Metrics**:
  - Uptime percentage (target: > 99.9%)
  - Overall error rate (target: < 0.1%)
  - API latency p95 (target: < 500ms)
  - Database latency p95 (target: < 200ms)
- **Alert Thresholds**:
  - Uptime drops below 99%: WARNING
  - Uptime drops below 95%: CRITICAL
- **Actions**: Click to drill into details

#### 1.2 Page Load Time Trend
- **Type**: Time series chart (line graph)
- **Metric**: `browser.page_load_time`
- **Time Range**: Last 24 hours
- **Grouping**: By environment (staging/prod)
- **Target Line**: 2.5 seconds (SLO)
- **Alert**: Exceeds 3 seconds for 5 minutes

#### 1.3 Database Query Duration
- **Type**: Time series chart (box plot or percentile)
- **Metric**: `database.query.duration`
- **Time Range**: Last 1 hour
- **Grouping**: By operation type (SELECT/INSERT/UPDATE/DELETE)
- **Percentiles**: p50, p95, p99
- **Target**: p95 < 200ms
- **Alert**: p95 exceeds 500ms

#### 1.4 CPU Utilization
- **Type**: Gauge chart
- **Metric**: `system.cpu.utilization`
- **Thresholds**:
  - Green: < 50%
  - Yellow: 50-70%
  - Red: > 70%
- **Target**: < 60%

#### 1.5 Memory Utilization
- **Type**: Gauge chart
- **Metric**: `system.memory.utilization`
- **Thresholds**:
  - Green: < 50%
  - Yellow: 50-75%
  - Red: > 75%
- **Target**: < 70%

#### 1.6 Active Database Connections
- **Type**: Time series chart
- **Metric**: `database.active_connections`
- **Time Range**: Last 1 hour
- **Alert**: Exceeds 80% of max connections

#### 1.7 Error Rate by Endpoint
- **Type**: Heatmap
- **Metric**: `api.error_rate`
- **Grouped By**: Endpoint
- **Time Range**: Last 1 hour
- **Sort**: By error rate (descending)
- **Alert**: Any endpoint > 5% error rate

#### 1.8 Deployment Status
- **Type**: Status badge + history
- **Info**: Current version, deployment time, status
- **History**: Last 5 deployments with timestamps
- **Rollback**: One-click rollback to previous

## Dashboard 2: User Experience (Core Web Vitals)

**Purpose**: Monitor end-user experience and page performance
**Audience**: Product, Frontend, DevOps
**Update Frequency**: Real-time
**Access**: Public dashboard

### Widgets

#### 2.1 Core Web Vitals Summary
- **Type**: 3-card summary
- **Cards**:
  1. **LCP** (Largest Contentful Paint)
     - Target: < 2.5s (green)
     - Acceptable: 2.5-4s (yellow)
     - Poor: > 4s (red)
  2. **FID** (First Input Delay)
     - Target: < 100ms (green)
     - Acceptable: 100-300ms (yellow)
     - Poor: > 300ms (red)
  3. **CLS** (Cumulative Layout Shift)
     - Target: < 0.1 (green)
     - Acceptable: 0.1-0.25 (yellow)
     - Poor: > 0.25 (red)

#### 2.2 LCP Trend
- **Type**: Time series chart with percentiles
- **Metric**: `browser.web_vitals.lcp`
- **Percentiles**: p50, p75, p95
- **Time Range**: Last 24 hours
- **Comparison**: vs. last week same time

#### 2.3 FID Trend
- **Type**: Time series chart
- **Metric**: `browser.web_vitals.fid`
- **Percentiles**: p50, p75, p95
- **Time Range**: Last 24 hours

#### 2.4 CLS Trend
- **Type**: Time series chart
- **Metric**: `browser.web_vitals.cls`
- **Percentiles**: p50, p75, p95
- **Time Range**: Last 24 hours

#### 2.5 JavaScript Errors
- **Type**: Time series chart
- **Metric**: `browser.errors.frontend_errors`
- **Time Range**: Last 1 hour
- **Alert**: > 10 errors in 5 minutes

#### 2.6 Page Load Distribution
- **Type**: Histogram
- **Metric**: `browser.page_load_time`
- **Buckets**: 1-2s, 2-3s, 3-4s, 4-5s, > 5s
- **Display**: Count and percentage in each bucket

#### 2.7 Browser Compatibility
- **Type**: Pie chart
- **Metric**: Session count by browser
- **Top**: Chrome, Firefox, Safari, Edge, Others
- **Info**: Version breakdowns available

#### 2.8 Device Type Performance
- **Type**: Comparison bars
- **Metric**: Page load time by device type (desktop/mobile/tablet)
- **Time Range**: Last 24 hours

## Dashboard 3: Database Health

**Purpose**: Monitor database performance and reliability
**Audience**: Database Administrator, DevOps
**Update Frequency**: Real-time
**Access**: Restricted (admin only)

### Widgets

#### 3.1 Database Status
- **Type**: Connection status badge + metrics
- **Info**:
  - Connection status: Connected/Disconnected
  - Replication status: In Sync/Lagging/Failed
  - Last backup: Timestamp and status
  - PITR window: Available days

#### 3.2 Query Duration by Operation
- **Type**: Box plot or stacked bar chart
- **Metric**: `database.query.duration`
- **Grouped By**: Operation type (SELECT, INSERT, UPDATE, DELETE, etc.)
- **Display**: p50, p95, p99 for each
- **Sort**: By p95 (descending)

#### 3.3 Connection Pool Usage
- **Type**: Time series area chart
- **Metric**: `database.connection_pool.usage`
- **Time Range**: Last 1 hour
- **Alert Line**: 70% (warning), 90% (critical)

#### 3.4 Database Error Rate
- **Type**: Time series chart
- **Metric**: `database.errors`
- **Time Range**: Last 1 hour
- **Grouped By**: Error type
- **Alert**: Any error spike

#### 3.5 Replication Lag
- **Type**: Time series chart
- **Metric**: `database.replication_lag`
- **Time Range**: Last 1 hour
- **Target Line**: 100ms
- **Alert**: Exceeds 1000ms

#### 3.6 Slow Queries
- **Type**: Table (top 10)
- **Columns**: Query, Duration, Count, Last Seen
- **Sort**: By duration (descending)
- **Threshold**: Queries > 500ms
- **Refresh**: Every 5 minutes

#### 3.7 Lock Contention
- **Type**: Time series chart
- **Metric**: `database.lock_wait_time`
- **Time Range**: Last 1 hour
- **Alert**: Lock wait > 100ms

#### 3.8 Backup Status
- **Type**: Status + history table
- **Info**:
  - Last backup: Time, size, duration
  - Next backup: Scheduled time
  - Recent backups: Last 7 with status
  - Verification results: Pass/Fail

## Dashboard 4: Business Metrics

**Purpose**: Track key business performance indicators
**Audience**: Product, Business, Executives
**Update Frequency**: 5-minute refresh
**Access**: Public dashboard (read-only)

### Widgets

#### 4.1 Active Users (24h)
- **Type**: Large number card
- **Metric**: `business.active_users`
- **Context**: Comparison to yesterday, last week
- **Trend**: Up/down arrow with percentage

#### 4.2 Login Success Rate
- **Type**: Percentage card
- **Metric**: `business.login_success_rate`
- **Target**: > 99.5%
- **Alert**: Below 99%

#### 4.3 Active Users Trend
- **Type**: Time series chart
- **Metric**: `business.active_users`
- **Time Range**: Last 7 days
- **Resolution**: 1 hour
- **Context**: Daily breakdown

#### 4.4 Course Completion Rate
- **Type**: Time series chart
- **Metric**: `business.course_completion_rate`
- **Time Range**: Last 30 days
- **Resolution**: 1 day
- **Target Line**: Historical average

#### 4.5 API Usage by Endpoint
- **Type**: Stacked bar chart
- **Metric**: `business.api_usage`
- **Grouped By**: Endpoint
- **Time Range**: Last 24 hours
- **Top Endpoints**: Most used (top 10)

#### 4.6 New User Signups
- **Type**: Time series chart
- **Metric**: Daily new user count
- **Time Range**: Last 30 days
- **Comparison**: vs. previous month

#### 4.7 User Engagement Time
- **Type**: Average metric
- **Metric**: `business.engagement_time`
- **Display**: Average daily minutes per user
- **Comparison**: vs. previous day/week

#### 4.8 Course Enrollment Trend
- **Type**: Time series chart
- **Metric**: Daily course enrollments
- **Time Range**: Last 30 days
- **Grouped By**: Course category (optional)

## Dashboard 5: Security Monitoring

**Purpose**: Detect and respond to security threats
**Audience**: Security team, DevOps, On-Call
**Update Frequency**: Real-time
**Access**: Restricted (security team only)

### Widgets

#### 5.1 Active Threat Summary
- **Type**: Alert cards
- **Displays**:
  - Failed login attempts (last 1h)
  - SQL injection attempts
  - Unauthorized access attempts
  - Any blocked IPs

#### 5.2 Failed Login Attempts
- **Type**: Time series chart
- **Metric**: `security.failed_login_attempts`
- **Time Range**: Last 24 hours
- **Grouped By**: IP address
- **Alert**: > 5 attempts from same IP in 5 min

#### 5.3 Attack Detection Events
- **Type**: Time series chart
- **Metric**: `security.detection_events`
- **Time Range**: Last 24 hours
- **Grouped By**: Attack type (XSS, SQL injection, etc.)

#### 5.4 Blocked IPs
- **Type**: Table
- **Columns**: IP, Reason, Attempts, Last Seen, Action
- **Displays**: Top 20 blocked IPs
- **Actions**: Whitelist/unblock IP

#### 5.5 SSL Certificate Status
- **Type**: Status card
- **Info**:
  - Certificate: Valid/Expired/Expiring
  - Days until expiry: Countdown
  - Issuer: Certificate authority
  - Alert**: < 30 days to expiry

#### 5.6 Authentication Method Usage
- **Type**: Pie chart
- **Metric**: Login attempts by method (email/OAuth/etc.)
- **Time Range**: Last 24 hours

#### 5.7 Suspicious Activity Log
- **Type**: Table (last 20 events)
- **Columns**: Timestamp, Event Type, User/IP, Action, Status
- **Alert**: High-severity items highlighted
- **Filter**: By severity or type

#### 5.8 Compliance Status
- **Type**: Checklist
- **Items**:
  - [ ] SSL/TLS current and valid
  - [ ] Security headers present
  - [ ] Rate limiting active
  - [ ] CSRF protection enabled
  - [ ] Input validation enabled
  - [ ] Audit logging enabled

## Dashboard 6: Deployment Status

**Purpose**: Track deployments, versions, and rollbacks
**Audience**: DevOps, Engineering, Executives
**Update Frequency**: Real-time
**Access**: Public dashboard

### Widgets

#### 6.1 Current Version
- **Type**: Badge/card
- **Displays**: Version number, deployment time, environment
- **Link**: To GitHub release notes

#### 6.2 Deployment Timeline
- **Type**: Timeline visualization
- **Displays**: Last 10 deployments
- **Info**: Version, environment, timestamp, status (success/failed/rolled back)
- **Actions**: View logs, rollback

#### 6.3 Deployment Frequency
- **Type**: Bar chart
- **Metric**: Deployments per day (last 30 days)
- **Context**: Average deployment frequency

#### 6.4 Deployment Success Rate
- **Type**: Large percentage
- **Metric**: Successful deployments / total deployments
- **Time Range**: Last 30 days
- **Target**: > 95%

#### 6.5 Mean Time to Deployment (MTTR)
- **Type**: Average duration
- **Metric**: Average time from commit to production
- **Display**: In hours/minutes
- **Context**: Compare to previous month

#### 6.6 Rollback History
- **Type**: Table
- **Columns**: Version, Reason, Timestamp, Triggered By
- **Displays**: Last 20 rollbacks
- **Context**: Reason breakdown (health check failed, bugs, etc.)

#### 6.7 Version Comparison
- **Type**: Detailed diff view
- **Displays**: Changes between current and previous version
- **Info**: Commits, files changed, tests affected

#### 6.8 Deployment Alerts
- **Type**: Alert list
- **Displays**: Failed deployments, health check failures
- **Alert**: Active incidents highlighted

## Alerting Integration

All dashboards integrate with notification channels:
- **Slack**: #monitoring, #alerts, #incidents
- **Email**: alerts@luminalearn.com
- **PagerDuty**: For critical incidents (on-call)

### Alert Severity Levels
- **Critical** (Red): Immediate action required, service down
- **Warning** (Yellow): Degraded service, action recommended
- **Info** (Blue): FYI, no action required

## Dashboard Access & Permissions

| Dashboard | Public | Staging Only | Restricted To |
|-----------|--------|--------------|---------------|
| Operations | Yes | No | - |
| User Experience | Yes | No | - |
| Database Health | No | Yes | Admins |
| Business Metrics | Yes | No | - |
| Security | No | Yes | Security Team |
| Deployment | Yes | No | - |

## Recommended Review Cadence

- **Daily**: Operations, User Experience dashboards
- **Weekly**: Database Health, Business Metrics
- **Post-Deployment**: Deployment Status dashboard
- **On-Demand**: Security dashboard (incident response)

## Dashboard Customization

Teams can create filtered views:
- **Frontend Team**: User Experience + Deployment
- **Backend Team**: Database Health + API Performance
- **Business Team**: Business Metrics only
- **On-Call**: Operations + Security + Alerts
