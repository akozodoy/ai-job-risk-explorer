# Ai Job Risk Explorer 

A full-stack data analysis and recommendation system that explores how AI impacts jobs, allowing use to search, compare and receive personalized job recommendations based on skill similarity and tolerance.

The projects combines data analysis, backend APIs and frontend UI to deliver an interactive career exploration tool.

## Overview

This project analyzes 3000+ AI-related jobs and allows user to: 

- Explore automation risk and AI exposure
- Search for jobs using skill vectors
- Receive clear recommendations on which skills to improve
- Navigate seamlessly while preserving search 


## Screenshots

### Home Page 
![Home Page](screenshots/home1.png)
![Home Page](screenshots/home2.png)

### Skill-Based Search, Results and Recommendations
![Search Page](screenshots/search1.png)
![Search Page](screenshots/search2.png)

### Job Detail View 
![Job Detail](screenshots/job-detail.png)

## Features 

### Skill-Based Job Search

- Users enter 10 skill values (0-1)
- Missing skills are automatically filled with 0.0
- Jobs are matched using a tolerance
- Only jobs with at least 6 matched skills are returned 

**A job skill id considered matched if:**

job_skill <= user_skill + tollerance 

**Returned jobs include:**

- Number of matched skills
- Missing skills
- Top recommendations for improvement


### Job Exploration

- Paginated job list
- Individual job detail pages
- Similar jobs using cosine similarity

### State Persistence

**Search inputs saved via:**

- URL query parameters
- sessionStorage

**When returning from a job page:**

- Inputs are restored
- Pagination is preserved
- Results remain visible

### UI & UX

- Built with Next.js App Router
- Styled using Tailwind CSS
- Animated cards with hover & transition effects
- Fully client-side navigation

## Tech Stack

### Backend

- FastAPI
- SQLite
- aiosqlite
- Vector similarity (cosine distance)

### Frontend

- Next.js 14
- TypeScript
- Tailwind CSS
- Lucide Icons

## Project Structure

```
ai-job-risk-explorer/
├── backend/
│   ├── app/
│   │   ├── main.py        # FastAPI entry point
│   │   ├── db.py          # Database connection
│   │   └── utils.py       # Similarity & helper functions
│   └── ai_jobs.sqlite     # Job dataset
│
├── frontend/
│   ├── app/
│   │   ├── page.tsx       # Home page
│   │   ├── search/        # Skill-based search
│   │   └── jobs/[id]/     # Job detail pages
│   ├── public/
│   └── .env.local         # API base URL
│
├── screenshots/           # README images
└── README.md
```

## Environment Variables

Create frontend/.env.loval:

```
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

## Run Locally

### Backend

```
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install fastapi uvicorn
uvicorn app.main:app --reload
```

**Backend will run at:**

```
http://127.0.0.1:8000
```

### Frontend

```
cd frontend
npm install
npm run dev
```

**Frontend will run at:**

```
http://localhost:3000
```

## API Usage Example:

```
const API = process.env.NEXT_PUBLIC_API_BASE_URL!;

await fetch(`${API}/search/by-skills?${params.toString()}`);

```

## Why This Project Matters

This project demonstrates:

- Full-stack system design
- Real-world data analysis
- Recommendation logic
- State management 

## Future Improvements 

- User profiles and 
- Saved searches 
- Cloud deployment (Vercel + Railway)
- PostgreSQL migration and caching 
- Similarity with machine-learning embeddings 

## Author

**Anastasiia Chekanina**
Computer Science Student at University Of British Columbia
