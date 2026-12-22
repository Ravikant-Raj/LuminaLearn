# LuminaLearn Collaboration Schema Documentation

## Overview
This document describes the collaboration features schema for LuminaLearn (Migration 002). The schema enables real-time multi-user collaboration, fine-grained access control, activity tracking, and audit logging.

---

## 1. Schema Architecture

### Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        EXISTING TABLES                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  profiles ─────┐                                                │
│                │                                                │
│  subjects      │                                                │
│    ├── topics  │                                                │
│    └── topics  │                                                │
│                │                                                │
│  notes ◄────────┼─── [ENHANCED] +shared_by_user_id             │
│    ├── resources                +is_public                      │
│    └── drawings ◄──┼──── [ENHANCED] +shared_by_user_id         │
│                │                +is_public                      │
│                │                +collaborators_count            │
│                │                +last_accessed_at               │
│                │                                                │
│  resources ◄───┼─── [ENHANCED] +is_public                      │
│                │                                                │
│  learning_progress                                              │
│  favorites                                                       │
│                                                                   │
└────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                      NEW TABLES                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  comments                                                        │
│    ├── id (uuid, PK)                                            │
│    ├── note_id (fk → notes)                                     │
│    ├── user_id (fk → auth.users)                                │
│    ├── parent_comment_id (fk → comments) [threaded]            │
│    ├── content (text, 1-5000 chars)                             │
│    ├── is_resolved (boolean)                                    │
│    ├── resolved_by_user_id (fk → auth.users)                   │
│    ├── resolved_at (timestamptz)                                │
│    └── created_at, updated_at                                   │
│                                                                   │
│  shares                                                          │
│    ├── id (uuid, PK)                                            │
│    ├── note_id | drawing_id | resource_id (one of three)       │
│    ├── shared_by_user_id (fk → auth.users)                     │
│    ├── shared_with_user_id | shared_with_email (one of two)   │
│    ├── permission ('viewer', 'editor', 'owner')                │
│    ├── expires_at (timestamptz, nullable)                      │
│    ├── revoked_at (timestamptz, soft delete)                   │
│    └── created_at, updated_at                                   │
│                                                                   │
│  permissions                                                     │
│    ├── id (uuid, PK)                                            │
│    ├── user_id (fk → auth.users)                                │
│    ├── resource_type ('note', 'drawing', 'resource', etc)      │
│    ├── resource_id (uuid)                                       │
│    ├── role ('viewer', 'editor', 'admin')                      │
│    ├── granted_by_user_id (fk → auth.users)                    │
│    ├── granted_at (timestamptz)                                 │
│    ├── revoked_at (timestamptz, soft delete)                   │
│    └── UNIQUE (user_id, resource_type, resource_id)            │
│                                                                   │
│  activity_logs                                                   │
│    ├── id (uuid, PK)                                            │
│    ├── user_id (fk → auth.users)                                │
│    ├── action (created|edited|deleted|shared|commented|...)    │
│    ├── resource_type (note|drawing|resource|topic|comment)     │
│    ├── resource_id (uuid)                                       │
│    ├── related_user_id (fk → auth.users, for shared actions)   │
│    ├── metadata (jsonb, context-specific)                       │
│    └── timestamp (timestamptz)                                  │
│                                                                   │
│  audit_logs                                                      │
│    ├── id (uuid, PK)                                            │
│    ├── user_id (fk → auth.users)                                │
│    ├── action (string, e.g., "login", "share_revoked")         │
│    ├── resource_type (nullable)                                 │
│    ├── resource_id (nullable)                                   │
│    ├── ip_address (inet)                                        │
│    ├── user_agent (text)                                        │
│    ├── status ('success'|'failure')                             │
│    ├── error_message (nullable)                                 │
│    └── timestamp (timestamptz)                                  │
│                                                                   │
└────────────────────────────────────────────────────────────────┘
```

---

## 2. Table Specifications

### 2.1 Comments Table

**Purpose**: Enable threaded discussions on notes with resolution tracking.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK, DEFAULT gen_random_uuid() | Unique comment identifier |
| note_id | uuid | FK → notes.id, NOT NULL, CASCADE | Comments belong to exactly one note |
| user_id | uuid | FK → auth.users.id, NOT NULL, CASCADE | Comment author |
| parent_comment_id | uuid | FK → comments.id, ON DELETE CASCADE | For reply threading; NULL for top-level |
| content | text | NOT NULL, 1-5000 chars | Comment text; prevents empty strings |
| is_resolved | boolean | NOT NULL, DEFAULT FALSE | Marks resolved discussions |
| resolved_by_user_id | uuid | FK → auth.users.id, ON DELETE SET NULL | Who marked as resolved |
| resolved_at | timestamptz | Nullable | When resolved |
| created_at | timestamptz | NOT NULL, DEFAULT NOW() | Immutable creation timestamp |
| updated_at | timestamptz | NOT NULL, DEFAULT NOW() | Auto-updated via trigger |

**Constraints**:
- `comments_valid_parent`: Prevents self-referencing (parent_comment_id ≠ id)

**Indexes** (see section 3):
- `idx_comments_note_created`: Primary query path (list comments per note)
- `idx_comments_resolved`: Find unresolved comments
- `idx_comments_fts`: Full-text search on comment content

---

### 2.2 Shares Table

**Purpose**: Grant access to resources (notes, drawings, resources) with granular permissions and expiry.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK, DEFAULT gen_random_uuid() | Share identifier |
| note_id | uuid | FK → notes.id, ON DELETE CASCADE | Shared note; mutually exclusive with drawing/resource |
| drawing_id | uuid | FK → drawings.id, ON DELETE CASCADE | Shared drawing; mutually exclusive |
| resource_id | uuid | FK → resources.id, ON DELETE CASCADE | Shared resource; mutually exclusive |
| shared_by_user_id | uuid | FK → auth.users.id, NOT NULL, CASCADE | Share creator (resource owner) |
| shared_with_user_id | uuid | FK → auth.users.id, ON DELETE CASCADE | Recipient user (if registered) |
| shared_with_email | text | Nullable | Recipient email (for pending invites) |
| permission | text | NOT NULL, DEFAULT 'viewer' | 'viewer', 'editor', or 'owner' |
| expires_at | timestamptz | Nullable | Auto-revoke timestamp (NULL = never) |
| revoked_at | timestamptz | Nullable | Soft delete marker |
| created_at | timestamptz | NOT NULL, DEFAULT NOW() | Share creation time |
| updated_at | timestamptz | NOT NULL, DEFAULT NOW() | Last modified |

**Constraints**:
- `shares_single_resource`: Exactly one of note_id, drawing_id, or resource_id is set
- `shares_recipient`: Either shared_with_user_id or shared_with_email is set
- `shares_not_self`: Cannot share with yourself

**Indexes** (see section 3):
- Partial indexes on active shares (revoked_at IS NULL, expires_at > NOW())
- Separate indexes for note, drawing, resource lookups
- Recipient user and email lookups for fast permission checks

---

### 2.3 Permissions Table

**Purpose**: Fine-grained role-based access control independent of shares.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK, DEFAULT gen_random_uuid() | Permission identifier |
| user_id | uuid | FK → auth.users.id, NOT NULL, CASCADE | Grantee |
| resource_type | text | NOT NULL | 'note', 'drawing', 'resource', 'subject', 'topic' |
| resource_id | uuid | NOT NULL | The specific resource |
| role | text | NOT NULL, DEFAULT 'viewer' | 'viewer', 'editor', 'admin' |
| granted_by_user_id | uuid | FK → auth.users.id, ON DELETE SET NULL | Who granted this permission |
| granted_at | timestamptz | NOT NULL, DEFAULT NOW() | Auto-set on insert |
| revoked_at | timestamptz | Nullable | Soft delete marker |
| UNIQUE (user_id, resource_type, resource_id) | | | Only one role per user per resource |

**Use Cases**:
- Bulk permission grants to teams
- Admin-level resource access
- Organizational hierarchies

**Indexes** (see section 3):
- Composite (user_id, resource_type, resource_id) filtered by revoked_at IS NULL

---

### 2.4 Activity Logs Table

**Purpose**: Real-time activity stream for collaboration features and notifications.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK, DEFAULT gen_random_uuid() | Log entry identifier |
| user_id | uuid | FK → auth.users.id, NOT NULL, CASCADE | Actor |
| action | text | NOT NULL | 'created', 'edited', 'deleted', 'shared', 'commented', 'resolved', 'accessed', 'revoked' |
| resource_type | text | NOT NULL | 'note', 'drawing', 'resource', 'subject', 'topic', 'comment', 'share' |
| resource_id | uuid | NOT NULL | The affected resource |
| related_user_id | uuid | FK → auth.users.id, ON DELETE SET NULL | Secondary actor (e.g., recipient of share) |
| metadata | jsonb | NOT NULL, DEFAULT '{}' | Context-specific data (see below) |
| timestamp | timestamptz | NOT NULL, DEFAULT NOW() | When action occurred |

**Metadata Examples**:
```json
// Comment creation
{"note_id": "...", "content_preview": "..."}

