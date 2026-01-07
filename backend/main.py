from fastapi import FastAPI, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional, List, Dict, Any
from .db import get_db
from pathlib import Path

import math

ROOT = Path(__file__).resolve().parents[1]

app = FastAPI(title="AI Jobs Risk Explorer API")

from fastapi.middleware.cors import CORSMiddleware


# Allow Next.js dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SKILL_COLS = [f"skill_{i}" for i in range (1, 11)]

def to_vector(row: dict) -> list[float]:
    vector = []
    for c in SKILL_COLS:
        v = row.get(c)
        try:
            vector.append(float(v) if v is not None else 0.0)
        except ValueError:
            vector.append(0.0)
    return vector

def cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x*y for x, y in zip(a,b))
    na = math.sqrt(sum(x*x for x in a))
    nb = math.sqrt(sum(y*y for y in b))
    if na == 0 or nb == 0:
        return 0.0
    return dot / (na * nb)

@app.get("/check")
async def health():
    return {"ok": True}

 

@app.get("/jobs")
async def list_jobs(
    search: Optional[str] = Query(default=None),
    risk: Optional[str] = Query(default=None),
    education: Optional[str] = Query(default=None),
    min_salary: Optional[float] = Query(default=None),
    max_salary: Optional[float] = Query(default=None),
    min_auto: Optional[float] = Query(default=None),
    max_auto: Optional[float] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
):
    """
    Works even if you only have staging_jobs for now.
    Later we’ll switch to normalized tables without changing the frontend.
    """
    db = await get_db()

    where = []
    params: Dict[str, Any] = {}

    if search:
        where.append("job_title LIKE :search")
        params["search"] = f"%{search}%"
    if risk:
        where.append("risk_category = :risk")
        params["risk"] = risk
    if education:
        where.append("education_level = :education")
        params["education"] = education
    if min_salary is not None:
        where.append("average_salary >= :min_salary")
        params["min_salary"] = min_salary
    if max_salary is not None:
        where.append("average_salary <= :max_salary")
        params["max_salary"] = max_salary
    if min_auto is not None:
        where.append("automation_probability_2030 >= :min_auto")
        params["min_auto"] = min_auto
    if max_auto is not None:
        where.append("automation_probability_2030 <= :max_auto")
        params["max_auto"] = max_auto

    where_sql = ("WHERE " + " AND ".join(where)) if where else ""

    # total count
    count_q = f"SELECT COUNT(*) AS n FROM staging_jobs {where_sql}"
    cur = await db.execute(count_q, params)
    total = (await cur.fetchone())["n"]

    # rows
    q = f"""
    SELECT
      rowid as id,
      job_title,
      average_salary,
      years_experience,
      education_level,
      ai_exposure_index,
      tech_growth_factor,
      automation_probability_2030,
      risk_category
    FROM staging_jobs
    {where_sql}
    ORDER BY automation_probability_2030 DESC
    LIMIT :limit OFFSET :offset
    """
    params2 = dict(params)
    params2["limit"] = limit
    params2["offset"] = offset

    cur = await db.execute(q, params2)
    rows = await cur.fetchall()
    await db.close()

    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "items": [dict(r) for r in rows],
    }

@app.get("/jobs/{job_id}")
async def job_detail(job_id: int):
    db = await get_db()
    q = "SELECT rowid as id, * FROM staging_jobs WHERE rowid = :id"
    cur = await db.execute(q, {"id": job_id})
    row = await cur.fetchone()
    await db.close()
    if not row:
        return {"error": "not_found"}
    return dict(row)

@app.get("/filters")
async def filters():
    """Return distinct values for dropdowns."""
    db = await get_db()
    risk = await (await db.execute("SELECT DISTINCT risk_category FROM staging_jobs ORDER BY risk_category")).fetchall()
    edu = await (await db.execute("SELECT DISTINCT education_level FROM staging_jobs ORDER BY education_level")).fetchall()
    await db.close()
    return {
        "risk_categories": [r[0] for r in risk if r[0] is not None],
        "education_levels": [e[0] for e in edu if e[0] is not None],
    }

