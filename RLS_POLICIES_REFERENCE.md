# LuminaLearn RLS Policies Reference Guide

## Quick Reference Matrix

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| **comments** | Own note \| Shared note | Own note (any) \| Shared note (editor) | Own comment | Own comment |
| **shares** | Created by user \| Shared with user | Resource owner only | Share creator | Share creator |
| **permissions** | Own permissions | Admin/grantor | Owner/grantor | Owner/grantor |
| **activity_logs** | Own activity \| Own resource \| Shared resource | Via triggers only | ❌ | ❌ |
| **audit_logs** | Own audit trail | Own actions | ❌ | ❌ |
| **notes** | Owner \| Public \| Shared (viewer+) | Owner | Owner \| Shared (editor) | Owner |
| **drawings** | Owner \| Public \| Shared (viewer+) | Owner | Owner \| Shared (editor) | Owner |

---

## Detailed Policy Specifications

### Comments Policies (5 policies)

#### Policy 1: `comments_select_own_note`
**Type**: SELECT  
**Condition**: User owns the note

```sql
CREATE POLICY "comments_select_own_note" ON public.comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.notes
      WHERE notes.id = comments.note_id 
        AND notes.user_id = auth.uid()
    )
  );
```

**Scenario**:
- Alice owns a note; she can read all comments on it
- Performance: Subquery uses index `idx_notes_user_topic` (fast)

---

#### Policy 2: `comments_select_shared_note`
**Type**: SELECT  
**Condition**: Note is shared with user (viewer or editor)

```sql
CREATE POLICY "comments_select_shared_note" ON public.comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.shares
      WHERE shares.note_id = comments.note_id
        AND shares.shared_with_user_id = auth.uid()
        AND shares.revoked_at IS NULL
        AND (shares.expires_at IS NULL OR shares.expires_at > NOW())
    )
  );
```

**Scenario**:
- Bob is shared on Alice's note; he can read all comments
- Carol's share expired; she cannot read comments
- Dave's share was revoked; he cannot read comments
- Performance: Subquery uses index `idx_shares_note_active` (covered query)

**Combined Effect**: User can read comments if they own the note OR have an active share

---

#### Policy 3: `comments_insert_own_note`
**Type**: INSERT  
**Condition**: User owns the note AND is the comment author

```sql
CREATE POLICY "comments_insert_own_note" ON public.comments FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.notes
      WHERE notes.id = comments.note_id 
        AND notes.user_id = auth.uid()
    )
  );
```

**Scenario**:
- Alice can comment on her own note
- Performance: Same as Policy 1

---

#### Policy 4: `comments_insert_shared_note`
**Type**: INSERT  
**Condition**: User has 'editor' permission on shared note AND is comment author

```sql
CREATE POLICY "comments_insert_shared_note" ON public.comments FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.shares
      WHERE shares.note_id = comments.note_id
        AND shares.shared_with_user_id = auth.uid()
        AND shares.permission = 'editor'  -- Viewers CANNOT comment
        AND shares.revoked_at IS NULL
        AND (shares.expires_at IS NULL OR shares.expires_at > NOW())
    )
  );
```

**Scenario**:
- Bob (editor) can comment on shared note
- Carol (viewer) cannot comment, only read
- Dave (revoked/expired) cannot comment

**Permission Levels**:
- 'viewer': Read comments only
- 'editor': Read + create comments
- 'owner': Owner has full control (not used in shares typically)

---

#### Policy 5: `comments_update_own` / `comments_delete_own`
**Type**: UPDATE / DELETE  
**Condition**: User is the comment author

```sql
CREATE POLICY "comments_update_own" ON public.comments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "comments_delete_own" ON public.comments FOR DELETE
  USING (auth.uid() = user_id);
```

**Scenario**:
- Alice can edit/delete her comment
- Bob cannot delete Alice's comment (even if he owns the note)
- Comment resolution (`is_resolved`, `resolved_at`) can be updated by any user (note: adjust if only owner should resolve)

