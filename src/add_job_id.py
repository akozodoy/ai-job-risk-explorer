import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parents[1] / "ai_jobs.sqlite"

def main():
    con = sqlite3.connect(DB_PATH)

    cols = [r[1] for r in con.execute("PRAGMA table_info(staging_jobs);")]
    if "job_id" not in cols:
        con.execute("ALTER TABLE staging_jobs ADD COLUMN job_id INTEGER;")
        print("➕ job_id column added")
    else:
        print("ℹ️ job_id column already exists")

    con.execute("UPDATE staging_jobs SET job_id = rowid WHERE job_id IS NULL;")
    con.commit()
    con.close()

    print("✅ job_id populated")

if __name__ == "__main__":
    main()