// Share creation
{"permission": "editor", "email": "user@example.com"}

// Edit action
{"fields_changed": ["content_text", "title"], "word_count_delta": 50}

// Deletion
{"entity_type": "note", "recovery_possible": true}
```

**Indexes** (see section 3):
- (user_id, timestamp DESC): Activity per user
- (resource_type, resource_id, timestamp DESC): Activity per resource
- (action, timestamp DESC): Activity by action type

---

### 2.5 Audit Logs Table

**Purpose**: Security-focused logging for compliance, debugging, and incident response.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK, DEFAULT gen_random_uuid() | Audit entry identifier |
| user_id | uuid | FK → auth.users.id, NOT NULL, CASCADE | Account that performed the action |
| action | text | NOT NULL | 'login', 'logout', 'share_revoked', 'permission_granted', 'delete_attempted', etc. |
| resource_type | text | Nullable | 'note', 'drawing', etc.; NULL for auth actions |
| resource_id | uuid | Nullable | The affected resource; NULL for auth actions |
| ip_address | inet | Nullable | Client IP (may be masked for privacy) |
| user_agent | text | Nullable | Browser/client identifier |
| status | text | NOT NULL | 'success' or 'failure' |
| error_message | text | Nullable | Reason for failure (e.g., "RLS violation") |
| timestamp | timestamptz | NOT NULL, DEFAULT NOW() | Immutable log time |

**Indexes** (see section 3):
- (user_id, timestamp DESC): Audit trail per user
- (resource_type, resource_id, timestamp DESC): Audit per resource
- Partial index on failed actions for incident investigation

---

### 2.6 Enhanced Existing Tables

#### Notes Table Additions:
```sql
shared_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL
  -- Tracks who originally shared this note (denormalization for activity feeds)

