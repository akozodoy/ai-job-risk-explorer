'use client';
 
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
 
type Recommendation = {
  skill_index: number;
  user_value: number;
  job_value: number;
  needed_increase: number;
};
 
type SearchJob = {
  id: number;
  job_title: string;
  risk_category: string;
  average_salary: number;
  matched_skills: number;
  missing_skills: number;
  top_recommendations: Recommendation[];
};
 
function Bar({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className="w-full bg-gray-200 rounded h-2">
      <div className="h-2 rounded bg-blue-600" style={{ width: `${pct}%` }} />
    </div>
  );
}
 
export default function SearchPage() {
  const API = process.env.NEXT_PUBLIC_API_BASE_URL!;
  const router = useRouter();
  const sp = useSearchParams();
 
  const [inputs, setInputs] = useState<string[]>(Array(10).fill(""));
  const [epsilon, setEpsilon] = useState(0.05);
  const [limit, setLimit] = useState(20);
 
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<SearchJob[]>([]);
  const [error, setError] = useState<string | null>(null);
 
  const [page, setPage] = useState(1);
  const pageSize = 5;
 
 
  const [restoredOnce, setRestoredOnce] = useState(false);
 
  const skills = useMemo(() => {
    return inputs.map((x) => {
      const v = parseFloat(x);
      return Number.isFinite(v) ? v : 0;
    });
  }, [inputs]);
 
  useEffect(() => {
    if (restoredOnce) return;
 
    const urlSkills = sp.getAll("skills");
    if (urlSkills.length === 0) return; 
 
    const raw = sessionStorage.getItem("searchState");
    if (!raw) return;
 
    try {
      const saved = JSON.parse(raw);
 
      if (Array.isArray(saved.inputs)) setInputs(saved.inputs);
      if (typeof saved.epsilon === "number") setEpsilon(saved.epsilon);
      if (typeof saved.limit === "number") setLimit(saved.limit);
      if (typeof saved.page === "number") setPage(saved.page);
      if (Array.isArray(saved.items)) setItems(saved.items);
 
      setRestoredOnce(true);
    } catch {
    }
  }, [sp, restoredOnce]);
 
  
  function startFreshSearch() {
    sessionStorage.removeItem("searchState");
 
    router.replace("/search", { scroll: false });
 
    setRestoredOnce(true);
  }
 
  async function runSearch() {
    setLoading(true);
    setError(null);
 
    try {
      const params = new URLSearchParams();
 
      inputs.forEach((val) => params.append("skills", val === "" ? "0" : val));
 
      params.set("epsilon", String(epsilon));
      params.set("min_match", "6");
      params.set("limit", String(limit));
 
      const qs = params.toString();
 
      router.replace(`/search?${qs}`, { scroll: false });
 
      const res = await fetch(`${API}/search/by-skills?${qs}`);
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Backend error ${res.status}: ${text}`);
      }
 
      const data = await res.json();
      const list = Array.isArray(data.items) ? data.items : [];
 
      setItems(list);
      setPage(1);
 
      sessionStorage.setItem(
        "searchState",
        JSON.stringify({
          inputs,
          epsilon,
          limit,
          items: list,
          page: 1,
        })
      );
 
      setRestoredOnce(true);
    } catch (e: any) {
      console.error(e);
      setError(e?.message ?? "Search failed");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }
 
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const start = (page - 1) * pageSize;
  const pagedItems = items.slice(start, start + pageSize);
 
  return (
    <main className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Search by Skills</h1>
        <Link className="underline" href="/">← Back to jobs</Link>
      </div>
 
      {/* Controls */}
      <div className="border rounded p-4 bg-[#6b4f3a] text-black space-y-4">
        <div className="grid md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <div className="text-sm font-medium">Tolerance:</div>
            <input
              className="border rounded px-2 py-1 w-full bg-white"
              type="number"
              step="0.01"
              min="0"
              max="0.5"
              value={epsilon}
              onChange={(e) => {
                startFreshSearch();
                setEpsilon(parseFloat(e.target.value) || 0);
              }}
            />
            <div className="text-xs">
              user 0.45 + ε 0.05 allows job up to 0.50
            </div>
          </div>
 
          <div className="space-y-1">
            <div className="text-sm font-medium">Limit</div>
            <input
              className="border rounded px-2 py-1 w-full bg-white"
              type="number"
              min="1"
              max="100"
              value={limit}
              onChange={(e) => {
                startFreshSearch();
                setLimit(parseInt(e.target.value || "20", 10));
              }}
            />
          </div>
        </div>
 
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {inputs.map((val, i) => (
            <div key={i} className="space-y-1">
              <div className="text-xs">Skill {i + 1}</div>
              <input
                className="border rounded px-2 py-1 w-full bg-white"
                type="number"
                step="0.01"
                min="0"
                max="1"
                placeholder="0..1"
                value={val}
                onChange={(e) => {
                  startFreshSearch();
                  const next = [...inputs];
                  next[i] = e.target.value;
                  setInputs(next);
                }}
              />
              <Bar value={skills[i]} />
            </div>
          ))}
        </div>
 
        <button
          onClick={runSearch}
          disabled={loading}
          className="w-full rounded bg-blue-600 text-white py-2 hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? "Searching..." : "Find jobs"}
        </button>
 
        {error && <div className="text-sm text-red-600">{error}</div>}
      </div>
 
      {/* Results */}
      <div className="border rounded p-4 bg-[#6b4f3a] space-y-4">
        <h2 className="text-xl font-semibold text-white">Results</h2>
 
        {items.length === 0 ? (
          <div className="text-black text-sm">
            No results yet or no jobs matched at least 6 skills. Enter values and click search.
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {pagedItems.map((j) => (
                <li key={j.id}>
                  <Link
                    href={`/jobs/${j.id}`}
                    onClick={() => {
                      const raw = sessionStorage.getItem("searchState");
                      const saved = raw ? JSON.parse(raw) : {};
                      sessionStorage.setItem(
                        "searchState",
                        JSON.stringify({ ...saved, inputs, epsilon, limit, items, page })
                      );
                    }}
                    className="block border rounded p-4 bg-[#6b4f3a]
                               transition-all duration-300 ease-out
                               hover:scale-[1.02] hover:shadow-xl hover:border-white
                               active:scale-[0.99]"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="font-semibold text-lg text-black">{j.job_title}</div>
                        <div className="text-sm text-black">
                          Risk: {j.risk_category} · Salary: ${j.average_salary}
                        </div>
                      </div>
 
                      <div className="text-sm text-right text-black">
                        <div className="font-semibold">{j.matched_skills}/10 matched</div>
                        <div>{j.missing_skills} to improve</div>
                      </div>
                    </div>
 
                    {j.top_recommendations?.length > 0 && (
                      <div className="mt-3 text-black">
                        <div className="text-sm font-medium">Top improvements</div>
                        <ul className="mt-1 text-sm list-disc pl-5">
                          {j.top_recommendations.map((r, idx) => (
                            <li key={idx}>
                              Skill {r.skill_index}: increase by <b>+{r.needed_increase}</b>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
 
            {/* pager */}
            <div className="flex items-center justify-start gap-3 pt-4">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="w-10 h-10 rounded-full bg-blue-600 text-white
                           disabled:opacity-40 flex items-center justify-center"
              >
                ‹
              </button>
 
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white
                              flex items-center justify-center font-semibold">
                {page}
              </div>
 
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="w-10 h-10 rounded-full bg-blue-600 text-white
                           disabled:opacity-40 flex items-center justify-center"
              >
                ›
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}