-- Associate Excalidraw canvases with the note they support.
ALTER TABLE public.drawings
ADD COLUMN IF NOT EXISTS note_id UUID REFERENCES public.notes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_drawings_user_note
ON public.drawings(user_id, note_id, last_edited_at DESC)
WHERE note_id IS NOT NULL;
