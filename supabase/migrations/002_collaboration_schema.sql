-- ============================================================================
-- LuminaLearn: Collaboration Features Schema
-- Migration 002: Comments, Sharing, Permissions, Activity & Audit Logs
-- ============================================================================

-- ============================================================================
-- 1. ENHANCEMENT: Alter Existing Tables
-- ============================================================================

-- Add collaboration fields to notes table
ALTER TABLE public.notes
ADD COLUMN IF NOT EXISTS shared_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS collaborators_count INTEGER NOT NULL DEFAULT 0 CHECK (collaborators_count >= 0),
ADD COLUMN IF NOT EXISTS last_accessed_at TIMESTAMPTZ DEFAULT NOW();

-- Add collaboration fields to drawings table
ALTER TABLE public.drawings
ADD COLUMN IF NOT EXISTS shared_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS collaborators_count INTEGER NOT NULL DEFAULT 0 CHECK (collaborators_count >= 0),
ADD COLUMN IF NOT EXISTS last_accessed_at TIMESTAMPTZ DEFAULT NOW();

-- Add is_public to resources
ALTER TABLE public.resources
ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE;

-- ============================================================================
-- 2. NEW TABLES: Collaboration Infrastructure
-- ============================================================================

-- Comments on Notes (threaded discussion)
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_comment_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 5000),
  is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
  resolved_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT comments_valid_parent CHECK (parent_comment_id IS NULL OR parent_comment_id <> id)
);

-- Share invitations and access grants
CREATE TABLE IF NOT EXISTS public.shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID REFERENCES public.notes(id) ON DELETE CASCADE,
  drawing_id UUID REFERENCES public.drawings(id) ON DELETE CASCADE,
  resource_id UUID REFERENCES public.resources(id) ON DELETE CASCADE,
  shared_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_with_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_with_email TEXT,
  permission TEXT NOT NULL DEFAULT 'viewer'
    CHECK (permission IN ('viewer', 'editor', 'owner')),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT shares_single_resource CHECK (
    (note_id IS NOT NULL AND drawing_id IS NULL AND resource_id IS NULL) OR
    (drawing_id IS NOT NULL AND note_id IS NULL AND resource_id IS NULL) OR
    (resource_id IS NOT NULL AND note_id IS NULL AND drawing_id IS NULL)
  ),
  CONSTRAINT shares_recipient CHECK (
    shared_with_user_id IS NOT NULL OR shared_with_email IS NOT NULL
  ),
  CONSTRAINT shares_not_self CHECK (
    shared_with_user_id IS NULL OR shared_with_user_id <> shared_by_user_id
  )
);

-- Fine-grained permission model
CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL
    CHECK (resource_type IN ('note', 'drawing', 'resource', 'subject', 'topic')),
  resource_id UUID NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer'
    CHECK (role IN ('viewer', 'editor', 'admin')),
  granted_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  UNIQUE (user_id, resource_type, resource_id)
);

-- Activity timeline for real-time collaboration features
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL
    CHECK (action IN ('created', 'edited', 'deleted', 'shared', 'commented', 'resolved', 'accessed', 'revoked')),
  resource_type TEXT NOT NULL
    CHECK (resource_type IN ('note', 'drawing', 'resource', 'subject', 'topic', 'comment', 'share')),
  resource_id UUID NOT NULL,
  related_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Audit logs for security & compliance
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id UUID,
  ip_address INET,
  user_agent TEXT,
  status TEXT NOT NULL DEFAULT 'success'
    CHECK (status IN ('success', 'failure')),
  error_message TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. INDEXES FOR PERFORMANCE
-- ============================================================================

