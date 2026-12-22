# GitHub Actions Secrets & Vercel Configuration Guide

## GitHub Secrets Setup

Navigate to: Repository Settings → Secrets and variables → Actions

### Required Secrets for CI/CD Pipeline

#### 1. VERCEL_TOKEN
- **Purpose**: Authentication for Vercel CLI
- **Type**: Personal access token
- **Setup**:
  1. Go to Vercel account settings → Tokens
  2. Create new token with "Full Access"
  3. Copy token value
  4. Add to GitHub secrets
- **Rotation**: Every 6 months

#### 2. VERCEL_ORG_ID
- **Purpose**: Vercel organization identifier
- **Type**: UUID
- **Setup**:
  1. Vercel dashboard → Settings → General
  2. Copy "Team ID" (or account ID if personal)
  3. Add to GitHub secrets
- **Never changes**: Unless organization changes

#### 3. VERCEL_PROJECT_ID
- **Purpose**: Specific project identifier on Vercel
- **Type**: UUID
- **Setup**:
  1. Vercel project → Settings → General
  2. Copy "Project ID"
  3. Add to GitHub secrets
- **Never changes**: Unless project changes

#### 4. SNYK_TOKEN
- **Purpose**: Snyk security scanning
- **Type**: API token
- **Setup**:
  1. Create account at snyk.io
  2. Account settings → API Token
  3. Copy token
  4. Add to GitHub secrets
- **Rotation**: Every 3 months

#### 5. SLACK_WEBHOOK_URL
- **Purpose**: Send deployment notifications to Slack
- **Type**: Webhook URL
- **Setup**:
  1. Slack workspace → App Management
  2. Create incoming webhook
  3. Copy webhook URL
  4. Add to GitHub secrets
- **Security**: Keep private, regenerate if exposed

## Vercel Environment Variables

### Setup Process
1. Go to Vercel project dashboard
2. Navigate to: Settings → Environment Variables
3. Add variables for each environment

### Environment Variable Matrix

| Variable | Dev | Staging | Prod | Type |
|----------|-----|---------|------|------|
| NEXT_PUBLIC_SUPABASE_URL | ✓ | ✓ | ✓ | Public |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | ✓ | ✓ | ✓ | Public |
| SUPABASE_SERVICE_ROLE_KEY | ✓ | ✓ | ✓ | Protected |
| NEXT_PUBLIC_SITE_URL | ✓ | ✓ | ✓ | Public |
| NEXT_PUBLIC_SENTRY_DSN | ✓ | ✓ | ✓ | Public |
| SENTRY_AUTH_TOKEN | ✗ | ✓ | ✓ | Protected |
| NODE_ENV | ✓ | ✓ | ✓ | Public |
| LOG_LEVEL | ✓ | ✓ | ✓ | Public |
| LOG_FORMAT | ✓ | ✓ | ✓ | Public |
| JWT_SECRET | ✓ | ✓ | ✓ | Protected |
| RATE_LIMIT_REQUESTS_PER_MINUTE | ✓ | ✓ | ✓ | Public |
| SENDGRID_API_KEY | ✗ | ✓ | ✓ | Protected |
| SLACK_WEBHOOK_URL | ✗ | ✓ | ✓ | Protected |
| AWS_ACCESS_KEY_ID | ✗ | ✓ | ✓ | Protected |
| AWS_SECRET_ACCESS_KEY | ✗ | ✓ | ✓ | Protected |
| CRON_SECRET | ✗ | ✓ | ✓ | Protected |

### Adding Protected Variables in Vercel

1. Click "Add New" → "Secret"
2. Enter variable name
3. Enter value
4. Check "Encrypt (Recommended)" box
5. Apply to: Select Production/Preview/Development
6. Click Save

**Note**: Protected variables only available to:
- Server-side code (API routes, server components)
- Build process
- NOT available to browser/client code

## CI/CD Pipeline Configuration

### Branch Protection Rules

**Main branch (`main`)**:
- Require pull request reviews: 1 approval
- Require status checks:
  - ci / lint
  - ci / typecheck
  - ci / test
  - ci / build
  - ci / security-scan
- Require branches up to date before merge
- Include administrators in restrictions: No
- Allow force pushes: No
- Allow deletions: No

**Develop branch (`develop`)**:
- Require pull request reviews: 1 approval
- Require status checks:
  - ci / lint
  - ci / typecheck
  - ci / test
  - ci / build
- Require branches up to date before merge

### Workflow Permissions