@app.get("/jobs/{job_id}/skills")
async def job_skills(job_id: int):
    db = await get_db()

    cur = await db.execute(
        f"""
        SELECT {','.join(SKILL_COLS)}
        FROM staging_jobs
        WHERE job_id = :job_id
        """,
        {"job_id": job_id})
    row = await cur.fetchone()
    if not row:
        return {"job_id": job_id, "vector": []}
    
    vector = to_vector(dict(row))
    return {"job_id": job_id, "skills": vector}

@app.get("/jobs/{job_id}/similar")
async def similar_jobs(job_id: int, limit: int = 5, db=Depends(get_db)):
    base_cur = await db.execute(
        f"""
        SELECT job_id, job_title, risk_category, average_salary, {", ". join(SKILL_COLS)}
        FROM staging_jobs
        WHERE job_id = :job_id
        """,
        {"job_id": job_id},
    )
    base = await base_cur.fetchone()
    if not base:
        return {"job_id": job_id, "items": []}

    base_dict = dict(base)
    base_vec = to_vector(base_dict)

    cand_cur = await db.execute(
        f"""
        SELECT job_id, job_title, risk_category, average_salary, {", ".join(SKILL_COLS)}
        FROM staging_jobs
        WHERE job_id != :job_id
        """,
        {"job_id": job_id},
    )

    cand_rows = await cand_cur.fetchall()
    candidates = [dict(r) for r in cand_rows]
    scored = []
    for c in candidates:
        d = dict(c)
        score = cosine(base_vec, to_vector(d))
        scored.append({
            "job_id": d["job_id"],
            "job_title": d["job_title"],
            "risk_category": d["risk_category"],
            "average_salary": d["average_salary"],
            "score": round(score, 4),
        })

    scored.sort(key=lambda x: x["score"], reverse=True)
    return {"job_id": job_id, "items": scored[:limit]}

def correct_user_skills(skills: List[float], n: int = 10) -> List[float]:
    out = []
    for i in range(n):
        if i < len(skills) and skills[i] is not None:
            try:
                out.append(float(skills[i]))
            except (TypeError, ValueError):
                out.append(0.0)
        else:
            out.append(0.0)
    return out

@app.get("/search/by-skills")
async def search_jobs(
    skills: List[float] = Query(..., description="Send 10 values via repeated ?skills="),
    epsilon: float = Query(0.05, ge=0.0, le=0.5),
    min_match: int = Query(6, ge=0, le=10),
    limit: int = Query(20, ge=1, le=100),
    db=Depends(get_db),
    ):

    user = correct_user_skills(skills, 10)

    cols = ", ".join(SKILL_COLS)
    cur = await db.execute(
        f"""
        SELECT
          job_id,
          job_title,
          risk_category,
          average_salary,
          {cols}
        FROM staging_jobs
        """

    )
    rows = await cur.fetchall()
    await cur.close()
    await db.close()

    results = []

    for r in rows:
        d = dict(r)

        job_vec = []
        for c in SKILL_COLS:
            v = d.get(c)
            try:
                job_vec.append(float(v))
            except (TypeError, ValueError):
                job_vec.append(0.0)


        passed = 0
        recs = []

        for idx, (u, j) in enumerate(zip(user, job_vec), start=1):
            allowed = u + epsilon
            if j <= allowed:
                passed += 1
            else:
                gap = j - allowed
                recs.append({
                    "skill_index": idx,                 
                    "user_value": round(u, 3),
                    "job_value": round(j, 3),
                    "needed_increase": round(gap, 3),
                })

        if passed < min_match:
            continue

        recs.sort(key=lambda x: x["needed_increase"], reverse=True)

        results.append({
            "id": d["job_id"],
            "job_title": d["job_title"],
            "risk_category": d["risk_category"],
            "average_salary": d["average_salary"],
            "matched_skills": passed,
            "missing_skills": 10 - passed,
            "top_recommendations": recs[:3],
            "recommendations": recs,
        })

    results.sort(key=lambda x: (-x["matched_skills"], x["missing_skills"], -x["average_salary"]))

    return {
        "min_match": min_match,
        "query_skills": user,
        "items": results[:limit],
    }
