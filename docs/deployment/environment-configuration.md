# Environment Configuration Guide - LuminaLearn

## Overview
This guide documents all environment variables required for LuminaLearn across development, staging, and production environments.

## Environment Variables by Category

### Supabase Configuration

#### NEXT_PUBLIC_SUPABASE_URL
- **Type**: URL
- **Environment**: All (dev, staging, prod)
- **Purpose**: Supabase project endpoint for client-side API calls
- **Example**: `https://nntrcudssblnpnnmktry.supabase.co`
- **How to find**: 
  1. Go to Supabase dashboard
  2. Project settings → API
  3. Copy "Project URL"

#### NEXT_PUBLIC_SUPABASE_ANON_KEY
- **Type**: API Key (public)
- **Environment**: All (dev, staging, prod)
- **Purpose**: Public anonymous key for browser-based authentication
- **Security**: Safe to expose to clients
- **How to find**:
  1. Supabase dashboard → Settings → API
  2. Copy "anon public" key
- **Rotation**: Monthly

#### SUPABASE_SERVICE_ROLE_KEY
- **Type**: API Key (private)
- **Environment**: Backend only (server-side)
- **Purpose**: Private key for server-side operations with elevated permissions
- **Security**: MUST be secret, never expose to frontend
- **How to find**:
  1. Supabase dashboard → Settings → API
  2. Copy "service_role secret" key
- **Rotation**: Monthly
- **Vercel Setup**: Set as "Protected" environment variable

### Application Configuration

#### NEXT_PUBLIC_SITE_URL
- **Type**: URL
- **Environment**: All
- **Purpose**: Application public URL for OAuth redirects and links
- **Values**:
  - Dev: `http://localhost:3000`
  - Staging: `https://staging.luminalearn.vercel.app`
  - Prod: `https://luminalearn.vercel.app`

#### NODE_ENV
- **Type**: String (development|staging|production)
- **Environment**: All
- **Purpose**: Controls application behavior and feature flags
- **Values**:
  - Dev: `development`
  - Staging: `staging`
  - Prod: `production`

#### NEXT_PUBLIC_APP_VERSION
- **Type**: Version string
- **Environment**: All
- **Purpose**: Track deployed version for monitoring
- **Format**: `1.0.0` (semver)
- **Updated**: On each release

### Error Tracking (Sentry)

#### NEXT_PUBLIC_SENTRY_DSN
- **Type**: URL
- **Environment**: All
- **Purpose**: Sentry Data Source Name for error tracking
- **Format**: `https://<key>@sentry.io/<project-id>`
- **Setup**:
  1. Create Sentry account at sentry.io
  2. Create LuminaLearn project
  3. Copy DSN
- **Console Access**: https://sentry.io

#### SENTRY_AUTH_TOKEN
- **Type**: API Token (private)
- **Environment**: CI/CD only
- **Purpose**: GitHub Actions integration with Sentry
- **Security**: Protected environment variable
- **Setup**:
  1. Sentry dashboard → Settings → Auth Tokens
  2. Create new token with "Release" and "Org: Read" scopes
  3. Add to GitHub secrets

### Performance Monitoring (DataDog)

#### NEXT_PUBLIC_DATADOG_APPLICATION_ID
- **Type**: UUID
- **Environment**: All
- **Purpose**: DataDog RUM application identifier
- **Setup**:
  1. Create DataDog account
  2. Go to UX Monitoring → RUM
  3. Create new application
  4. Copy application ID

#### NEXT_PUBLIC_DATADOG_CLIENT_TOKEN
- **Type**: Token (public)
- **Environment**: All
- **Purpose**: Client token for browser RUM events
- **Security**: Safe to expose (restricted to RUM events)

#### DATADOG_API_KEY
- **Type**: API Key (private)
- **Environment**: Backend only
- **Purpose**: Server-side DataDog API calls
- **Security**: Protected environment variable
- **Setup**:
  1. DataDog → Settings → API Keys
  2. Create new API key
  3. Add to Vercel protected env vars

#### DATADOG_APP_KEY
- **Type**: API Key (private)
- **Environment**: Backend only
- **Purpose**: Application key for DataDog API
- **Security**: Protected environment variable
- **Setup**:
  1. DataDog → Settings → Application Keys
  2. Create new application key
  3. Add to Vercel protected env vars

### Security & Authentication