**Implication**: Only comment authors control their comments; promotes accountability and prevents censorship

---

### Shares Policies (3 policies)

#### Policy 1: `shares_select_created`
**Type**: SELECT  
**Condition**: User created the share

```sql
CREATE POLICY "shares_select_created" ON public.shares FOR SELECT
  USING (auth.uid() = shared_by_user_id);
```

**Scenario**:
- Alice can see all shares she created (including revoked ones)
- Use case: Share management dashboard

---

#### Policy 2: `shares_select_recipient`
**Type**: SELECT  
**Condition**: User is the share recipient AND share is active

```sql
CREATE POLICY "shares_select_recipient" ON public.shares FOR SELECT
  USING (
    auth.uid() = shared_with_user_id 
    AND revoked_at IS NULL
    AND (expires_at IS NULL OR expires_at > NOW())
  );
```

**Scenario**:
- Bob can see shares granted to him (unless revoked/expired)
- Use case: "Files shared with me" page

**Note**: Revoked/expired shares are hidden from recipients. Alice (grantor) can still see them.

---

#### Policy 3: `shares_insert_own_resource`
**Type**: INSERT  
**Condition**: User owns resource being shared

```sql
CREATE POLICY "shares_insert_own_resource" ON public.shares FOR INSERT
  WITH CHECK (
    auth.uid() = shared_by_user_id AND (
      (note_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.notes
        WHERE notes.id = shares.note_id AND notes.user_id = auth.uid()
      )) OR
      (drawing_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.drawings
        WHERE drawings.id = shares.drawing_id AND drawings.user_id = auth.uid()
      )) OR
      (resource_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.resources
        WHERE resources.id = shares.resource_id AND resources.user_id = auth.uid()
      ))
    )
  );
```

**Scenario**:
- Alice can share her note with Bob
- Bob cannot create a share for Alice's note
- Performance: Three separate subqueries (users typically share one type)

**Optimization**: Application could pre-check resource ownership before INSERT attempt

---

#### Policy 4: `shares_update_own` / `shares_delete_own`
**Type**: UPDATE / DELETE  
**Condition**: User created the share

```sql
CREATE POLICY "shares_update_own" ON public.shares FOR UPDATE
  USING (auth.uid() = shared_by_user_id)
  WITH CHECK (auth.uid() = shared_by_user_id);

CREATE POLICY "shares_delete_own" ON public.shares FOR DELETE
  USING (auth.uid() = shared_by_user_id);
```

**Scenario**:
- Alice can revoke a share (via soft delete: UPDATE shares SET revoked_at = NOW())
- Alice can update permission level ('viewer' → 'editor')
- Bob cannot revoke a share granted to him

**Implication**: Resource owners have unilateral revocation rights; recipients cannot revoke

---

### Permissions Policies (3 policies)

#### Policy 1: `permissions_select_own`
**Type**: SELECT  
**Condition**: User is the permission grantee

```sql
CREATE POLICY "permissions_select_own" ON public.permissions FOR SELECT
  USING (auth.uid() = user_id);
```

**Scenario**:
- Bob can see permissions granted to him
- Granters can see only via activity logs

---

#### Policy 2: `permissions_insert_admin`
**Type**: INSERT  
**Condition**: Grantor is authenticated OR user is admin

```sql
CREATE POLICY "permissions_insert_admin" ON public.permissions FOR INSERT
  WITH CHECK (
    auth.uid() = granted_by_user_id OR
    EXISTS (
      SELECT 1 FROM public.permissions
      WHERE user_id = auth.uid() 
        AND role = 'admin' 
        AND revoked_at IS NULL
    )
  );
```

**Scenario**:
- Alice can grant permissions (grant_by_user_id = auth.uid())
- System admin can grant any permission
- Use case: Team leads in organizational accounts

---

#### Policy 3: `permissions_update_own`
**Type**: UPDATE  
**Condition**: User is grantor OR grantee

