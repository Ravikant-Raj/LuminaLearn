# Deployment Guide - LuminaLearn

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Deployment Process](#deployment-process)
4. [Staging Deployment](#staging-deployment)
5. [Production Deployment](#production-deployment)
6. [Rollback Procedures](#rollback-procedures)
7. [Post-Deployment Verification](#post-deployment-verification)
8. [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Tools
- Node.js 20.x
- npm 10.x or higher
- Vercel CLI (`npm install -g vercel`)
- Git with SSH configured
- GitHub CLI (`gh`) for PR operations

### Required Access
- GitHub repository push access
- Vercel project admin permissions
- Supabase project admin access
- AWS S3 bucket access (for backups)
- Slack webhook URL for notifications

### Environment Variables
See `.env.example` for complete list. Required for deployment:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

## Environment Setup

### Local Development Setup
```bash
# Clone repository
git clone https://github.com/YourOrg/luminalearn.git
cd luminalearn

# Install dependencies
npm ci

# Copy environment template
cp .env.example .env.local

# Update .env.local with your values
# Edit NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY

# Verify setup
npm run typecheck
npm run lint
npm test
```

### Vercel Project Setup
```bash
# Login to Vercel
vercel login

# Link project
vercel link

# Configure environment variables in Vercel dashboard
# Settings → Environment Variables
```

### GitHub Secrets Configuration
Required secrets for GitHub Actions:
1. `VERCEL_TOKEN` - Vercel authentication token
2. `VERCEL_ORG_ID` - Vercel organization ID
3. `VERCEL_PROJECT_ID` - Vercel project ID
4. `SNYK_TOKEN` - Snyk security scanning token
5. `SLACK_WEBHOOK_URL` - Slack notifications
6. `SENTRY_AUTH_TOKEN` - Sentry error tracking

Set secrets in GitHub:
```bash
# Settings → Secrets and variables → Actions
```

## Deployment Process

### Standard Deployment Flow
1. Create feature branch from `develop`
2. Make changes and commit to feature branch
3. Push branch and create pull request
4. GitHub Actions runs CI pipeline (lint, type check, test, build)
5. Code review and approval
6. Merge to `develop` → deploys to staging
7. Test on staging environment
8. Create PR from `develop` to `main`
9. Merge to `main` → deploys to production
10. Post-deployment verification

### Branch Protection Rules
- `main` - requires PR approval, all checks passing
- `develop` - requires PR approval, all checks passing
- `staging` - automatic deployment after merge
- Feature branches - no restrictions

## Staging Deployment

### Automatic Staging Deployment
Triggered automatically when PR is created or updated:
```bash
# 1. CI pipeline runs
#    - Linting
#    - Type checking
#    - Unit tests
#    - Build verification
#    - Security scanning

# 2. Build artifacts created
# 3. Deployed to Vercel staging URL
# 4. Health check performed
# 5. Comment added to PR with preview URL
```

### Manual Staging Deployment
```bash
# Deploy to staging manually
vercel deploy --yes --prod

# This creates a preview deployment
# URL format: https://luminalearn-staging-pr-123.vercel.app
```

### Testing on Staging
1. Access staging URL from PR comment
2. Test all critical user flows:
   - User signup/login
   - Course enrollment
   - Lesson progression
   - Progress tracking
   - Admin features
3. Verify database connectivity
4. Check error tracking (Sentry)
5. Monitor performance (DataDog)

```bash
# Monitor staging health
curl https://luminalearn-staging.vercel.app/api/health
```

## Production Deployment

### Pre-Production Checklist
- [ ] All tests passing locally
- [ ] Code reviewed and approved
- [ ] No pending security issues (Snyk)
- [ ] Staging deployment tested
- [ ] Database migrations prepared (if needed)
- [ ] Backup created
- [ ] Team notified of deployment
- [ ] Deployment window scheduled
- [ ] Rollback plan documented

### Production Deployment Steps
```bash
# 1. Create release branch from develop
git checkout develop
git pull origin develop
git checkout -b release/v1.x.x

# 2. Update version in package.json
npm version patch  # or minor/major

# 3. Create pull request to main
git push origin release/v1.x.x
gh pr create --base main --title "Release v1.x.x"

# 4. Wait for GitHub Actions to complete
# 5. Code review and approval
# 6. Merge to main (triggers production deployment)

# GitHub Actions will:
# - Run full CI pipeline
# - Build application
# - Deploy to production Vercel
# - Run health checks
# - Send notifications
```

### Zero-Downtime Deployment
LuminaLearn uses Vercel's built-in blue-green deployment:
1. New version deployed to separate environment
2. Health checks performed
3. Traffic gradually shifted to new version
4. Old version remains running temporarily
5. Rollback available within 24 hours

### Monitoring Production Deployment
```bash
# Check deployment status
vercel deployments --prod

# View real-time logs
vercel logs --prod

# Monitor health
watch -n 5 'curl -s https://luminalearn.vercel.app/api/health | jq'

# Check error tracking
# Visit https://luminalearn.sentry.io/projects/luminalearn/

# Monitor performance
# Visit https://app.datadoghq.com/dashboard/
```

## Rollback Procedures

### Automatic Rollback
Triggered if health check fails after deployment:
```
1. Health check fails (< 5 min timeout)
2. Deployment marked unhealthy
3. Previous production version automatically promoted
4. Team notified via Slack
5. Incident created for investigation
```

### Manual Rollback
```bash
# 1. Identify last stable deployment
vercel deployments --prod | head -5

# 2. Promote previous deployment
vercel promote <DEPLOYMENT_ID>

# 3. Verify rollback successful
curl https://luminalearn.vercel.app/api/health

# 4. Notify team
# Post to #deployments Slack channel
```

### Emergency Rollback
If production is completely unavailable:
```bash
# 1. Take application offline (if possible)
# 2. Perform PITR on database if data corruption
# 3. Restore from backup if needed
# 4. Deploy known stable version
# 5. Monitor closely for 1 hour
# 6. Post-incident review
```

## Post-Deployment Verification

### Health Checks (Automated)
```json
GET /api/health HTTP/1.1
Response: 200 OK
{
  "status": "healthy",
  "checks": {
    "database": { "status": "healthy" },
    "external": { "status": "healthy" },
    "system": { "status": "healthy" }
  }
}
```

### Manual Verification Checklist
- [ ] Website loads without errors
- [ ] User can login/signup
- [ ] Database queries respond < 500ms
- [ ] Images load correctly
- [ ] API responses valid
- [ ] No JavaScript console errors
- [ ] Mobile responsive
- [ ] Admin panel functional
- [ ] Email notifications work
- [ ] Error tracking capturing events

### Performance Verification
```bash
# Lighthouse audit
npm run lighthouse https://luminalearn.vercel.app

# Core Web Vitals
# Check in DataDog dashboard

# Database performance
# Check Supabase dashboard for query times
```

### Monitoring for 24 Hours
```
- Error rate < 0.1%
- API latency p95 < 500ms
- Database latency p95 < 200ms
- CPU utilization < 70%
- Memory utilization < 75%
- No spike in failed logins
```

## Troubleshooting

### Deployment Fails During Build
```bash
# 1. Check build logs
vercel logs --prod

# 2. Common causes:
# - TypeScript errors: npm run typecheck
# - ESLint errors: npm run lint
# - Missing environment variables: check .env

# 3. Fix and redeploy
git commit --amend
git push origin feature-branch -f
```

### Health Check Fails
```bash
# 1. Check database connectivity
curl https://luminalearn.vercel.app/api/health

# 2. Verify environment variables in Vercel
vercel env list

# 3. Check database status
# Visit Supabase dashboard

# 4. If persistent, rollback
vercel promote <PREVIOUS_DEPLOYMENT_ID>
```

### Database Connection Issues
```bash
# 1. Verify credentials
echo $NEXT_PUBLIC_SUPABASE_URL
echo $SUPABASE_SERVICE_ROLE_KEY

# 2. Test connection
curl -X GET "https://${SUPABASE_URL}/rest/v1/" \
  -H "Authorization: Bearer ${SUPABASE_KEY}"

# 3. Check IP whitelist (if applicable)
# Vercel IPs may need whitelisting

# 4. Restart connection pool
# (Automatic, or restart Vercel function)
```

### Performance Degradation
```bash
# 1. Check resource utilization
# DataDog dashboard → Infrastructure

# 2. Review recent deployments
vercel deployments --prod

# 3. Check for database slow queries
# Supabase dashboard → Logs

# 4. Identify traffic spike
# DataDog → Business metrics

# 5. If needed, scale resources
# Vercel dashboard → Settings
```

### Error Tracking Issues
```bash
# 1. Verify Sentry DSN configured
vercel env list | grep SENTRY

# 2. Test error capture
# Navigate to broken page, check Sentry dashboard

# 3. Verify source maps uploaded
# Sentry → Releases → Source Maps
```

## Deployment Commands Reference

```bash
# Preview deployment
vercel deploy --yes

# Production deployment
vercel deploy --prod --yes

# Rollback to previous
vercel promote <deployment_id>

# View all deployments
vercel deployments --prod

# View real-time logs
vercel logs --prod --follow

# View environment variables
vercel env list

# Set environment variable
vercel env add VARIABLE_NAME

# Remove environment variable
vercel env rm VARIABLE_NAME

# Redeploy production
vercel redeploy
```

## Support & Escalation

### Deployment Issues
1. Check deployment logs: `vercel logs --prod`
2. Check GitHub Actions logs
3. Contact Vercel support: https://vercel.com/support
4. Post to #deployments Slack channel

### Emergency Contacts
- DevOps Lead: [contact info]
- On-Call Engineer: Check Slack status
- VP Engineering: [contact info]

### Incident Communication
1. Declare severity level (1-5)
2. Post to #incidents channel
3. Begin incident bridge if needed
4. Document timeline and resolution
5. Post-incident review within 24 hours
