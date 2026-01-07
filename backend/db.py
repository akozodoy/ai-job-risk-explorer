from pathlib import Path
import aiosqlite

ROOT = Path(__file__).resolve().parents[1]
DB_PATH = ROOT / "ai_jobs.sqlite"

async def get_db():
    db = await aiosqlite.connect(DB_PATH)
    db.row_factory = aiosqlite.Row
    return db