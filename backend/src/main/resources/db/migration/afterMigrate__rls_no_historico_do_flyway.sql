-- A tabela que o Flyway cria sozinho também fica no schema public, exposto pela API do Supabase.
-- RLS sem policies: só o dono (a API) acessa. Roda ao fim de toda migração, e não numa V8,
-- porque o Flyway mantém essa tabela travada enquanto migra (a V8 ficaria esperando para sempre).
alter table flyway_schema_history enable row level security;
