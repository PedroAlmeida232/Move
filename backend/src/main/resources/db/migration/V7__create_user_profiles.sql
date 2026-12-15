-- Respostas do primeiro acesso (objetivo, medidas, treino) e metas do dia.
-- Dados de saúde sensíveis. RLS sem policies: só a API acessa. Some junto com o usuário.

create table user_profiles (
    user_id          uuid primary key references users (id) on delete cascade,
    onboarded_at     timestamptz,
    goal             text,
    sex              text,
    age              integer,
    height_cm        integer,
    target_kg        numeric(4, 1),
    pace             text,
    activity         text,
    level            text,
    place            text,
    equipment        text[]    not null default '{}',
    training_days    integer[] not null default '{}',
    minutes          integer,
    split            text,
    limits           text[]    not null default '{}',
    goals_auto       boolean,
    goals_kcal       integer,
    goals_protein_g  integer,
    goals_water_l    numeric(3, 1)
);
alter table user_profiles enable row level security;
