-- Execuções importadas em lote pelo admin (GIF/vídeo enviados por ele), além do banco público e da IA.
alter table public.exercise_media drop constraint exercise_media_source_check;
alter table public.exercise_media add constraint exercise_media_source_check check (source in ('banco_publico', 'ia', 'importado'));