Go to: Settings → Actions → General → Workflow permissions

- Select: "Read and write permissions"
- Allow GitHub Actions to create and approve pull requests: ✓
- Reason: Needed for automated releases and PR comments

## Deployment Environment Configuration

### Staging Environment
```yaml
name: staging
url: https://staging.luminalearn.vercel.app
deployment_branch_policy:
  protected_branches: false
  custom_deployment_rules: false
```

**Setup in GitHub**:
1. Settings → Environments → Create "staging"
2. Environment protection rules: None (auto-deploy on PR)
3. Deployment branches: None

### Production Environment
```yaml
name: production
url: https://luminalearn.vercel.app
deployment_branch_policy:
  protected_branches: true
  custom_deployment_rules: true
```

**Setup in GitHub**:
1. Settings → Environments → Create "production"
2. Environment protection rules:
   - Required reviewers: 1 (team member)
   - Deployment branches: main only
3. Secrets specific to production environment (optional override)

## Secret Rotation Procedures

### Monthly Rotation (Supabase Keys)
```bash
# 1. Generate new keys in Supabase
# 2. Update in GitHub secrets
# 3. Update in Vercel
# 4. Redeploy staging/production
# 5. Monitor for 24 hours
# 6. Remove old keys from Supabase

# Timing: Schedule for off-peak hours
```

### Quarterly Rotation (High Impact)
- JWT_SECRET
- AWS_SECRET_ACCESS_KEY
- All other API keys

**Process**:
1. Create new key/secret
2. Update in GitHub + Vercel (dual write period)
3. Deploy and test with new key
4. Keep old key active for 24 hours (fallback)
5. Remove old key
6. Document in security log

## Monitoring CI/CD Pipeline

### View Workflow Runs
GitHub → Actions → Select workflow

**Columns**:
- Workflow name
- Status (✓ passed, ✗ failed, ⏳ queued)
- Trigger (push, pull_request, manual)
- Duration
- Conclusion

### Common Failures

| Error | Cause | Fix |
|-------|-------|-----|
| Lint failed | Code style issues | Run `npm run lint --fix` |
| Type check failed | TypeScript errors | Run `npm run typecheck` |
| Tests failed | Test assertions failed | Debug and fix tests |
| Build failed | Build error | Check build logs |
| Snyk scan failed | Security vulnerability found | Review Snyk report, fix or suppress |
| Vercel deploy failed | Deployment error | Check Vercel logs |

### Re-running Failed Workflows
1. GitHub → Actions → Select workflow run
2. Click "Re-run failed jobs" or "Re-run all jobs"
3. Monitor execution

## Production Deployment Checklist

Before merging to `main`:

- [ ] All GitHub checks passing (green)
- [ ] Code reviewed and approved
- [ ] No security vulnerabilities (Snyk)
- [ ] Database migrations tested on staging
- [ ] Staging deployment verified (24h)
- [ ] Team notified of deployment plan
- [ ] Backup created
- [ ] Rollback plan documented
- [ ] On-call engineer available
- [ ] No deployment freeze in effect

## Emergency Access & Break Glass

### Break Glass Procedure (If Normal Deploy Fails)

1. **Direct Vercel Deployment**:
```bash
vercel deploy --prod --yes
```

2. **Requirements**:
- Vercel CLI installed
- VERCEL_TOKEN valid
- Local code matches main branch
- Document reason for break glass

3. **Post-Action**:
- Notify team immediately
- Investigate why normal process failed
- Fix process to prevent recurrence

### Incident Communication

If deployment fails or causes incident:

1. Post to #incidents Slack channel
2. Include:
   - Severity level (1-5)
   - Service impact
   - ETA for resolution
3. Update every 15 minutes
4. Post resolution and status

## Troubleshooting

### "Invalid Vercel token"
```bash
# 1. Verify token is valid
# 2. Regenerate token if expired
# 3. Update GitHub secret
# 4. Re-run workflow
```

### "Environment variable not found"
```bash
# 1. Verify variable set in Vercel
vercel env list

# 2. Check it's applied to correct environment
# 3. Redeploy to load variables
vercel redeploy
```

### "Deployment stuck in building"
```bash
# 1. Check Vercel logs for hanging process
vercel logs --prod --follow

# 2. Cancel current build
# 3. Trigger new deployment
vercel deploy --prod --yes
```

## References

- [Vercel Documentation](https://vercel.com/docs)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Snyk Documentation](https://docs.snyk.io)
- [Slack API Documentation](https://api.slack.com)
