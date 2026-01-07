PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS job_skills_norm (
    job_id INTEGER NOT NULL,
    skill TEXT NOT NULL,
    skill_rank INTEGER,
    PRIMARY KEY (job_id, skill),
    FOREIGN KEY (job_id) REFERENCES staging_jobs(job_id)
);

CREATE INDEX IF NOT EXISTS idx_jsn_skill ON job_skills_norm(skill);
CREATE INDEX IF NOT EXISTS idx_jsn_job ON job_skills_norm(job_id);