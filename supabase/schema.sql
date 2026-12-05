-- Tambiolo Supabase Schema + Realtime
-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query

CREATE SEQUENCE IF NOT EXISTS participant_number_seq START 1;

CREATE TABLE IF NOT EXISTS public.participants (
  id TEXT PRIMARY KEY,
  number INTEGER NOT NULL DEFAULT nextval('participant_number_seq'),
  full_name TEXT NOT NULL,
  age INTEGER NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Member', 'Visitor')),
  added_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.winners (
  winner_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  participant_id TEXT NOT NULL,
  number INTEGER NOT NULL,
  full_name TEXT NOT NULL,
  age INTEGER NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Member', 'Visitor')),
  added_at TIMESTAMPTZ NOT NULL,
  drawn_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Atomic move from participants -> winners
CREATE OR REPLACE FUNCTION public.move_to_winners(
  p_id TEXT,
  p_drawn_at TIMESTAMPTZ DEFAULT now()
)
RETURNS public.winners
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_part public.participants;
  v_winner public.winners;
BEGIN
  SELECT * INTO v_part FROM public.participants WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Participant % not found', p_id;
  END IF;

  INSERT INTO public.winners (participant_id, number, full_name, age, category, added_at, drawn_at)
  VALUES (v_part.id, v_part.number, v_part.full_name, v_part.age, v_part.category, v_part.added_at, p_drawn_at)
  RETURNING * INTO v_winner;

  DELETE FROM public.participants WHERE id = p_id;
  RETURN v_winner;
END;
$$;

-- Atomic restore from winners -> participants
CREATE OR REPLACE FUNCTION public.restore_winner(p_winner_id BIGINT)
RETURNS public.participants
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_win public.winners;
  v_part public.participants;
BEGIN
  SELECT * INTO v_win FROM public.winners WHERE winner_id = p_winner_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Winner % not found', p_winner_id;
  END IF;

  INSERT INTO public.participants (id, number, full_name, age, category, added_at)
  VALUES (v_win.participant_id, v_win.number, v_win.full_name, v_win.age, v_win.category, v_win.added_at)
  ON CONFLICT (id) DO UPDATE SET
    number = EXCLUDED.number,
    full_name = EXCLUDED.full_name,
    age = EXCLUDED.age,
    category = EXCLUDED.category,
    added_at = EXCLUDED.added_at
  RETURNING * INTO v_part;

  DELETE FROM public.winners WHERE winner_id = p_winner_id;
  RETURN v_part;
END;
$$;

-- Enable Row Level Security with public anon policies (app uses USHER/MEDIA role gate)
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.winners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all participants access" ON public.participants;
CREATE POLICY "Allow all participants access" ON public.participants
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all winners access" ON public.winners;
CREATE POLICY "Allow all winners access" ON public.winners
  FOR ALL USING (true) WITH CHECK (true);

-- Enable Realtime broadcasts for live multi-device sync
ALTER PUBLICATION supabase_realtime ADD TABLE public.participants;
ALTER PUBLICATION supabase_realtime ADD TABLE public.winners;