```sql
CREATE POLICY "permissions_update_own" ON public.permissions FOR UPDATE
  USING (auth.uid() = granted_by_user_id OR auth.uid() = user_id)
  WITH CHECK (auth.uid() = granted_by_user_id OR auth.uid() = user_id);
```

**Scenario**:
- Alice (grantor) can revoke permission (UPDATE revoked_at = NOW())
- Bob (grantee) can decline permission (UPDATE revoked_at = NOW())

---

### Activity Logs Policies (3 policies)

#### Policy 1: `activity_select_own`
**Type**: SELECT  
**Condition**: User is the actor

```sql
CREATE POLICY "activity_select_own" ON public.activity_logs FOR SELECT
  USING (auth.uid() = user_id);
```

**Scenario**:
- Alice can see all actions she took
- Use case: Personal activity history

---

#### Policy 2: `activity_select_own_resource`
**Type**: SELECT  
**Condition**: User owns the resource referenced in activity

```sql
CREATE POLICY "activity_select_own_resource" ON public.activity_logs FOR SELECT
  USING (
    (resource_type = 'note' AND EXISTS (
      SELECT 1 FROM public.notes WHERE id = activity_logs.resource_id AND user_id = auth.uid()
    )) OR
    (resource_type = 'drawing' AND EXISTS (
      SELECT 1 FROM public.drawings WHERE id = activity_logs.resource_id AND user_id = auth.uid()
    )) OR
    (resource_type = 'resource' AND EXISTS (
      SELECT 1 FROM public.resources WHERE id = activity_logs.resource_id AND user_id = auth.uid()
    ))
  );
```

**Scenario**:
- Alice can see all activity on her notes (who edited, commented, etc.)
- Use case: "Recent activity" on note details page

---

#### Policy 3: `activity_select_shared_resource`
**Type**: SELECT  
**Condition**: User has access to shared resource with activity

```sql
CREATE POLICY "activity_select_shared_resource" ON public.activity_logs FOR SELECT
  USING (
    (resource_type = 'note' AND EXISTS (
      SELECT 1 FROM public.shares
      WHERE shares.note_id = activity_logs.resource_id
        AND shares.shared_with_user_id = auth.uid()
        AND shares.revoked_at IS NULL
    )) OR
    (resource_type = 'drawing' AND EXISTS (
      SELECT 1 FROM public.shares
      WHERE shares.drawing_id = activity_logs.resource_id
        AND shares.shared_with_user_id = auth.uid()
        AND shares.revoked_at IS NULL
    ))
  );
```

**Scenario**:
- Bob (shared on Alice's note) can see activity on that note
- Use case: Real-time collaboration awareness

**Combined Effect**: Users see activity they performed + activity on resources they own/share

---

### Audit Logs Policies (2 policies)

#### Policy 1: `audit_select_own`
**Type**: SELECT  
**Condition**: User is the subject

```sql
CREATE POLICY "audit_select_own" ON public.audit_logs FOR SELECT
  USING (auth.uid() = user_id);
```

**Scenario**:
- Alice can download her audit trail (logins, permission changes, etc.)
- Use case: Privacy & compliance

---

#### Policy 2: `audit_insert_own`
**Type**: INSERT  
**Condition**: User logs their own actions

```sql
CREATE POLICY "audit_insert_own" ON public.audit_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

**Scenario**:
- Application inserts audit entry when user logs in
- Prevents spoofing (can't log actions for another user)

---

### Enhanced Notes/Drawings Policies (4 policies)

#### Policy 1: `notes_select_own` (from original schema)
**Type**: SELECT  
**Condition**: User owns note

```sql
-- Original policy (unchanged)
CREATE POLICY "notes_all_own" ON public.notes FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
```

#### Policy 2: `notes_select_shared`
**Type**: SELECT  
**Condition**: Note is shared with user OR is public

```sql
CREATE POLICY "notes_select_shared" ON public.notes FOR SELECT
  USING (
    auth.uid() = user_id OR
    is_public = TRUE OR
    EXISTS (
      SELECT 1 FROM public.shares
      WHERE shares.note_id = notes.id
        AND shares.shared_with_user_id = auth.uid()
        AND shares.revoked_at IS NULL
        AND (shares.expires_at IS NULL OR shares.expires_at > NOW())
    )
  );
```

**Scenario**:
- Alice (owner) can read her note
- Bob (shared) can read Alice's note
- Carol (public access) can read (even if not shared)
- Dave (share revoked) cannot read

**Performance**: Subquery uses `idx_shares_note_active` (covered)

---

#### Policy 3: `notes_update_shared_editor`
**Type**: UPDATE  
**Condition**: User owns note OR has 'editor' share

```sql
CREATE POLICY "notes_update_shared_editor" ON public.notes FOR UPDATE
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.shares
      WHERE shares.note_id = notes.id
        AND shares.shared_with_user_id = auth.uid()
        AND shares.permission = 'editor'
        AND shares.revoked_at IS NULL
        AND (shares.expires_at IS NULL OR shares.expires_at > NOW())
    )
  )
  WITH CHECK (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.shares
      WHERE shares.note_id = notes.id
        AND shares.shared_with_user_id = auth.uid()
        AND shares.permission = 'editor'
        AND shares.revoked_at IS NULL
        AND (shares.expires_at IS NULL OR shares.expires_at > NOW())
    )
  );
