-- Track winners: a person can win a track and a podium place at the same event, so a track win
-- is its own role (each role gives its own certificate). The track name goes in "award".
alter table participants drop constraint if exists participants_role_check;
alter table participants add constraint participants_role_check
  check (role in ('participant', 'finalist', 'winner', 'runner_up', 'track_winner', 'mentor', 'judge', 'speaker', 'volunteer', 'organizer'));
