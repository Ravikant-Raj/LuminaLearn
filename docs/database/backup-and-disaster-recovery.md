# Database Backup & Disaster Recovery Strategy

## Overview
This document outlines the backup, recovery, and disaster recovery procedures for LuminaLearn's Supabase PostgreSQL database.

## Backup Strategy

### Automated Daily Backups
- **Frequency**: Daily at 2:00 AM UTC
- **Retention**: 30 days rolling window
- **Target Storage**: AWS S3 (luminalearn-backups bucket)
- **Backup Type**: Full database backup (all tables, indexes, functions)
- **Expected Duration**: 5-15 minutes
- **Backup Size**: ~500MB - 2GB (depending on data growth)

### Backup Triggers
Backups are executed via:
1. Supabase automated backup system (native daily backups)
2. Custom cron job: `/api/cron/backup` runs daily at 02:00 UTC
3. Manual on-demand backups before major deployments
4. Event-triggered backups on schema changes

### Backup Verification
- Automated integrity checks run after each backup
- Backup size logged and monitored
- Recovery test performed weekly from latest backup
- Backup completeness alerts sent to Slack on failure

## Point-in-Time Recovery (PITR)

### PITR Window
- **Active Window**: 7 days (configurable)
- **Granularity**: 1-second precision using WAL (Write-Ahead Logs)
- **Recovery Target**: Any point within the 7-day window

### PITR Process
1. Identify target recovery timestamp
2. Request PITR from Supabase dashboard or API
3. Supabase creates temporary recovery instance
4. Verify recovered data integrity
5. Promote recovery instance if needed
6. Update application connection string

### PITR Limitations
- Cannot recover deleted backups outside retention window
- Requires WAL logs to be available
- Recovery takes 10-30 minutes depending on data size
- Temporary instance created during recovery (additional costs)

## Disaster Recovery Runbook

### Level 1: Data Corruption (Non-Critical)
**Symptoms**: Users report incorrect data, inconsistent database state
**RTO**: 2 hours | **RPO**: 1 hour

**Steps**:
1. Alert team and notify stakeholders
2. Identify last known good timestamp
3. Verify data corruption scope and affected tables
4. Perform PITR to 1 hour before corruption detected
5. Test application against recovered data
6. If acceptable, promote recovery instance to production
7. Document root cause and implement preventive measures

**Preventive Measures**:
- Enable foreign key constraints
- Use database constraints for data validation
- Regular data integrity audits
- Automated schema tests in CI/CD

### Level 2: Accidental Mass Deletion
**Symptoms**: Critical tables show zero records, users cannot access data
**RTO**: 30 minutes | **RPO**: 5 minutes

**Steps**:
1. Immediately alert team
2. Take application offline (set maintenance mode)
3. Identify exact deletion timestamp from audit logs
4. Perform PITR to point just before deletion
5. Verify data integrity in recovered instance
6. Perform limited test on staging environment
7. Promote recovery instance to production
8. Take application back online
9. Post-incident review and automation improvements

**Preventive Measures**:
- Implement soft-delete pattern for critical data
- Require multi-step confirmation for bulk operations
- Implement database audit logging (pg_audit)
- Role-based access control with restrictions on delete

### Level 3: Database Service Failure
**Symptoms**: Connection timeouts, database unreachable, service down
**RTO**: 15 minutes | **RPO**: < 1 minute

**Steps**:
1. Verify database status in Supabase dashboard
2. Check Supabase status page for infrastructure incidents
3. If Supabase issue, await resolution (typically < 5 minutes)
4. If persistent:
   - Spin up read-only replica instance
   - Route read traffic to replica
   - Contact Supabase support
5. If total loss scenario, perform PITR to new instance
6. Update connection strings and DNS records
7. Monitor application stability for 30 minutes
8. Document incident timeline and root cause

**Preventive Measures**:
- Multi-region replication (if available in plan)
- Connection pooling with retry logic
- Automated failover to read replica
- Circuit breaker pattern for database queries

### Level 4: Security Breach / Unauthorized Access
**Symptoms**: Unusual access patterns, compromised credentials, data exfiltration
**RTO**: 1 hour | **RPO**: 30 minutes

**Steps**:
1. Immediately revoke all active database credentials
2. Take application offline
3. Verify extent of breach using audit logs
4. Rotate all API keys and service credentials
5. Perform PITR to point before unauthorized access
6. Scan recovered data for indicators of compromise
7. Redeploy application with new credentials
8. Force re-authentication of all active sessions
9. Monitor access logs for 24 hours
10. Notify users if personal data was affected
11. Perform security audit and implement fixes

