CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  apelido text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuário lê próprio perfil" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Usuário cria próprio perfil" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "Usuário altera próprio perfil" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Usuário exclui próprio perfil" ON public.profiles FOR DELETE TO authenticated USING (id = auth.uid());

CREATE TABLE public.calibracoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('negativo', 'positivo')),
  r double precision NOT NULL,
  g double precision NOT NULL,
  b double precision NOT NULL,
  lab_l double precision NOT NULL,
  lab_a double precision NOT NULL,
  lab_b double precision NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, tipo)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calibracoes TO authenticated;
GRANT ALL ON public.calibracoes TO service_role;
ALTER TABLE public.calibracoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuário lê próprias calibrações" ON public.calibracoes FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Usuário cria próprias calibrações" ON public.calibracoes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Usuário altera próprias calibrações" ON public.calibracoes FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Usuário exclui próprias calibrações" ON public.calibracoes FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.testes_dengue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  r double precision NOT NULL,
  g double precision NOT NULL,
  b double precision NOT NULL,
  lab_l double precision NOT NULL,
  lab_a double precision NOT NULL,
  lab_b double precision NOT NULL,
  resultado text NOT NULL CHECK (resultado IN ('negativo', 'positivo', 'inconclusivo')),
  branco_calibrado boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.testes_dengue TO authenticated;
GRANT ALL ON public.testes_dengue TO service_role;
ALTER TABLE public.testes_dengue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuário lê próprios testes" ON public.testes_dengue FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Usuário cria próprios testes" ON public.testes_dengue FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Usuário altera próprios testes" ON public.testes_dengue FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Usuário exclui próprios testes" ON public.testes_dengue FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.exames (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  data_exame date NOT NULL,
  arquivo_path text NOT NULL,
  observacao text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exames TO authenticated;
GRANT ALL ON public.exames TO service_role;
ALTER TABLE public.exames ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuário lê próprios exames" ON public.exames FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Usuário cria próprios exames" ON public.exames FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Usuário altera próprios exames" ON public.exames FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Usuário exclui próprios exames" ON public.exames FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, apelido)
  VALUES (new.id, NULLIF(TRIM(new.raw_user_meta_data ->> 'apelido'), ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE POLICY "Usuário lê próprios arquivos de exames" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'exames' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Usuário envia próprios arquivos de exames" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'exames' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Usuário altera próprios arquivos de exames" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'exames' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'exames' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Usuário exclui próprios arquivos de exames" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'exames' AND (storage.foldername(name))[1] = auth.uid()::text);