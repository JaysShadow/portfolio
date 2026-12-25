Applied to the project as migration "darts_group_games".
Darts group: shared players, numbered games, live scores and history, all in the private "darts" schema.
Tables: darts.club, darts.members, darts.people, darts.games (row level security on, no direct access).
The web app at /darts/ only calls: darts_join, darts_live, darts_watch, darts_create, darts_save, darts_take,
darts_remove_game, darts_upload, darts_people, darts_restore_person, darts_history.
Full SQL: select statements from supabase_migrations.schema_migrations where name = 'darts_group_games';
