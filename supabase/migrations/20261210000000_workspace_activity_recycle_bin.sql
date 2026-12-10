-- Adds recoverable soft deletion and an owner-scoped activity log.
alter table public.tasks add column if not exists deleted_at timestamptz;
alter table public.projects add column if not exists deleted_at timestamptz;
alter table public.memory_items add column if not exists deleted_at timestamptz;
alter table public.knowledge_documents add column if not exists deleted_at timestamptz;
create index if not exists tasks_owner_deleted_due_idx on public.tasks (owner_id, deleted_at, due_at);
create index if not exists projects_owner_deleted_idx on public.projects (owner_id, deleted_at);
create index if not exists memory_owner_deleted_created_idx on public.memory_items (owner_id, deleted_at, created_at desc);
create index if not exists knowledge_owner_deleted_created_idx on public.knowledge_documents (owner_id, deleted_at, created_at desc);
create table if not exists public.workspace_activity (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 action text not null check (action in ('insert','update','delete')),
 entity_type text not null check (entity_type in ('projects','tasks','memory_items','knowledge_documents')),
 entity_id uuid, entity_title text, details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
alter table public.workspace_activity enable row level security;
grant select, insert on public.workspace_activity to authenticated;
drop policy if exists "Users can read own workspace activity" on public.workspace_activity;
create policy "Users can read own workspace activity" on public.workspace_activity for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists "Users can insert own workspace activity" on public.workspace_activity;
create policy "Users can insert own workspace activity" on public.workspace_activity for insert to authenticated with check ((select auth.uid()) = owner_id);
create index if not exists workspace_activity_owner_created_idx on public.workspace_activity (owner_id, created_at desc);
create or replace function public.capture_workspace_activity()
returns trigger language plpgsql security invoker set search_path = public
as $$
declare payload jsonb; row_owner uuid; row_id uuid; row_title text; row_action text;
begin
 if tg_op = 'DELETE' then payload := to_jsonb(old); else payload := to_jsonb(new); end if;
 row_owner := coalesce((payload->>'owner_id')::uuid, (payload->>'id')::uuid);
 row_id := (payload->>'id')::uuid;
 row_title := coalesce(payload->>'title', payload->>'name', payload->>'slug', tg_table_name);
 row_action := lower(tg_op);
 if tg_op = 'UPDATE' and (to_jsonb(old)->>'deleted_at') is null and (to_jsonb(new)->>'deleted_at') is not null then row_action := 'delete'; end if;
 if row_owner is not null then
  insert into public.workspace_activity(owner_id,action,entity_type,entity_id,entity_title,details)
  values(row_owner,row_action,tg_table_name,row_id,left(row_title,180),jsonb_build_object('recorded_at',now()));
 end if;
 if tg_op = 'DELETE' then return old; end if;
 return new;
end;
$$;
drop trigger if exists workspace_activity_projects on public.projects;
create trigger workspace_activity_projects after insert or update or delete on public.projects for each row execute function public.capture_workspace_activity();
drop trigger if exists workspace_activity_tasks on public.tasks;
create trigger workspace_activity_tasks after insert or update or delete on public.tasks for each row execute function public.capture_workspace_activity();
drop trigger if exists workspace_activity_memory on public.memory_items;
create trigger workspace_activity_memory after insert or update or delete on public.memory_items for each row execute function public.capture_workspace_activity();
drop trigger if exists workspace_activity_knowledge on public.knowledge_documents;
create trigger workspace_activity_knowledge after insert or update or delete on public.knowledge_documents for each row execute function public.capture_workspace_activity();