#### JWT_SECRET
- **Type**: String (min 32 chars)
- **Environment**: Backend only
- **Purpose**: Sign and verify JWT tokens
- **Security**: 
  - Protected environment variable
  - Rotate every 90 days
  - Minimum 32 random characters
- **Generation**:
  ```bash
  openssl rand -base64 32
  ```
- **Vercel Setup**: Protected environment variable

#### RATE_LIMIT_REQUESTS_PER_MINUTE
- **Type**: Number
- **Environment**: All
- **Purpose**: Global API rate limit
- **Values**:
  - Dev: `1000`
  - Staging: `500`
  - Prod: `100`
- **Override per-endpoint**: See performance.ts

#### RATE_LIMIT_WINDOW_MS
- **Type**: Number
- **Environment**: All
- **Purpose**: Rate limit window in milliseconds
- **Value**: `60000` (1 minute)

### Email Service (SendGrid)

#### SENDGRID_API_KEY
- **Type**: API Key (private)
- **Environment**: Backend only
- **Purpose**: Send transactional emails (confirmations, resets)
- **Security**: Protected environment variable
- **Setup**:
  1. Create SendGrid account
  2. Settings → API Keys
  3. Create new API key (Mail Send access)
  4. Add to Vercel protected env vars

#### SENDGRID_FROM_EMAIL
- **Type**: Email address
- **Environment**: All
- **Purpose**: Sender email for all transactional emails
- **Value**: `noreply@luminalearn.com`
- **Setup**: 
  1. Configure sender identity in SendGrid
  2. Verify domain ownership

### Notifications (Slack)

#### SLACK_WEBHOOK_URL
- **Type**: URL
- **Environment**: CI/CD, Backend
- **Purpose**: Send deployment and alert notifications
- **Security**: Protected environment variable
- **Setup**:
  1. Slack workspace settings → Apps & Integrations
  2. Create incoming webhook
  3. Copy webhook URL
  4. Add to GitHub secrets and Vercel

### Deployment (Vercel)

#### VERCEL_PROJECT_ID
- **Type**: UUID
- **Environment**: CI/CD only
- **Purpose**: GitHub Actions integration with Vercel
- **How to find**: 
  1. Vercel dashboard → Project settings
  2. Copy "Project ID"
- **GitHub Setup**: Add to secrets

#### VERCEL_ORG_ID
- **Type**: UUID
- **Environment**: CI/CD only
- **Purpose**: Vercel organization identifier
- **How to find**:
  1. Vercel dashboard → Settings
  2. Copy "Team ID" (or use account ID if personal)
- **GitHub Setup**: Add to secrets

#### VERCEL_TOKEN
- **Type**: API Token (private)
- **Environment**: CI/CD only
- **Purpose**: GitHub Actions authentication with Vercel
- **Security**: GitHub secret only
- **Setup**:
  1. Vercel account settings → Tokens
  2. Create new token
  3. Add to GitHub secrets

### Database Backup

#### BACKUP_STORAGE_BUCKET
- **Type**: String
- **Environment**: Backend only
- **Purpose**: S3 bucket name for backup storage
- **Value**: `luminalearn-backups`

#### AWS_REGION
- **Type**: String
- **Environment**: Backend only
- **Purpose**: AWS region for S3 backup storage
- **Value**: `us-east-1`

#### AWS_ACCESS_KEY_ID
- **Type**: AWS Access Key (private)
- **Environment**: Backend only
- **Purpose**: AWS authentication for S3 backup uploads
- **Security**: Protected environment variable

#### AWS_SECRET_ACCESS_KEY
- **Type**: AWS Secret Key (private)
- **Environment**: Backend only
- **Purpose**: AWS secret for S3 backup uploads
- **Security**: Protected environment variable

### Logging

#### LOG_LEVEL
- **Type**: String (debug|info|warn|error)
- **Environment**: All
- **Purpose**: Minimum log level to output
- **Values**:
  - Dev: `debug`
  - Staging: `info`
  - Prod: `warn`

#### LOG_FORMAT
- **Type**: String (json|text)
- **Environment**: All
- **Purpose**: Log output format for parsing
- **Values**:
  - Dev: `text` (human-readable)
  - Staging: `json`
  - Prod: `json` (for log aggregation)

#### CRON_SECRET
- **Type**: String (secret)
- **Environment**: Backend only
- **Purpose**: Verify cron job requests are legitimate
- **Security**: Protected environment variable
- **Value**: Random 32-character string

## Environment Setup by Deployment

