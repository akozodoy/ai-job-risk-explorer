'use client';
 
import { useEffect, useState } from "react";
import Link from "next/link";
 
type Job = {
  id: number;
  job_title: string;
  risk_category: string;
  average_salary: number;
};
 
export default function Home() {
  const API = process.env.NEXT_PUBLIC_API_BASE_URL;
 
  if (!API) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is undefined. Restart dev server and check frontend/.env.local");
  }
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
 
  const [page, setPage] = useState(1); 
  const limit = 20;
 
  useEffect(() => {
    const raw = sessionStorage.getItem("homeState");
    if (!raw) return;
 
    try {
      const saved = JSON.parse(raw);
      if (typeof saved.page === "number" && saved.page >= 1) {
        setPage(saved.page);
      }
    } catch {}
  }, []);
 
  useEffect(() => {
    setLoading(true);
 
    const offset = (page - 1) * limit;
 
    fetch(`${API}/jobs?limit=${limit}&offset=${offset}`)
      .then((res) => res.json())
      .then((data) => {
        setJobs(Array.isArray(data.items) ? data.items : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setJobs([]);
        setLoading(false);
      });
  }, [page]);
 
  function rememberHomePage() {
    sessionStorage.setItem("homeState", JSON.stringify({ page }));
  }
 
  if (loading) {
    return <div className="p-6">Loading jobs...</div>;
  }
 
  const canPrev = page > 1;
  const canNext = jobs.length === limit;
 
  return (
    <main className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Ai Jobs Risk Explorer</h1>
 
        <Link
          href="/search"
          className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          Search jobs by your skills
        </Link>
      </div>
 
      {/* cards */}
      <ul className="space-y-3">
        {jobs.map((job) => (
          <li key={job.id}>
            <Link
              href={`/jobs/${job.id}`}
              onClick={rememberHomePage}
              className="block border rounded p-4 bg-[#6b4f3a]
                         transition-all duration-300 ease-out
                         hover:scale-[1.02] hover:shadow-xl hover:border-white
                         active:scale-[0.99]"
            >
              <div className="font-semibold text-lg text-black">
                {job.job_title}
              </div>
              <div className="text-sm text-black">
                Risk: {job.risk_category} · Salary: ${job.average_salary}
              </div>
            </Link>
          </li>
        ))}
      </ul>
 
      {/* pager */}
      <div className="flex items-center gap-3 justify-start pt-4">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={!canPrev}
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
          onClick={() => setPage((p) => p + 1)}
          disabled={!canNext}
          className="w-10 h-10 rounded-full bg-blue-600 text-white
                     disabled:opacity-40 flex items-center justify-center"
        >
          ›
        </button>
      </div>
    </main>
  );
}