is_public BOOLEAN NOT NULL DEFAULT FALSE
  -- Makes note discoverable/shareable without explicit invites

collaborators_count INTEGER NOT NULL DEFAULT 0 CHECK (collaborators_count >= 0)
  -- Denormalized count for performance (updated via trigger)

last_accessed_at TIMESTAMPTZ DEFAULT NOW()
  -- Track engagement for recommendations and "continue learning"
```

#### Drawings Table Additions:
Same as notes (see above)

#### Resources Table Additions:
```sql
is_public BOOLEAN NOT NULL DEFAULT FALSE
  -- Makes resource shareable; enables resource discovery
```

---

## 3. Index Strategy

### Comments Indexes
```sql
idx_comments_note_created (note_id, created_at DESC)
  -- Primary query: list comments on a note, newest first
  -- Selectivity: Medium (many comments per note possible)

idx_comments_user_created (user_id, created_at DESC)
  -- Use case: activity stream, comments by user
  -- Selectivity: High (many comments per user)

idx_comments_parent (parent_comment_id) WHERE parent_comment_id IS NOT NULL
  -- Use case: load reply threads
  -- Selectivity: Low (few replies per comment)

idx_comments_resolved (note_id, is_resolved) WHERE is_resolved = FALSE
  -- Use case: find unresolved discussion threads
  -- Selectivity: Very high (most comments unresolved)

