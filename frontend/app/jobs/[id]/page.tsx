'use client';

import {useEffect, useState} from "react";
import  {useParams} from "next/navigation";
import Link from "next/link";
 
import { useRouter } from "next/navigation";
 
type JobDetail = {
    job_id: number;
    job_title: string;
    risk_category: string;
    average_salary: number;
    years_experience?: number;
    education_level?: string;
    ai_exposure_index?: number;
    tech_growth_factor?: number;
    automation_probability_2030?: number;
};
 
type SimilarJob = {
    job_id: number;
    job_title: string;
    risk_category: string;
    average_salary: number;
    score: number;
}
 
function BarRender({value}: {value: number}) {
    const pct = Math.max(0, Math.min(1, value)) * 100;
    return(
        <div className="w-full bg-gray-200 rounded h-3">
            <div className="h-3 rounded bg-blue-600" style={{width: `${pct}%`}} />
        </div>
    );
}
 
export default function JobPage() {
    const API = process.env.NEXT_PUBLIC_API_BASE_URL!;
    const {id} = useParams<{id: string}>();
    const [job, setJob] = useState<JobDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [skills, setSkills] = useState<number[]>([]);
    const [similar, setSimilar] = useState<SimilarJob[]>([]);
    const router = useRouter();
 
    useEffect(() => {
        Promise.all([
            fetch(`${API}/jobs/${id}`).then((res) => res.json()),
            fetch(`${API}/jobs/${id}/skills`).then((res) => res.json()),
            fetch(`${API}/jobs/${id}/similar?limit=5`).then((res) => res.json()),
 
        ])
           .then(([jobData, skillData, similarData]) => {
             setJob(jobData);
 
             const skillArr = Array.isArray(skillData?.skills) ? skillData.skills : [];
             setSkills(skillArr.map((v: number) => Number.isFinite(v) ? v : 0));
             const simArr = Array.isArray(similarData?.items) ? similarData.items :[];
             setSimilar(simArr);
             setLoading(false);
           })
           .catch(console.error)
           .finally(() => setLoading(false));
    }, [id]);
 
    if (loading) return <div className="p-6">Loading job...</div>;
    if (!job) return <div className="p-6">Job is not found....</div>;
 
    return (
        <main className="p-6 space-y-6">
            <button
                onClick={() => router.back()}
                className="text-sm underline hover:opacity-80 transition w-fit">
                ← Back 
            </button>
 
            <div className="border rounded p-5 bg-[#6b4f3a]">
                <h1 className="text-3xl font-bold">{job.job_title}</h1>
                <div className="text-black mt-2">
                    Risk: <b>{job.risk_category}</b> · Salary: <b>${job.average_salary}</b>
                </div>
            </div>
 
            
            <div className="grid md:grid-cols-2 gap-4">
                <div className="border rounded p-4">
                    <div className="text-gray-500 text-sm">Automation (2030)</div>
                    <div className="text-xl fonr-semibold">
                        {job.automation_probability_2030?.toFixed?.(2)?? "-"}
                    </div>
                
            
 
                
                    <div className="text-gray-500 text-sm">Ai Exposure</div>
                    <div className="text-xl fonr-semibold">
                        {job.ai_exposure_index?.toFixed?.(2) ?? "-"}
                    </div>
                
 
                
                    <div className="text-gray-500 text-sm">Tech Growth</div>
                    <div className="text-xl font-semibold">
                        {job.tech_growth_factor?.toFixed?.(2) ?? "-"}
                    
                    </div>
                </div>
           
 
            
            <div className="border rounded p-4">
                <h2 className="text-xl font-bold mb-2">Background</h2>
                <div className="text-gray-500">
                    Education Level: <b>{job.education_level ?? "-"}</b>
                    <br />
                    Years Experience: <b>{job.years_experience ?? "-"}</b>
                </div>
            </div>
            </div>
 
            <div className="grid md:grid-cols-2 gap-6">
                <div className="border rounded p-4">
                    <h2 className="text-xl font-semibold mb-2">Skills</h2>
                        {skills.map((v, i) => (
                            <li key={`skill-${i}`} className="space-y-1">
                                <div className="text-sm text-gray-500">Skill {i + 1}: {v.toFixed(2)}</div>
                                <BarRender value={v} />
                            </li>
                        ))}
                </div>
 
                <div className="border rounded p-4">
                    <h2 className="text-xl font-semibold mb-2">Similar Jobs</h2>
                    {similar.length === 0 ? (
                        <div className="text-gray-500 text-sm">No similar jobs found.</div>
                    ) : (
                        <ul className="space-y-2">
                            {similar.map((j) => (
                                <li key={j.job_id} className="text-sm">
                                    <Link className="underline" href={`/jobs/${j.job_id}`}>
                                    {j.job_title}
                                    </Link>
                                    <div className="text-gray-500">
                                        Risk: {j.risk_category} · Salary: ${j.average_salary} · Overlap: {j.score?.toFixed?.(3) ?? "-"}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </main>
    );
}