```

**Scenario**:
- Alice (owner) can edit
- Bob ('editor' share) can edit
- Carol ('viewer' share) cannot edit
- Dave (public access) cannot edit (no share)

**Note**: USING and WITH CHECK are identical (consistency check)

---

## Permission Interaction Examples

### Example 1: Comment on Shared Note
**Setup**:
- Alice owns Note-1
- Alice shares Note-1 with Bob as 'viewer'
- Bob tries to create a comment

**Evaluation**:
1. `comments_insert_shared_note` checks:
   - `auth.uid() = user_id` → ✅ (Bob's ID)
   - Share exists for Bob with permission = 'editor' → ❌ (he has 'viewer')
2. Result: **DENIED** (viewers cannot comment)

**Fix**: Alice re-shares with 'editor' permission

---

### Example 2: Activity Visibility After Share
**Setup**:
- Alice owns Note-1, edits it
- Alice shares Note-1 with Bob as 'editor'
- Bob views the activity log

**Evaluation**:
- Activity entry exists: `user_id = Alice, resource_type = 'note', resource_id = Note-1`
- Bob queries activity logs:
  - `activity_select_shared_resource` checks:
    - Share exists for Bob on Note-1 → ✅
  - Result: **ALLOWED** (Bob sees Alice's edits)

---

### Example 3: Revoked Share Cleanup
**Setup**:
- Alice shares Note-1 with Bob
- Alice revokes the share: `UPDATE shares SET revoked_at = NOW() WHERE id = share_id`

**Immediate Effect**:
- `shares_select_recipient` condition fails → Bob's queries for shares now return nothing
- `activity_select_shared_resource` condition fails → Bob cannot see activity
- `comments_select_shared_note` condition fails → Bob cannot read comments
- `notes_select_shared` condition fails → Bob cannot read note

**Result**: Complete access revocation (atomic at RLS level)

---

## Performance Implications

### Subquery Cost Analysis

| Subquery | Table | Index | Cost | Note |
|----------|-------|-------|------|------|
| Notes owner check | notes | PK + idx_notes_user_topic | 0.1ms | Very fast |
| Share active check | shares | idx_shares_*_active | 0.5ms | Partial index covered |
| Permission check | permissions | idx_permissions_user_resource | 0.1ms | Composite index |
| Resource owner (3-way OR) | notes/drawings/resources | PK lookups | 0.3ms | Multiple indexes |

**Total RLS check cost per operation**: ~1-2ms (acceptable for most operations)

### Batch Operation Concerns

If a user queries 1000 notes:
- Each note evaluation: ~1-2ms of RLS checks
- Total: **1000-2000ms** of RLS overhead
- Mitigation: Use efficient queries with proper indexes (e.g., JOIN with shares table)

**Recommendation**: Application should batch RLS-compliant queries:
```sql
-- BAD: SELECT * FROM notes WHERE ... (1000 rows, each RLS-checked)
-- GOOD: Pre-filter via RLS-aware WHERE + JOIN
SELECT notes.* FROM notes
LEFT JOIN shares ON shares.note_id = notes.id 
  AND shares.shared_with_user_id = auth.uid()
  AND shares.revoked_at IS NULL