idx_comments_fts ON to_tsvector('english', content)
  -- Use case: search comments by content
  -- Type: GIN (inverted index)
```

### Shares Indexes
```sql
idx_shares_note_active (note_id)
  WHERE revoked_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())
  -- Most-common query: list active shares for a note
  -- Selectivity: Very high (most shares active, few expired)

idx_shares_recipient_user (shared_with_user_id, created_at DESC)
  WHERE revoked_at IS NULL
  -- Use case: "shares with me" page
  -- Selectivity: Medium

idx_shares_creator (shared_by_user_id, created_at DESC)
  -- Use case: "shares I created" / management
  -- Selectivity: Medium
```

### Permissions Indexes
```sql
idx_permissions_user_resource
  (user_id, resource_type, resource_id) WHERE revoked_at IS NULL
  -- Primary: check if user has permission
  -- Selectivity: Very high (most not revoked)

idx_permissions_resource
  (resource_type, resource_id) WHERE revoked_at IS NULL
  -- Use case: list all permissions for a resource
  -- Selectivity: High
```

### Activity Logs Indexes
```sql
idx_activity_user_timestamp (user_id, timestamp DESC)
  -- Use case: activity feed per user
  -- Selectivity: Medium

idx_activity_resource (resource_type, resource_id, timestamp DESC)
  -- Use case: activity timeline for a resource
  -- Selectivity: Medium

idx_activity_action (action, timestamp DESC)
  -- Use case: system-wide stats ("how many edits today?")
  -- Selectivity: Low
```

### Audit Logs Indexes
```sql
idx_audit_user_timestamp (user_id, timestamp DESC)
  -- Primary: audit trail per user
  -- Selectivity: Medium

idx_audit_failed (user_id, status, timestamp DESC) WHERE status = 'failure'
  -- Use case: security investigation
  -- Selectivity: Very high (mostly failures tracked)
```

---

## 4. Row Level Security (RLS) Policies

### Philosophy
- **Owner**: Full control (all CRUD operations)
- **Editor**: Read + Write access (via shares)
- **Viewer**: Read-only access (via shares)
- **Public**: Anyone can read (if is_public=TRUE)

### 4.1 Comments Policies

#### SELECT (Read)
```sql
-- Policy 1: Read own note's comments
SELECT allowed IF:
  - User owns the note (notes.user_id = auth.uid())

-- Policy 2: Read comments on shared notes
SELECT allowed IF:
  - Note is shared with user (share.shared_with_user_id = auth.uid())
  - Share is not revoked (revoked_at IS NULL)
  - Share has not expired (expires_at IS NULL OR expires_at > NOW())
```

**Use Case**: Alice owns a note; she can read all comments. Bob has edit access to that note; he can read all comments too.

#### INSERT (Create)
```sql
-- Policy 1: Comment on own note
INSERT allowed IF:
  - Commenter is authenticated (auth.uid() = user_id)
  - Note is owned by commenter

-- Policy 2: Comment on shared note (editor only)
INSERT allowed IF:
  - Commenter is authenticated
  - Note is shared with user as 'editor'
  - Share is active
```

**Use Case**: Alice and Bob can comment on a note Alice owns (Bob has edit share). Carol cannot comment on a note shared with her as 'viewer'.

#### UPDATE / DELETE (Modify)
```sql
UPDATE/DELETE allowed IF:
  - User is the comment author (user_id = auth.uid())
