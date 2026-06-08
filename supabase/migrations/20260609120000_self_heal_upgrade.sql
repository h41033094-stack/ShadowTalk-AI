-- Self-heal upgrade: index meta, queued_for_pr status

CREATE TABLE IF NOT EXISTS public.shadowtalk_heal_index_meta (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  last_run_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  file_count INT NOT NULL DEFAULT 0,
  chunk_count INT NOT NULL DEFAULT 0,
  triggered_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.shadowtalk_heal_index_meta TO authenticated;
GRANT ALL ON public.shadowtalk_heal_index_meta TO service_role;
ALTER TABLE public.shadowtalk_heal_index_meta ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view index meta"
  ON public.shadowtalk_heal_index_meta FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

ALTER TABLE public.shadowtalk_fix_proposals
  DROP CONSTRAINT IF EXISTS shadowtalk_fix_proposals_status_check;

ALTER TABLE public.shadowtalk_fix_proposals
  ADD CONSTRAINT shadowtalk_fix_proposals_status_check
  CHECK (status IN ('pending','approved','applied','rolled_back','rejected','queued_for_pr'));
