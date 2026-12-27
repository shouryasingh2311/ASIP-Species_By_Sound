select relrowsecurity from pg_class where oid='public.review_records'::regclass;
select indexdef from pg_indexes where schemaname='public' and tablename='review_records' and indexname='idx_review_unique_clip_session';
select policyname,cmd,qual,with_check from pg_policies where schemaname='public' and tablename='review_records';
select column_name from information_schema.columns where table_schema='public' and table_name='review_records' order by ordinal_position;
select session_id,clip_id,reviewer_decision from public.review_records where review_mode='demo' order by updated_at desc limit 3;