```

**Use Case**: Only the person who wrote a comment can modify or delete it. Even the note owner cannot delete others' comments.

---

### 4.2 Shares Policies

#### SELECT (Read)
```sql
-- Policy 1: Read shares I created
SELECT allowed IF:
  - shared_by_user_id = auth.uid()

-- Policy 2: Read shares granted to me
SELECT allowed IF:
  - shared_with_user_id = auth.uid()
  - revoked_at IS NULL
  - (expires_at IS NULL OR expires_at > NOW())
```

**Use Case**: Alice can see shares she created. Bob can see shares granted to him (unless revoked/expired).

#### INSERT (Create)
```sql
INSERT allowed IF:
  - shared_by_user_id = auth.uid() (share creator is authenticated user)
  - AND user owns the resource being shared:
    * (note_id IS NOT NULL AND note.user_id = auth.uid()) OR
    * (drawing_id IS NOT NULL AND drawing.user_id = auth.uid()) OR
    * (resource_id IS NOT NULL AND resource.user_id = auth.uid())
```

**Use Case**: Only a resource owner can create shares for it.

#### UPDATE / DELETE (Modify)
```sql
UPDATE/DELETE allowed IF:
  - shared_by_user_id = auth.uid() (share creator can revoke)
```

**Use Case**: Alice can revoke a share she created. Bob cannot revoke a share granted to him.

---

### 4.3 Permissions Policies

#### SELECT (Read)
```sql
SELECT allowed IF:
  - user_id = auth.uid() (read own permissions)
```

#### INSERT (Grant)
```sql
INSERT allowed IF:
  - granted_by_user_id = auth.uid() OR
  - Authenticated user is an admin for that resource
```

#### UPDATE (Modify)
```sql
UPDATE allowed IF:
  - granted_by_user_id = auth.uid() OR
  - user_id = auth.uid() (grantee can decline/revoke)
```

---

### 4.4 Activity Logs Policies

#### SELECT (Read)
```sql
-- Policy 1: Read own activity
SELECT allowed IF:
  - user_id = auth.uid()

-- Policy 2: Read activity on owned resources
SELECT allowed IF:
  - Resource is owned by auth.uid():
    * (resource_type = 'note' AND note.user_id = auth.uid()) OR
    * (resource_type = 'drawing' AND drawing.user_id = auth.uid()) OR
    * (resource_type = 'resource' AND resource.user_id = auth.uid())

-- Policy 3: Read activity on shared resources
SELECT allowed IF:
  - Resource is shared with auth.uid():
    * (resource_type = 'note' AND EXISTS (active share with shared_with_user_id)) OR
    * (resource_type = 'drawing' AND EXISTS (active share))
```

**Use Case**: Alice sees all activity on her notes. Bob, who has access to Alice's shared note, sees who made changes.

---

### 4.5 Audit Logs Policies

#### SELECT (Read)
```sql
SELECT allowed IF:
  - user_id = auth.uid() (users can read their own audit trail)
```

**Note**: Admins would typically have a separate unrestricted view via a privileged service role.

#### INSERT (Audit)
```sql
INSERT allowed IF:
  - user_id = auth.uid() (each user logs their own actions)
```

---

### 4.6 Enhanced Notes & Drawings Policies

#### SELECT (Read)
```sql
SELECT allowed IF:
  - User owns note (user_id = auth.uid()) OR
  - Note is public (is_public = TRUE) OR
  - Note is shared with user (active share exists)
```

#### UPDATE (Edit)
```sql
UPDATE allowed IF:
  - User owns note (user_id = auth.uid()) OR
  - User has 'editor' permission via active share