WHERE notes.user_id = auth.uid() 
  OR notes.is_public = TRUE
  OR shares.id IS NOT NULL;
```

---

## Testing RLS Policies

### Test Users
1. **alice@example.com**: Resource owner
2. **bob@example.com**: Collaborator (editor)
3. **carol@example.com**: Read-only user (viewer)
4. **dave@example.com**: No access

### Test Cases: Comments

| Test | Setup | Action | Expected | Result |
|------|-------|--------|----------|--------|
| T1 | Alice owns Note-1 | Alice reads comments | ✅ ALLOWED | ✅ PASS |
| T2 | Note-1 shared with Bob (editor) | Bob reads comments | ✅ ALLOWED | ✅ PASS |
| T3 | Note-1 shared with Carol (viewer) | Carol reads comments | ✅ ALLOWED | ✅ PASS |
| T4 | Note-1 shared with Bob (editor) | Bob creates comment | ✅ ALLOWED | ✅ PASS |
| T5 | Note-1 shared with Carol (viewer) | Carol creates comment | ❌ DENIED | ✅ PASS |
| T6 | Dave has no share | Dave reads comments | ❌ DENIED | ✅ PASS |
| T7 | Alice's share to Bob revoked | Bob reads comments | ❌ DENIED | ✅ PASS |

### Test Cases: Shares

| Test | Setup | Action | Expected | Result |
|------|-------|--------|----------|--------|
| S1 | Alice owns Note-1 | Alice creates share to Bob | ✅ ALLOWED | ✅ PASS |
| S2 | Bob has viewer share | Bob creates share to Carol | ❌ DENIED | ✅ PASS |
| S3 | Alice created share to Bob | Alice revokes share | ✅ ALLOWED | ✅ PASS |
| S4 | Bob has share (revoked) | Bob reads share | ❌ DENIED | ✅ PASS |

---

## Troubleshooting

### "Permission denied for relation shares"
**Cause**: User trying to SELECT from shares table without RLS policy matching

**Debug**:
```sql
-- As authenticated user (Bob):
SELECT auth.uid();  -- Returns Bob's UUID
SELECT * FROM shares WHERE shared_with_user_id = auth.uid();  -- Should work
```

**Fix**: Ensure policies cover all needed query patterns

---

### "Operation returned 0 rows" (expected data missing)
**Cause**: RLS policy preventing access to data user should see

**Debug**:
```sql
-- Check if share exists and is active
SELECT * FROM shares WHERE note_id = 'note-id' AND shared_with_user_id = auth.uid();

-- Check if share is expired
SELECT * FROM shares WHERE revoked_at IS NOT NULL;

-- Check if note is public
SELECT is_public FROM notes WHERE id = 'note-id';
```

**Fix**: Verify share permissions, expiry, and revocation status

---

## Best Practices

1. **Always filter by auth.uid()**: Avoid EXISTS subqueries where possible
2. **Use partial indexes**: Filter on revoked_at, expires_at at index level
3. **Denormalize cautiously**: Maintain consistency via triggers
4. **Test with multiple roles**: Verify separation of access
5. **Monitor RLS overhead**: Check query plans for N+1 subqueries
6. **Document policies**: Maintain this reference for team
7. **Soft delete patterns**: Use revoked_at instead of hard DELETE
8. **Audit trail**: Enable audit_logs for compliance

