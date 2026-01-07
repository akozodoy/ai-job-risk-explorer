import sqlite3
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DB_PATH = ROOT / "ai_jobs.sqlite"
SQL_PATH = ROOT / "sql" / "skills_normalize.sql"

SKILL_COLS = [f"skill_{i}" for i in range(1, 11)]

def main():
    con = sqlite3.connect(DB_PATH)
    con.execute("PRAGMA foreign_keys = ON;")
    con.executescript(SQL_PATH.read_text(encoding="utf-8"))

    df = pd.read_sql(
        f"SELECT job_id, {', '.join(SKILL_COLS)} FROM staging_jobs",
        con
    )

    rows = []
    for _, r in df.iterrows():
        job_id = int(r["job_id"])
        for rank, col in enumerate(SKILL_COLS, start=1):
            v = r[col]
            if pd.isna(v):
                continue
            s = str(v).strip()
            if not s:
                continue
            rows.append((job_id, s, rank))

    con.executemany(
        "INSERT OR IGNORE INTO job_skills_norm(job_id, skill, skill_rank) VALUES (?, ?, ?)",
        rows
    )
    con.commit()

    n = con.execute("SELECT COUNT(*) FROM job_skills_norm").fetchone()[0]
    print(f"job_skills_norm rows: {n}")

    con.close()

if __name__ == "__main__":
    main()