**Preventive Measures**:
- Rotate credentials monthly
- Implement least-privilege IAM roles
- Enable database SSL/TLS connections only
- IP whitelisting for production connections
- Enable database audit logging
- Regular security vulnerability scanning

### Level 5: Complete Infrastructure Loss (Region Outage)
**Symptoms**: Entire region unavailable, Supabase infrastructure down
**RTO**: 2 hours | **RPO**: 1 hour

**Steps**:
1. Declare disaster state - activate disaster recovery team
2. Notify all stakeholders and customers
3. Create new database instance in alternative region
4. Export backup to alternative cloud provider if needed
5. Restore latest backup to new instance
6. Update application DNS and connection strings
7. Perform end-to-end functionality testing
8. Switch production traffic to new region
9. Monitor for 1 hour before full recovery declaration
10. Post-incident analysis and updates to DR procedures

**Preventive Measures**:
- Multi-region backup replication
- Cross-region failover automation
- Regular DR drills (quarterly)
- Documented recovery procedures
- Tested runbooks for all scenarios

## Backup Storage & Security

### S3 Bucket Configuration
```
Bucket: luminalearn-backups
Region: us-east-1
Versioning: Enabled
Encryption: AES-256
Access: Private (IAM-only)
Lifecycle: 
  - Archive to Glacier after 30 days
  - Delete after 365 days
```

### Backup Naming Convention
```
luminalearn-backup-YYYY-MM-DD-HH-mm-ss-{type}.sql.gz
Example: luminalearn-backup-2026-12-16-02-00-00-full.sql.gz
```

### Security Controls
- Backups encrypted at rest (AES-256)
- Backups encrypted in transit (TLS)
- S3 bucket policy restricts to production IAM role
- Multi-factor authentication required for backup deletion
- Regular backup deletion audits

## Recovery Time Estimates

| Scenario | RTO | RPO | Complexity |
|----------|-----|-----|-----------|
| Single table corruption | 30m | 15m | Low |
| Data rollback (PITR) | 20m | varies | Medium |
| Scheduled maintenance | 1h | manual | Low |
| Service failure | 15m | 1m | Medium |
| Security breach | 1h | 30m | High |
| Region outage | 2h | 1h | High |

## Testing & Validation

### Weekly Recovery Test
- Restore latest backup to staging environment
- Verify data integrity with checksums
- Run automated test suite
- Document results and anomalies
- Destroy test instance

### Monthly Disaster Recovery Drill
- Simulate Level 2-3 disaster scenarios
- Execute recovery procedures
- Measure actual RTO vs target RTO
- Identify process improvements
- Document findings and updates

### Pre-Deployment Backup
- Create manual backup before major releases
- Label with version and release notes
- Retain for 90 days minimum
- Include rollback procedures

## Monitoring & Alerting

### Backup Monitoring Metrics
- Backup success/failure rate
- Backup duration and size
- S3 storage usage and costs
- Recovery test pass rate
- PITR window availability

### Alerting Rules
- **Critical**: Backup failure (immediate notification)
- **Warning**: Backup duration > 20 minutes
- **Info**: Backup completed successfully
- **Alert**: PITR window < 2 days
- **Alert**: Recovery test failure

### Slack Notifications
Backups send status to `#database-backups` channel:
```
✅ Database backup completed
📊 Size: 1.2 GB
⏱️ Duration: 8 minutes
🔄 Backup ID: backup-2026-12-16-02-00-00
📍 Location: s3://luminalearn-backups/
✔️ Verification: Passed
```

## Documentation & Change Log

### Backup Procedures Document
- Located in: `docs/database/backup-procedures.md`
- Last Updated: 2026-12-16
- Owner: DevOps Team
- Reviewed: Quarterly

### Version History
- v1.0 (2026-12-16): Initial strategy documentation
- Scheduled reviews: Every quarter

## Contacts & Escalation

### Backup Failure
1. Alert DevOps lead
2. Check Supabase status page
3. Contact Supabase support if issue persists
4. Escalate to VP Engineering if service impact

### Recovery Request
1. Contact database administrator
2. Identify recovery point and reason
3. Create recovery in staging first
4. Verify before production promotion
5. Document recovery details

## Compliance & Regulatory

- **GDPR**: Right to deletion complied via transaction logs
- **Data Residency**: Backups stored in US region as per policy
- **Retention**: Backup retention aligned with legal requirements (1 year)
- **Audit Trail**: All backup operations logged and auditable
