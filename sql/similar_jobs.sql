WITH base_skills AS (
  SELECT skill
  FROM job_skills_norm
  WHERE job_id = :job_id
),
candidate_overlap AS (
  SELECT
    js.job_id AS other_id,
    COUNT(*) AS shared_skills
  FROM job_skills_norm js
  JOIN base_skills b
    ON b.skill = js.skill
  WHERE js.job_id != :job_id
  GROUP BY js.job_id
)
SELECT
  o.other_id AS id,
  j.job_title,
  j.risk_category,
  j.average_salary,
  j.automation_probability_2030,
  j.ai_exposure_index,
  j.tech_growth_factor,
  o.shared_skills
FROM candidate_overlap o
JOIN staging_jobs j
  ON j.job_id = o.other_id
ORDER BY o.shared_skills DESC
LIMIT :limit;