```

**Use Case**: Alice can edit her note. Bob, shared with 'editor' permission, can edit it too. Carol, shared with 'viewer' permission, cannot edit.

---

## 5. Performance Considerations

### Query Patterns & Optimization

#### 1. "What can user X access?"
```sql
-- Without RLS (application-level check)
SELECT notes.* FROM notes
LEFT JOIN shares ON shares.note_id = notes.id
  AND shares.shared_with_user_id = $1
  AND shares.revoked_at IS NULL
WHERE notes.user_id = $1
  OR notes.is_public = TRUE
  OR (shares.id IS NOT NULL AND shares.expires_at > NOW());
```

**Optimization**:
- Partial indexes on `shares` for active/non-expired records
- Denormalized `is_public` flag avoids JOIN
- RLS handles this transparently in Postgres

**Expected Cost**: ~5-10ms for a user with 50+ collaborators

#### 2. "Get all comments on note X with metadata"
```sql
SELECT c.id, c.content, c.user_id, p.full_name, p.avatar_url,
       c.is_resolved, c.resolved_at, c.parent_comment_id
FROM comments c
LEFT JOIN profiles p ON p.id = c.user_id
WHERE c.note_id = $1
ORDER BY c.created_at DESC;
```

**Optimization**:
- Index `idx_comments_note_created` enables efficient DESC scan
- Joining with profiles is fast (profile PK lookup)

**Expected Cost**: ~2-5ms for 100 comments

#### 3. "Find unresolved comments across all my notes"
```sql
SELECT c.id, c.note_id, c.content, notes.title
FROM comments c
JOIN notes ON c.note_id = notes.id
WHERE notes.user_id = $1
  AND c.is_resolved = FALSE
ORDER BY c.created_at DESC;
```

**Optimization**:
- Partial index `idx_comments_resolved` filters unresolved
- Notes index `idx_notes_user_topic` enables owner lookup

**Expected Cost**: ~10-15ms for user with 20 notes, 500 unresolved comments

#### 4. "List active shares for resource X"
```sql
SELECT shares.* FROM shares
WHERE note_id = $1
  AND revoked_at IS NULL
  AND (expires_at IS NULL OR expires_at > NOW())
ORDER BY created_at DESC;
```

**Optimization**:
- Partial index `idx_shares_note_active` covers entire query
- Result is filtered and sorted efficiently

**Expected Cost**: ~1-2ms (covered by index)

### Denormalization Trade-offs

| Field | Benefit | Update Cost | Storage |
|-------|---------|------------|---------|
| `notes.collaborators_count` | Fast UI display of "X collaborators" | +1 trigger per share insert/update | +8 bytes/note |
| `notes.shared_by_user_id` | Activity feed can join without subquery | Manual on share create | +16 bytes/note |
| `notes.is_public` | Reduces JOINs for public access check | Manual on share update | +1 byte/note |
| `shares` permissions text | No enum table lookup | Minimal | +10-20 bytes/row |

**Recommendation**: Accept these denormalizations for query simplicity and speed. Update cost is negligible (~1μs per operation).

### Full-Text Search

```sql
-- Search comments by content
SELECT * FROM comments
WHERE to_tsvector('english', content) @@ plainto_tsquery('english', $1)
ORDER BY ts_rank(to_tsvector('english', content), plainto_tsquery('english', $1)) DESC;
```

**Index**: `idx_comments_fts` (GIN on tsvector)

**Performance**:
- Cold start: ~50-100ms (builds tsvector)
- Warm cache: ~5-20ms for typical query

---

## 6. Triggers & Automation

### 6.1 Collaborators Count Update

**Purpose**: Maintain denormalized count without application logic

```sql
-- ON INSERT/UPDATE shares:
IF NEW.revoked_at IS NULL AND NEW.permission IN ('editor', 'owner'):
  UPDATE notes SET collaborators_count = collaborators_count + 1 WHERE id = NEW.note_id
ELSIF TG_OP = 'UPDATE' AND OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL:
  UPDATE notes SET collaborators_count = MAX(0, collaborators_count - 1)
