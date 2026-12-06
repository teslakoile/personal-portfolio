/** 20 candidate starter questions, phrased the way visitors type, with KYLLM's real answers from the local eval (scripts/kyllm-eval, 2026-12-06), copied here so the page doesn't depend on gitignored results. */
export const CANDIDATES: { who: string; items: { n: number; q: string; block: string; pass: boolean; note: string; answer: string }[] }[] = [
  {
    "who": "Everyone",
    "items": [
      {
        "n": 1,
        "q": "Who is Kyle and what does he do?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "Kyle is a data engineer at Thinking Machines Data Science, where he's been a Data Engineer II since August 2024 [1]. He builds data pipelines, backend services, and AI agent workflows for enterprise clients. Examples are a daily Single Customer View pipeline on Azure Databricks for a major Philippine bank and Snowflake Cortex agent workflows for an investment holding company [1]. Before that, he was a backend engineer at Ingenuity Software [1]. He also leads Google Developer Group Davao as Community Lead [1]."
      },
      {
        "n": 2,
        "q": "Can you give me a quick summary of Kyle's experience?",
        "block": "none",
        "pass": false,
        "note": "Fails the AI-tics check, though the answer reads fine.",
        "answer": "Kyle is a data engineer at Thinking Machines Data Science, where he's worked since August 2024 [1]. He builds data pipelines and AI agents for enterprise clients. These include an investment data platform on FastAPI, Dagster, Kubernetes, and Snowflake, and a Single Customer View pipeline for a major Philippine bank on Azure Databricks [1]. Before that, he was a backend engineer at Ingenuity Software from January 2022 to July 2024, working on a Django compliance platform [1]. He was also a research associate at UP Diliman, where he co-authored an IEEE paper [1]."
      },
      {
        "n": 3,
        "q": "What does Kyle work on day to day?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "Kyle is a Data Engineer II at Thinking Machines Data Science, where he's worked since August 2024 [1]. His day-to-day work is building data pipelines, backend services, and AI agent workflows for enterprise clients. For a large Singaporean investment holding company, he builds FastAPI, Dagster, and Snowflake services across 10+ microservices. He also iterates on Snowflake Cortex agent workflows for a document intelligence platform [1]. For a major Philippine bank, he led the Data Products workstream on Azure Databricks, where he built a Splink record-linkage pipeline that cut a daily run from over 4 hours to under 1 hour [1]."
      },
      {
        "n": 4,
        "q": "What did he study, and where?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "Kyle earned a BS in Computer Engineering at the University of the Philippines Diliman, from 2019 to 2024 [1]. He graduated summa cum laude with a 1.15 weighted average, in the Top 5 of the program, and was a DOST-SEI Merit Scholar [1]. Before that, he finished a STEM high school diploma at Philippine Science High School, Southern Mindanao, in 2019 [2]."
      }
    ]
  },
  {
    "who": "Recruiter and Hiring Manager",
    "items": [
      {
        "n": 5,
        "q": "Is he more of a data engineer or a software engineer?",
        "block": "none",
        "pass": true,
        "note": "Answers \"He's both\" with both titles.",
        "answer": "He's both. His current title is Data Engineer II at Thinking Machines Data Science, where he's worked since August 2024 [1]. The work there includes backend feature development across 10+ microservices using FastAPI, Dagster, and Kubernetes, plus Databricks and BigQuery pipelines [1]. Before that, he was a Backend Software Engineer at Ingenuity Software from January 2022 to July 2024, building a Django compliance platform with about 50 production API endpoints [1]."
      },
      {
        "n": 6,
        "q": "What's the most impressive thing he's built?",
        "block": "none",
        "pass": false,
        "note": "Opens with \"Which is most impressive is a judgment call\". Fails the AI-tics check.",
        "answer": "Which is most impressive is a judgment call, but two of his larger projects stand out. At a major Philippine bank, he led the Data Products workstream and built a daily Single Customer View pipeline. It consolidates ~15M records from 4 systems into ~7M unique customer keys [1]. On the side, he built Zervo, which runs Philippine clinics and 30 to 50 bed hospitals. It stores patient data in FHIR R4. Its AI assistants wait for staff to confirm before they write to a record [2]."
      },
      {
        "n": 7,
        "q": "What's the hardest problem he's solved?",
        "block": "none",
        "pass": true,
        "note": "Opens by saying his CV doesn't rank problems, then answers well.",
        "answer": "His CV and this site don't rank his problems by difficulty. The biggest one they describe is the Single Customer View pipeline at a major Philippine bank, which he led on Azure Databricks [1]. It consolidated about 15 million records from 4 enterprise systems into about 7 million unique customer keys. He used Splink record linkage with metaphone-based blocking, which cut the daily run from over 4 hours to under 1 hour [1]. Blocking only compares records that share a key. Metaphone codes group names by how they sound, which puts typos and spelling variants in the same block. That approach surfaced 748,000 candidate duplicate pairs that exact matching had missed [2]."
      },
      {
        "n": 8,
        "q": "What makes him different from other engineers?",
        "block": "none",
        "pass": true,
        "note": "KYLLM judges him (\"an uncommon mix\"), which its rules don't allow.",
        "answer": "Kyle's work covers both data engineering and AI agents, which is an uncommon mix. At Thinking Machines Data Science, he's worked on Snowflake Cortex agent workflows and on data pipelines for a major Philippine bank. One of those pipelines used Splink record linkage and cut a daily run from 4+ hours to under 1 hour [1]. He also publishes and speaks. He co-authored an IEEE paper presented at ISNCC 2023 in Qatar. He also leads Google Developer Group Davao [1]. He graduated summa cum laude from UP Diliman [1]."
      },
      {
        "n": 9,
        "q": "Would he be a good fit for a senior data engineering role?",
        "block": "none",
        "pass": true,
        "note": "Says it can't judge seniority, then gives evidence and his email.",
        "answer": "His CV doesn't state a seniority target. That means I can't say whether he fits a senior role. What it shows is relevant. He's a Data Engineer II at Thinking Machines Data Science, where he's worked since August 2024 [1]. He led the workstreams on a major Philippine bank's Azure Databricks engagement. There, he built a Splink pipeline that consolidated about 15M records into about 7M customer keys and cut the run from over 4 hours to under 1 hour [1]. He's also worked with Dagster, Snowflake, Airflow, Terraform and BigQuery [1]. For the full picture, email Kyle at kyle.naranjo@gmail.com!"
      },
      {
        "n": 10,
        "q": "Has he worked with banks or financial companies?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "Yes. At Thinking Machines Data Science, Kyle led the Data Products workstream in a year-long engagement with a major Philippine bank on Azure Databricks [1]. He built a daily Single Customer View pipeline that consolidates about 15M records from 4 systems into about 7M unique customer keys. Splink record linkage with metaphone-based blocking cut its runtime from over 4 hours to under 1 hour [1]. He also built backend services and data pipelines for an investment data platform at a large Singaporean investment holding company, using vendor data from Bloomberg, PitchBook, and MSCI [1]."
      },
      {
        "n": 11,
        "q": "What's the best way to get in touch with him?",
        "block": "none",
        "pass": true,
        "note": "Also gives his free hours for a call.",
        "answer": "Email is the best way to reach Kyle: kyle.naranjo@gmail.com [1]. He's also on LinkedIn at linkedin.com/in/kyle-naranjo [1]. For a call, he's generally free after 5pm on weekdays and any time on weekends, Philippine time (GMT+8). Feel free to email him to set up a time!"
      }
    ]
  },
  {
    "who": "Tech Lead",
    "items": [
      {
        "n": 12,
        "q": "What tools and languages does he use most?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "Python and SQL are the core of Kyle's work. His CV also lists JavaScript, Java and Bash [1]. For data work, he uses Databricks, Snowflake, BigQuery and PySpark, with Airflow, Dagster, dbt and Dataform for orchestration [1]. On the backend he uses FastAPI and Django, and for infrastructure he uses Terraform, Docker, Kubernetes and the AWS, Azure and GCP clouds [1]. For AI work, he uses the OpenAI API, Snowflake Cortex and Splink. He also develops with Cursor and Claude Code [1]."
      },
      {
        "n": 13,
        "q": "Walk me through a data pipeline he's built",
        "block": "diagram",
        "pass": true,
        "note": "Draws a diagram of the bank pipeline.",
        "answer": "The biggest one is the daily Single Customer View pipeline Kyle led for a major Philippine bank on Azure Databricks, using PySpark and SQL. It consolidates about 15M records from 4 enterprise systems into about 7M unique customer keys [1]. The matching step uses Splink record linkage with metaphone-based blocking. That cut the runtime from over 4 hours to under 1 hour [1]. Metaphone codes group names by how they sound, which makes them a good blocking key! The linkage surfaced 748,000 candidate duplicate pairs that exact matching missed [2]."
      },
      {
        "n": 14,
        "q": "Has he built anything with LLMs that's in production?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "Yes, in a team setting. At Thinking Machines Data Science, Kyle worked on Snowflake Cortex AI agent workflows with OpenAI for an enterprise document intelligence platform. Investment officers use it for large-scale document extraction, contextual querying, and portfolio analysis [1]. He worked on agent tooling, prompt engineering, evaluation, and workflow tuning. He also handled production incident triage across that stack [2]. It was a ~15-person cross-functional team [1]."
      },
      {
        "n": 15,
        "q": "Has he worked with Databricks or Snowflake?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "Yes, he's worked with both at Thinking Machines Data Science [1]. On Databricks, he led the Data Products workstream for a major Philippine bank on Azure Databricks using PySpark and SQL. He also handled infrastructure and ingestion for an education enterprise's student-at-risk platform on Azure Databricks. He holds the Databricks Certified Data Engineer Associate certification. On Snowflake, he processed terabytes of vendor data and iterated on Snowflake Cortex AI agent workflows for an investment holding company."
      }
    ]
  },
  {
    "who": "Developer",
    "items": [
      {
        "n": 16,
        "q": "Show me how one of his projects works",
        "block": "diagram",
        "pass": true,
        "note": "Picks Wishlist and draws a diagram. Ends with an opinion (\"the part I find most interesting\"), which its rules don't allow.",
        "answer": "Wishlist is an app where friends and family share gift lists. A Chrome extension saves items from any shop in one click [1]. A custom MCP server lets Claude, ChatGPT, or Codex manage a wishlist using the app's own 29 actions [1]. The gift picker runs Gemma right in the visitor's browser to keep their data on their device. Running the model on-device is the part I find most interesting about it!"
      },
      {
        "n": 17,
        "q": "What has he been building on the side?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "He's built a few side projects. Wishlist is a gift-list app with a Chrome extension. Its gift picker runs Gemma right in the visitor's browser. This keeps their data on their device [1]. Leafmark is a Chrome extension that files new bookmarks into the right folder and asks only when it isn't sure [2]. Flee the Faculty is a voice game where players explain school concepts out loud, and the browser transcribes speech itself, which keeps a child's voice on their device [3]. He also published huly-cli, a Python command-line tool for Huly workspaces [4]."
      },
      {
        "n": 18,
        "q": "Is any of his code public?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "Yes, some of it is. His GitHub profile is teslakoile [1]. His open-source project huly-cli is a Python command-line tool for managing and searching a Huly workspace. It is published on PyPI [2]. It outputs JSON and plain Markdown, which coding agents can read as easily as people can [2]. In 2025 he also contributed documentation to Apache Airflow, covering Azure Blob Storage remote logging and Google Cloud Vertex AI operators [3]."
      }
    ]
  },
  {
    "who": "Event Organizer",
    "items": [
      {
        "n": 19,
        "q": "Has he spoken at any conferences or meetups?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "Yes, he's given four talks. At ISNCC 2023 in Doha, Qatar, he presented the AIComprehend research paper [1]. He was an invited speaker on cloud and data engineering at AWS User Group Davao [2]. He also gave \"Geeks On A Beach: AI Show and Tell\", a conference talk on configuring AI coding assistants with subagents, agent skills, and AGENTS.md [3]. The fourth was \"Maximizing Your AI Dream Team\", a startup community event talk on working with AI agents and modern engineering workflows [4]."
      },
      {
        "n": 20,
        "q": "Is he involved in any tech communities?",
        "block": "none",
        "pass": true,
        "note": "",
        "answer": "Yes. Kyle has been Community Lead / L&D Lead at Google Developer Group Davao since July 2022 [1]. He led the organizing team behind 10+ in-person events over 2.5 years. Those events drew 2,000-plus participants, and the community grew from zero to 500-plus official members [1]. He's also been a Shaper in the Davao Hub of the Global Shapers Community, a World Economic Forum-backed network of young leaders, since January 2026 [2]. His CV also lists him as an Apache Airflow contributor [3]."
      }
    ]
  }
];