### Local Development
```bash
# .env.local (not committed to git)
NEXT_PUBLIC_SUPABASE_URL=https://nntrcudssblnpnnmktry.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_xxx
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NODE_ENV=development
LOG_LEVEL=debug
LOG_FORMAT=text

# Optional for local testing:
# NEXT_PUBLIC_SENTRY_DSN=
# NEXT_PUBLIC_DATADOG_APPLICATION_ID=
# SENDGRID_API_KEY=
```

### Staging Environment (Vercel)
Environment variables configured in Vercel dashboard:
- Settings → Environment Variables
- Apply to: Preview & Production (staging deployment)

**Public variables**:
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY (staging project)
- NEXT_PUBLIC_SITE_URL=https://staging.luminalearn.vercel.app
- NEXT_PUBLIC_SENTRY_DSN
- NEXT_PUBLIC_DATADOG_APPLICATION_ID
- NEXT_PUBLIC_DATADOG_CLIENT_TOKEN
- NODE_ENV=staging
- LOG_LEVEL=info
- LOG_FORMAT=json

**Protected variables** (server-side only):
- SUPABASE_SERVICE_ROLE_KEY
- SENTRY_AUTH_TOKEN
- DATADOG_API_KEY
- DATADOG_APP_KEY
- JWT_SECRET
- SENDGRID_API_KEY
- SLACK_WEBHOOK_URL
- AWS_ACCESS_KEY_ID
- AWS_SECRET_ACCESS_KEY
- CRON_SECRET

### Production Environment (Vercel)
Environment variables configured in Vercel dashboard:
- Settings → Environment Variables
- Apply to: Production

**Public variables** (same as staging, different values):
- NEXT_PUBLIC_SUPABASE_URL (production project)
- NEXT_PUBLIC_SUPABASE_ANON_KEY (production project)
- NEXT_PUBLIC_SITE_URL=https://luminalearn.vercel.app
- NODE_ENV=production
- LOG_LEVEL=warn
- LOG_FORMAT=json

**Protected variables** (marked as "Protected" in Vercel):
- SUPABASE_SERVICE_ROLE_KEY (production)
- SENTRY_AUTH_TOKEN
- DATADOG_API_KEY
- DATADOG_APP_KEY
- JWT_SECRET (different from staging)
- SENDGRID_API_KEY
- SLACK_WEBHOOK_URL
- AWS_ACCESS_KEY_ID
- AWS_SECRET_ACCESS_KEY
- CRON_SECRET

## Vercel Environment Variables UI

### Setting Protected Variables
1. Go to Vercel dashboard → Project → Settings
2. Environment Variables section
3. Add new variable
4. Check "Encrypt (Recommended)" for sensitive data
5. Apply to: Select Production/Preview/Development as needed

### Preview Deployments
PR deployments use "Preview" environment unless overridden:
- Pull request previews inherit base branch env vars
- Can be overridden in Vercel settings

## Rotation Schedule

| Variable | Frequency | Owner | Approval |
|----------|-----------|-------|----------|
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Monthly | DevOps | Manager |
| SUPABASE_SERVICE_ROLE_KEY | Monthly | DevOps | Manager |
| JWT_SECRET | Quarterly | Security | Manager |
| AWS_SECRET_ACCESS_KEY | Quarterly | DevOps | Manager |
| SENDGRID_API_KEY | As needed | DevOps | Manager |
| SENTRY_AUTH_TOKEN | As needed | DevOps | Manager |

## Verification Checklist

Before deploying, verify:
- [ ] All required variables are set
- [ ] No secrets in .env.example
- [ ] Protected variables marked as protected in Vercel
- [ ] Variables match between dev/staging/prod
- [ ] API keys are correct (not expired)
- [ ] Supabase project URLs are correct
- [ ] Application URLs match (no hardcoded localhost)

## Troubleshooting

### "undefined" Values in Application
```bash
# Check if variable starts with NEXT_PUBLIC_
# Client-side can only access NEXT_PUBLIC_* variables
# Remove NEXT_PUBLIC_ prefix if it's server-side only
```

### Environment Variable Not Loading
```bash
# 1. Verify in Vercel UI
vercel env list

# 2. Redeploy with environment changes
vercel redeploy

# 3. Clear build cache
vercel redeploy --yes
```

### "API Key" or "Invalid Credentials" Errors
```bash
# 1. Verify key format and content
# 2. Check key hasn't expired
# 3. Verify correct environment (staging vs prod)
# 4. Rotate key and update environment variable
```
