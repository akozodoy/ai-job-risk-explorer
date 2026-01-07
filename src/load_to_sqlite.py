import sqlite3
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
DB_PATH = ROOT / "ai_jobs.sqlite"

def find_csv() -> Path:
    csvs = sorted(DATA_DIR.glob("*.csv"))
    if not csvs:
        raise FileNotFoundError(f"No .csv found in {DATA_DIR}")
    return csvs[0]

def main():
    csv_path = find_csv()
    print(f"📄 Found CSV: {csv_path.name}")

    df = pd.read_csv(csv_path)

    # Normalize column names (portfolio-friendly)
    df.columns = (
        df.columns.astype(str)
        .str.strip()
        .str.lower()
        .str.replace(r"[^\w]+", "_", regex=True)
        .str.strip("_")
    )

    print("\n✅ Columns:")
    for c in df.columns:
        print(" -", c)

    print("\n✅ Rows:", len(df))

    con = sqlite3.connect(DB_PATH)
    df.to_sql("staging_jobs", con, if_exists="replace", index=False)
    con.close()

    print(f"\n✅ Created SQLite DB: {DB_PATH}")
    print("✅ Table: staging_jobs")

if __name__ == "__main__":
    main()