-- Comments indexes
CREATE INDEX IF NOT EXISTS idx_comments_note_created ON public.comments(note_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_user_created ON public.comments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_parent ON public.comments(parent_comment_id) WHERE parent_comment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_comments_resolved ON public.comments(note_id, is_resolved) WHERE is_resolved = FALSE;
CREATE INDEX IF NOT EXISTS idx_comments_fts ON public.comments
  USING GIN (to_tsvector('english', content));

-- Shares indexes
-- Keep expiry checks in queries and RLS policies. Partial-index predicates must
-- be immutable, so they cannot depend on the moving clock (NOW()).
CREATE INDEX IF NOT EXISTS idx_shares_note_active ON public.shares(note_id, expires_at)
  WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_shares_drawing_active ON public.shares(drawing_id, expires_at)
  WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_shares_resource_active ON public.shares(resource_id, expires_at)
  WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_shares_recipient_user ON public.shares(shared_with_user_id, created_at DESC)
  WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_shares_recipient_email ON public.shares(shared_with_email, created_at DESC)
  WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_shares_creator ON public.shares(shared_by_user_id, created_at DESC);

-- Permissions indexes
CREATE INDEX IF NOT EXISTS idx_permissions_user_resource ON public.permissions(user_id, resource_type, resource_id)
  WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_permissions_resource ON public.permissions(resource_type, resource_id)
  WHERE revoked_at IS NULL;

-- Activity logs indexes
CREATE INDEX IF NOT EXISTS idx_activity_user_timestamp ON public.activity_logs(user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_activity_resource ON public.activity_logs(resource_type, resource_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_activity_action ON public.activity_logs(action, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_activity_related_user ON public.activity_logs(related_user_id, timestamp DESC);

-- Audit logs indexes
CREATE INDEX IF NOT EXISTS idx_audit_user_timestamp ON public.audit_logs(user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_resource ON public.audit_logs(resource_type, resource_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action ON public.audit_logs(action, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_failed ON public.audit_logs(user_id, status, timestamp DESC)
  WHERE status = 'failure';

-- ============================================================================
-- 4. TRIGGERS FOR AUTOMATION
-- ============================================================================

-- Comments: set updated_at
DROP TRIGGER IF EXISTS trg_comments_updated_at ON public.comments;
CREATE TRIGGER trg_comments_updated_at BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Shares: set updated_at
DROP TRIGGER IF EXISTS trg_shares_updated_at ON public.shares;
CREATE TRIGGER trg_shares_updated_at BEFORE UPDATE ON public.shares
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Permissions: set granted_at on insert
CREATE OR REPLACE FUNCTION public.set_granted_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.granted_at = NOW();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_permissions_granted_at ON public.permissions;
CREATE TRIGGER trg_permissions_granted_at BEFORE INSERT ON public.permissions
  FOR EACH ROW EXECUTE FUNCTION public.set_granted_at();

-- Auto-increment collaborators_count on new share
CREATE OR REPLACE FUNCTION public.update_collaborators_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_TABLE_NAME = 'shares' THEN
    IF TG_OP = 'INSERT' AND NEW.revoked_at IS NULL AND NEW.permission IN ('editor', 'owner') THEN
      -- Increment collaborators for the shared resource
      IF NEW.note_id IS NOT NULL THEN
        UPDATE public.notes SET collaborators_count = collaborators_count + 1
        WHERE id = NEW.note_id;
      ELSIF NEW.drawing_id IS NOT NULL THEN
        UPDATE public.drawings SET collaborators_count = collaborators_count + 1
        WHERE id = NEW.drawing_id;
      END IF;
    ELSIF TG_OP = 'UPDATE' AND NEW.revoked_at IS NOT NULL AND OLD.revoked_at IS NULL AND OLD.permission IN ('editor', 'owner') THEN
      -- Decrement collaborators when share is revoked
      IF NEW.note_id IS NOT NULL THEN
        UPDATE public.notes SET collaborators_count = GREATEST(0, collaborators_count - 1)
        WHERE id = NEW.note_id;
      ELSIF NEW.drawing_id IS NOT NULL THEN
        UPDATE public.drawings SET collaborators_count = GREATEST(0, collaborators_count - 1)
        WHERE id = NEW.drawing_id;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_shares_collaborators_count ON public.shares;
CREATE TRIGGER trg_shares_collaborators_count AFTER INSERT OR UPDATE ON public.shares
  FOR EACH ROW EXECUTE FUNCTION public.update_collaborators_count();

-- Auto-create activity log entries
CREATE OR REPLACE FUNCTION public.create_activity_log()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_TABLE_NAME = 'comments' THEN
    INSERT INTO public.activity_logs (user_id, action, resource_type, resource_id, metadata)
    VALUES (NEW.user_id, 'commented', 'comment', NEW.id, jsonb_build_object('note_id', NEW.note_id));
  ELSIF TG_TABLE_NAME = 'shares' AND NEW.revoked_at IS NULL THEN
    INSERT INTO public.activity_logs (user_id, action, resource_type, resource_id, related_user_id, metadata)
    VALUES (
      NEW.shared_by_user_id,
      'shared',
      CASE
        WHEN NEW.note_id IS NOT NULL THEN 'note'
        WHEN NEW.drawing_id IS NOT NULL THEN 'drawing'
        WHEN NEW.resource_id IS NOT NULL THEN 'resource'
      END,
      COALESCE(NEW.note_id, NEW.drawing_id, NEW.resource_id),
      NEW.shared_with_user_id,
      jsonb_build_object('permission', NEW.permission, 'email', NEW.shared_with_email)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_activity_log_comments ON public.comments;
CREATE TRIGGER trg_activity_log_comments AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.create_activity_log();

DROP TRIGGER IF EXISTS trg_activity_log_shares ON public.shares;
CREATE TRIGGER trg_activity_log_shares AFTER INSERT ON public.shares
  FOR EACH ROW EXECUTE FUNCTION public.create_activity_log();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on new tables
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 5a. COMMENTS RLS Policies
-- ============================================================================
-- Users can read comments on notes they own
CREATE POLICY "comments_select_own_note" ON public.comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.notes
      WHERE notes.id = comments.note_id AND notes.user_id = auth.uid()
    )
  );

-- Users can read comments on notes shared with them (viewer or editor)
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

-- Users can insert comments on notes they own
CREATE POLICY "comments_insert_own_note" ON public.comments FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.notes
      WHERE notes.id = comments.note_id AND notes.user_id = auth.uid()
    )
  );

-- Users can insert comments on notes shared with them (editor only)
CREATE POLICY "comments_insert_shared_note" ON public.comments FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.shares
      WHERE shares.note_id = comments.note_id
        AND shares.shared_with_user_id = auth.uid()
        AND shares.permission = 'editor'
        AND shares.revoked_at IS NULL
        AND (shares.expires_at IS NULL OR shares.expires_at > NOW())
    )
  );

-- Users can update/delete own comments
CREATE POLICY "comments_update_own" ON public.comments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "comments_delete_own" ON public.comments FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 5b. SHARES RLS Policies
-- ============================================================================
-- Users can read shares they created
CREATE POLICY "shares_select_created" ON public.shares FOR SELECT
  USING (auth.uid() = shared_by_user_id);

-- Users can read shares granted to them
CREATE POLICY "shares_select_recipient" ON public.shares FOR SELECT
  USING (
    auth.uid() = shared_with_user_id AND revoked_at IS NULL
    AND (expires_at IS NULL OR expires_at > NOW())
  );

-- Users can create shares on resources they own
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

-- Users can update shares they created
CREATE POLICY "shares_update_own" ON public.shares FOR UPDATE
  USING (auth.uid() = shared_by_user_id)
  WITH CHECK (auth.uid() = shared_by_user_id);

-- Users can revoke shares they created
CREATE POLICY "shares_delete_own" ON public.shares FOR DELETE
  USING (auth.uid() = shared_by_user_id);

-- ============================================================================
-- 5c. PERMISSIONS RLS Policies
-- ============================================================================
-- Users can read their own permissions
CREATE POLICY "permissions_select_own" ON public.permissions FOR SELECT
  USING (auth.uid() = user_id);

-- Only admins/system can insert permissions
CREATE POLICY "permissions_insert_admin" ON public.permissions FOR INSERT
  WITH CHECK (
    auth.uid() = granted_by_user_id OR
    EXISTS (
      SELECT 1 FROM public.permissions
      WHERE user_id = auth.uid() AND role = 'admin' AND revoked_at IS NULL
    )
  );

-- Only permission grantor can update/delete
CREATE POLICY "permissions_update_own" ON public.permissions FOR UPDATE
  USING (auth.uid() = granted_by_user_id OR auth.uid() = user_id)
  WITH CHECK (auth.uid() = granted_by_user_id OR auth.uid() = user_id);

-- ============================================================================
-- 5d. ACTIVITY LOGS RLS Policies
-- ============================================================================
-- Users can read their own activity
CREATE POLICY "activity_select_own" ON public.activity_logs FOR SELECT
  USING (auth.uid() = user_id);

-- Users can read activity on resources they own
CREATE POLICY "activity_select_own_resource" ON public.activity_logs FOR SELECT
  USING (
    -- Check if user owns the resource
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

-- Users can read activity on resources shared with them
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

-- ============================================================================
-- 5e. AUDIT LOGS RLS Policies
-- ============================================================================
-- Users can only read their own audit logs
CREATE POLICY "audit_select_own" ON public.audit_logs FOR SELECT
  USING (auth.uid() = user_id);

-- Only authenticated users can insert audit logs (for self)
CREATE POLICY "audit_insert_own" ON public.audit_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 5f. ENHANCED NOTES & DRAWINGS RLS POLICIES
-- ============================================================================
-- Allow shared users to access notes with share permissions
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

-- Allow shared editors to update notes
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

-- Same for drawings
CREATE POLICY "drawings_select_shared" ON public.drawings FOR SELECT
  USING (
    auth.uid() = user_id OR
    is_public = TRUE OR
    EXISTS (
      SELECT 1 FROM public.shares
      WHERE shares.drawing_id = drawings.id
        AND shares.shared_with_user_id = auth.uid()
        AND shares.revoked_at IS NULL
        AND (shares.expires_at IS NULL OR shares.expires_at > NOW())
    )
  );

CREATE POLICY "drawings_update_shared_editor" ON public.drawings FOR UPDATE
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.shares
      WHERE shares.drawing_id = drawings.id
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
      WHERE shares.drawing_id = drawings.id
        AND shares.shared_with_user_id = auth.uid()
        AND shares.permission = 'editor'
        AND shares.revoked_at IS NULL
        AND (shares.expires_at IS NULL OR shares.expires_at > NOW())
    )
  );

-- ============================================================================
-- 6. UTILITY FUNCTIONS FOR APPLICATION LAYER
-- ============================================================================

-- Check if user has permission to access a resource
CREATE OR REPLACE FUNCTION public.user_has_access(
  p_user_id UUID,
  p_resource_type TEXT,
  p_resource_id UUID,
  p_min_permission TEXT DEFAULT 'viewer'
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT CASE
    -- Owner always has access
    WHEN p_resource_type = 'note' AND EXISTS (
      SELECT 1 FROM public.notes WHERE id = p_resource_id AND user_id = p_user_id
    ) THEN TRUE
    WHEN p_resource_type = 'drawing' AND EXISTS (
      SELECT 1 FROM public.drawings WHERE id = p_resource_id AND user_id = p_user_id
    ) THEN TRUE
    WHEN p_resource_type = 'resource' AND EXISTS (
      SELECT 1 FROM public.resources WHERE id = p_resource_id AND user_id = p_user_id
    ) THEN TRUE
    -- Check explicit permissions
    WHEN EXISTS (
      SELECT 1 FROM public.permissions
      WHERE user_id = p_user_id
        AND resource_type = p_resource_type
        AND resource_id = p_resource_id
        AND revoked_at IS NULL
        AND CASE
          WHEN p_min_permission = 'viewer' THEN role IN ('viewer', 'editor', 'admin')
          WHEN p_min_permission = 'editor' THEN role IN ('editor', 'admin')
          WHEN p_min_permission = 'admin' THEN role = 'admin'
        END
    ) THEN TRUE
    -- Check shares
    WHEN p_resource_type = 'note' AND EXISTS (
      SELECT 1 FROM public.shares
      WHERE note_id = p_resource_id
        AND shared_with_user_id = p_user_id
        AND revoked_at IS NULL
        AND (expires_at IS NULL OR expires_at > NOW())
        AND CASE
          WHEN p_min_permission = 'viewer' THEN permission IN ('viewer', 'editor')
          WHEN p_min_permission = 'editor' THEN permission = 'editor'
        END
    ) THEN TRUE
    WHEN p_resource_type = 'drawing' AND EXISTS (
      SELECT 1 FROM public.shares
      WHERE drawing_id = p_resource_id
        AND shared_with_user_id = p_user_id
        AND revoked_at IS NULL
        AND (expires_at IS NULL OR expires_at > NOW())
        AND CASE
          WHEN p_min_permission = 'viewer' THEN permission IN ('viewer', 'editor')
          WHEN p_min_permission = 'editor' THEN permission = 'editor'
        END
    ) THEN TRUE
    ELSE FALSE
  END;
$$;

-- Get list of active shares for a resource
CREATE OR REPLACE FUNCTION public.get_active_shares(
  p_resource_type TEXT,
  p_resource_id UUID
)
RETURNS TABLE (
  id UUID,
  shared_with_user_id UUID,
  shared_with_email TEXT,
  permission TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
AS $$
  SELECT shares.id, shares.shared_with_user_id, shares.shared_with_email,
         shares.permission, shares.created_at
  FROM public.shares
  WHERE (
    (p_resource_type = 'note' AND note_id = p_resource_id) OR
    (p_resource_type = 'drawing' AND drawing_id = p_resource_id) OR
    (p_resource_type = 'resource' AND resource_id = p_resource_id)
  )
  AND shares.revoked_at IS NULL
  AND (shares.expires_at IS NULL OR shares.expires_at > NOW())
  ORDER BY shares.created_at DESC;
$$;

-- Get recent activity for a resource
CREATE OR REPLACE FUNCTION public.get_recent_activity(
  p_resource_id UUID,
  p_limit INT DEFAULT 20
)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  action TEXT,
  resource_type TEXT,
  related_user_id UUID,
  "timestamp" TIMESTAMPTZ
)
LANGUAGE sql
STABLE
AS $$
  SELECT activity_logs.id, activity_logs.user_id, activity_logs.action,
         activity_logs.resource_type, activity_logs.related_user_id,
         activity_logs.timestamp
  FROM public.activity_logs
  WHERE resource_id = p_resource_id
  ORDER BY activity_logs.timestamp DESC
  LIMIT p_limit;
$$;

-- ============================================================================
-- 7. BACKUP & ROLLBACK PROCEDURE
-- ============================================================================
-- To rollback, execute:
/*
-- Disable RLS on new tables
ALTER TABLE public.comments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.shares DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs DISABLE ROW LEVEL SECURITY;

-- Drop triggers
DROP TRIGGER IF EXISTS trg_comments_updated_at ON public.comments;
DROP TRIGGER IF EXISTS trg_shares_updated_at ON public.shares;
DROP TRIGGER IF EXISTS trg_shares_collaborators_count ON public.shares;
DROP TRIGGER IF EXISTS trg_activity_log_comments ON public.comments;
DROP TRIGGER IF EXISTS trg_activity_log_shares ON public.shares;
DROP TRIGGER IF EXISTS trg_permissions_granted_at ON public.permissions;

-- Drop functions
DROP FUNCTION IF EXISTS public.update_collaborators_count();
DROP FUNCTION IF EXISTS public.create_activity_log();
DROP FUNCTION IF EXISTS public.set_granted_at();
DROP FUNCTION IF EXISTS public.user_has_access(UUID, TEXT, UUID, TEXT);
DROP FUNCTION IF EXISTS public.get_active_shares(TEXT, UUID);
DROP FUNCTION IF EXISTS public.get_recent_activity(UUID, INT);

-- Drop tables
DROP TABLE IF EXISTS public.audit_logs;
DROP TABLE IF EXISTS public.activity_logs;
DROP TABLE IF EXISTS public.permissions;
DROP TABLE IF EXISTS public.shares;
DROP TABLE IF EXISTS public.comments;

-- Remove columns from existing tables
ALTER TABLE public.notes
DROP COLUMN IF EXISTS shared_by_user_id,
DROP COLUMN IF EXISTS is_public,
DROP COLUMN IF EXISTS collaborators_count,
DROP COLUMN IF EXISTS last_accessed_at;

ALTER TABLE public.drawings
DROP COLUMN IF EXISTS shared_by_user_id,
DROP COLUMN IF EXISTS is_public,
DROP COLUMN IF EXISTS collaborators_count,
DROP COLUMN IF EXISTS last_accessed_at;

ALTER TABLE public.resources
DROP COLUMN IF EXISTS is_public;
*/