```

**Cost**: ~1-2ms per share operation

---

### 6.2 Activity Log Auto-creation

**Purpose**: Automatically log all collaboration actions

```sql
-- ON INSERT comments:
INSERT activity_logs (user_id, action, resource_type, resource_id, metadata)
VALUES (NEW.user_id, 'commented', 'comment', NEW.id, {note_id: ...})

-- ON INSERT shares (if not revoked):
INSERT activity_logs (user_id, action, resource_id, related_user_id, metadata)
VALUES (NEW.shared_by_user_id, 'shared', 'note', NEW.note_id, {permission, email})
```

**Cost**: ~2-3ms per action (additional INSERT)

---

## 7. Data Consistency & Constraints

### Referential Integrity
- All FKs use ON DELETE CASCADE or SET NULL
- Orphaned records auto-cleanup
- Share deletion cascades to activity logs

### Business Logic Constraints
- Cannot share with yourself (`shares_not_self`)
- Cannot create self-referencing comment threads (`comments_valid_parent`)
- Exactly one resource per share (`shares_single_resource`)
- One permission per user/resource combo (UNIQUE constraint)

### Soft Delete Pattern
- `shares.revoked_at` and `permissions.revoked_at` track historical state
- RLS filters out revoked records (WHERE revoked_at IS NULL)
- Preserves audit trail; no data loss

---

## 8. Migration & Deployment

### Pre-deployment Checklist
- [ ] Backup Supabase database
- [ ] Test migration on staging environment
- [ ] Verify RLS policies with test user accounts
- [ ] Load-test activity log writes (high concurrency)
- [ ] Confirm index creation time (<5min for typical DB size)

### Deployment Steps
1. Apply migration `002_collaboration_schema.sql`
2. Verify tables and indexes created
3. Run sample RLS policy tests
4. Enable RLS policies on new tables
5. Update application code to use new tables
6. Monitor query performance for 24 hours

### Rollback Procedure
See end of migration file (commented rollback script)

---

## 9. Utility Functions

### 9.1 `user_has_access(user_id, resource_type, resource_id, min_permission)`

**Purpose**: Check if user can access a resource at a given permission level

```sql
SELECT public.user_has_access(
  'user-uuid'::uuid,
  'note',
  'resource-uuid'::uuid,
  'editor'  -- minimum permission required
) AS has_access;
```

**Returns**: BOOLEAN (TRUE if user is owner, has explicit permission, or share grant)

**Performance**: ~1-2ms (uses indexes)

---

### 9.2 `get_active_shares(resource_type, resource_id)`

**Purpose**: List all active shares for a resource

```sql
SELECT * FROM public.get_active_shares('note', 'resource-uuid'::uuid);
```

**Returns**: Table with share details (id, shared_with_user_id, permission, created_at)

**Performance**: ~2-5ms (covered by index)

---

### 9.3 `get_recent_activity(resource_id, limit)`

**Purpose**: Get activity timeline for a resource

```sql
SELECT * FROM public.get_recent_activity('resource-uuid'::uuid, 20);
```

**Returns**: Table with recent actions (id, user_id, action, timestamp)

**Performance**: ~5-10ms (index scan + profile JOIN)

---

## 10. Future Enhancements

- **Webhooks**: Trigger external systems on activity (e.g., Slack notifications)
- **Real-time Collaboration**: Operational Transform or CRDTs for simultaneous editing
- **Advanced Permissions**: Role-based access control (RBAC) with custom roles
- **Share Analytics**: Track engagement metrics (who views, edits, comments most)
- **Expiry Automation**: Scheduled job to revoke expired shares
- **Activity Digest**: Daily email summaries of team activity
- **Change Tracking**: Store diffs (before/after) for significant edits

---

## 11. References

- **Supabase RLS Docs**: https://supabase.com/docs/guides/auth/row-level-security
- **PostgreSQL Indexes**: https://www.postgresql.org/docs/current/indexes.html
- **Full-Text Search**: https://www.postgresql.org/docs/current/textsearch.html
