-- Link an optional rich note to a whiteboard drawing.
ALTER TABLE public.drawings
  ADD COLUMN IF NOT EXISTS note_id UUID REFERENCES public.notes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS drawings_note_id_idx ON public.drawings(note_id);
