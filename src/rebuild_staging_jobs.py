import sqlite3

con = sqlite3.connect("ai_jobs.sqlite")
cur = con.cursor()

cur.execute("PRAGMA foreign_keys = OFF;")

# Recreate staging_jobs with job_id as PRIMARY KEY
cur.execute("""
CREATE TABLE staging_jobs_new (
  job_id INTEGER PRIMARY KEY,
  job_title TEXT,
  average_salary REAL,
  years_experience REAL,
  education_level TEXT,
  ai_exposure_index REAL,
  tech_growth_factor REAL,
  automation_probability_2030 REAL,
  risk_category TEXT,
  skill_1 TEXT, skill_2 TEXT, skill_3 TEXT, skill_4 TEXT, skill_5 TEXT,
  skill_6 TEXT, skill_7 TEXT, skill_8 TEXT, skill_9 TEXT, skill_10 TEXT
)
""")

# 🔑 Explicit column mapping — NO rowid + *
cur.execute("""
INSERT INTO staging_jobs_new (
  job_id,
  job_title,
  average_salary,
  years_experience,
  education_level,
  ai_exposure_index,
  tech_growth_factor,
  automation_probability_2030,
  risk_category,
  skill_1, skill_2, skill_3, skill_4, skill_5,
  skill_6, skill_7, skill_8, skill_9, skill_10
)
SELECT
  job_id,
  job_title,
  average_salary,
  years_experience,
  education_level,
  ai_exposure_index,
  tech_growth_factor,
  automation_probability_2030,
  risk_category,
  skill_1, skill_2, skill_3, skill_4, skill_5,
  skill_6, skill_7, skill_8, skill_9, skill_10
FROM staging_jobs
""")

cur.execute("DROP TABLE staging_jobs")
cur.execute("ALTER TABLE staging_jobs_new RENAME TO staging_jobs")

con.commit()
con.close()

print("✅ staging_jobs rebuilt with job_id as PRIMARY KEY")