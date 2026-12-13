-- Question 1: How much weight did I lift in total this week (Dec 7–13, 2026)?
-- Total for one exercise = sets × reps × weight. Bodyweight moves count as 0 kg.
select
  sum(sets * reps * weight_kg) as total_kg_lifted,
  count(*) as exercises_logged,
  count(*) filter (where is_bodyweight) as bodyweight_exercises
from public.workout_log
where workout_date between '2026-12-07' and '2026-12-13';

-- Question 2: Which muscle group did I train the most (most sets)?
select muscle_group, sum(sets) as total_sets
from public.workout_log
group by muscle_group
order by total_sets desc;
