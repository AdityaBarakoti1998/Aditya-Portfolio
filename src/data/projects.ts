export type ProjectDomain = 'backend' | 'analytics';

export interface ArchitectureNode {
  label: string;
  sublabel: string;
  detail: string;
  tone?: 'indigo' | 'emerald' | 'amber' | 'zinc';
}

export interface ChallengeItem {
  challenge: string;
  solution: string;
}

export interface CodeArtifact {
  title: string;
  language: string;
  description: string;
  snippet: string;
}

export interface ScreenshotPlaceholder {
  title: string;
  caption: string;
  suggestedPath: string;
  imageUrl?: string;
}

export interface ProjectItem {
  slug: string;
  title: string;
  subtitle: string;
  categoryGroup: 'Backend & Software Development' | 'Data Analytics';
  categoryBadge: string;
  domain: ProjectDomain;
  featured: boolean;
  highlightStat: string;
  shortDescription: string;
  problemStatement: string;
  solution: string;
  roleSummary: string;
  techStack: string[];
  contributions: string[];
  implementationDetails: string[];
  challenges: ChallengeItem[];
  architectureTitle: string;
  architectureSubtitle: string;
  architectureNodes: ArchitectureNode[];
  codeArtifacts: CodeArtifact[];
  metricsSummary: { label: string; value: string }[];
  thumbnailUrl?: string;
  githubUrl?: string;
  githubSecondaryUrl?: string;
  githubSecondaryLabel?: string;
  githubPlaceholderNote?: string;
  liveDemoUrl?: string;
  liveDemoNote?: string;
  screenshots: ScreenshotPlaceholder[];
}

export const PROJECTS: ProjectItem[] = [
  {
    slug: 'smartqueue',
    title: 'SmartQueue',
    subtitle: 'Concurrency-Safe Appointment & Priority Queue Management System',
    categoryGroup: 'Backend & Software Development',
    categoryBadge: 'Backend Development',
    domain: 'backend',
    featured: true,
    highlightStat: 'HTTP 201 vs 409 Concurrency Verified',
    shortDescription:
      'A full-stack appointment booking and walk-in token queue system engineered with Spring Boot, MySQL pessimistic locking, JWT role-based security, and a React frontend.',
    problemStatement:
      'Public service centers and clinics face double-booked appointment slots under concurrent user requests, unmanaged walk-in queues, and lack of priority handling for emergencies or senior citizens.',
    solution:
      'Built a layered Spring Boot REST API backed by MySQL with atomic slot initialization, JPA pessimistic write locks, a composite database unique constraint, and a priority + FIFO token lifecycle integrated with a role-based React UI.',
    roleSummary: 'Author & Full-Stack Java Backend Developer',
    techStack: [
      'Java 21',
      'Spring Boot 3.5',
      'Spring Security',
      'JWT (jjwt)',
      'Spring Data JPA',
      'Hibernate',
      'MySQL',
      'Swagger / OpenAPI',
      'React 19',
      'Tailwind CSS',
      'Docker',
    ],
    contributions: [
      'Designed the layered backend architecture (Controller → Service → Repository → Entity → MySQL) with DTO validation and centralized HTTP exception handling.',
      'Implemented concurrency-safe appointment booking combining native MySQL INSERT ... ON DUPLICATE KEY UPDATE slot initialization with @Lock(LockModeType.PESSIMISTIC_WRITE) and a (service_id, slot_date, time_slot) unique constraint.',
      'Implemented JWT stateless authentication (JwtUtil, JwtAuthFilter, BCrypt password hashing) and role-based access control across CITIZEN, STAFF, and ADMIN roles.',
      'Engineered walk-in queue management with priority ordering (EMERGENCY → SENIOR_CITIZEN auto-detected via DOB → NORMAL) and FIFO tie-breaking by issuedAt.',
      'Wrote automated unit and integration tests (27 backend tests passing in Maven test suite) including multi-threaded ExecutorService + CountDownLatch race-condition tests.',
    ],
    implementationDetails: [
      'Concurrency Proof: Tested two competing POST /api/appointments requests targeting the same service, date, and time slot — one succeeded with HTTP 201 Created (CONFIRMED) while the competing request was rejected with HTTP 409 Conflict, leaving exactly one confirmed appointment in MySQL.',
      'Same-Day Past-Slot Guard: Added isSlotInPast() validation so elapsed slots on the current date cannot be fetched as available or booked (returning HTTP 400 Bad Request), while future dates remain unaffected.',
      'Race-Safe Cancellation: cancelAppointment() acquires the exact same pessimistic lock on TimeSlot before flipping status to CANCELLED and releasing slot.booked = false, preventing book-vs-cancel races.',
      'REST Surface: /api/auth/*, /api/services/*, /api/appointments/*, /api/tokens/*, and /api/admin/* documented via springdoc-openapi Swagger UI.',
    ],
    challenges: [
      {
        challenge:
          'Preventing race conditions when two concurrent POST requests attempt to book the exact same uninitialized time slot simultaneously.',
        solution:
          'Used a native MySQL upsert (ensureSlotExists with ON DUPLICATE KEY UPDATE) inside @Transactional so the TimeSlot row always exists without throwing rollback-inducing exceptions, then acquired PESSIMISTIC_WRITE via findSlotForUpdate before checking isBooked().',
      },
      {
        challenge:
          'Date-only booking checks previously allowed already-elapsed time slots for the current day to remain selectable.',
        solution:
          'Implemented LocalTime slot boundary checking scoped specifically to LocalDate.now() across both getAvailableSlots() and bookAppointment(), verified by dedicated integration tests.',
      },
      {
        challenge:
          'Preventing staff counters from accidentally serving multiple tokens concurrently for the same service.',
        solution:
          'Added an explicit findServingToken guard in TokenService.serveNext() that returns HTTP 409 Conflict if a token is already in SERVING state before selecting the next ordered WAITING token.',
      },
    ],
    architectureTitle: 'Concurrency-Safe Appointment Booking Flow',
    architectureSubtitle:
      'Two competing POST /api/appointments requests serialized at the database lock boundary.',
    architectureNodes: [
      {
        label: '2 Concurrent POST Requests',
        sublabel: 'Thread A & Thread B',
        detail: 'Both target identical (service_id, slot_date, time_slot) with JWT auth.',
        tone: 'indigo',
      },
      {
        label: 'ensureSlotExists()',
        sublabel: 'Native MySQL Upsert',
        detail: 'INSERT ... ON DUPLICATE KEY UPDATE guarantees row presence safely.',
        tone: 'zinc',
      },
      {
        label: 'findSlotForUpdate()',
        sublabel: 'PESSIMISTIC_WRITE',
        detail: 'MySQL row lock serializes transactions; Thread A proceeds, Thread B waits.',
        tone: 'amber',
      },
      {
        label: '201 Created vs 409 Conflict',
        sublabel: 'Single Source of Truth',
        detail: 'Thread A commits CONFIRMED (201); Thread B reads booked=true and gets 409.',
        tone: 'emerald',
      },
    ],
    codeArtifacts: [
      {
        title: 'AppointmentService.java — Pessimistic Lock Booking',
        language: 'java',
        description:
          'Excerpt from AppointmentService verifying slot initialization, pessimistic locking, and HTTP 409 rejection.',
        snippet: `// Guarantee TimeSlot row exists atomically without exception path
timeSlotRepository.ensureSlotExists(
    dto.getServiceId(), dto.getAppointmentDate(), dto.getTimeSlot());

// Acquire DB row-level write lock (SELECT ... FOR UPDATE)
TimeSlot slot = timeSlotRepository
    .findSlotForUpdate(dto.getServiceId(), dto.getAppointmentDate(), dto.getTimeSlot())
    .orElseThrow(() -> new ResponseStatusException(
        HttpStatus.INTERNAL_SERVER_ERROR, "Slot initialization failed"));

if (slot.isBooked()) {
    throw new ResponseStatusException(
        HttpStatus.CONFLICT,
        "Slot " + dto.getTimeSlot() + " is already booked for this date");
}

slot.setBooked(true);
timeSlotRepository.save(slot);`,
      },
      {
        title: 'AppointmentServiceIntegrationTest.java — Race Condition Test',
        language: 'java',
        description:
          'Verified multi-threaded integration test releasing two threads simultaneously with CountDownLatch.',
        snippet: `ExecutorService executor = Executors.newFixedThreadPool(2);
CountDownLatch readyLatch = new CountDownLatch(2);
CountDownLatch startLatch = new CountDownLatch(1);

// Both threads block on startLatch, then invoke bookAppointment() simultaneously
// Assertions verified:
assertEquals(1, successCount, "Exactly one booking should succeed");
assertEquals(1, conflictCount, "Exactly one booking should conflict");
assertEquals(1, appointmentCount, "Exactly one appointment should exist");
assertTrue(slot.isBooked(), "TimeSlot should be booked");`,
      },
    ],
    metricsSummary: [
      { label: 'Concurrency Test', value: '1 × 201 · 1 × 409' },
      { label: 'Automated Suite', value: '27 Backend Tests' },
      { label: 'Access Roles', value: 'Citizen · Staff · Admin' },
      { label: 'Lock Strategy', value: 'PESSIMISTIC_WRITE + UK' },
    ],
    githubUrl: 'https://github.com/AdityaBarakoti1998/SmartQueue',
    liveDemoUrl: 'https://smart-queue-phi.vercel.app',
    liveDemoNote:
      'Frontend URL referenced in backend CORS config (Render backend may experience cold-start delay on free tier).',
    screenshots: [
      {
        title: 'Citizen Appointment & Slot Booking UI',
        caption: 'Placeholder: Add screenshot of service selection, available time slots, and confirmed booking state.',
        suggestedPath: 'public/screenshots/smartqueue/booking-ui.png',
      },
      {
        title: 'Swagger OpenAPI & Concurrency Verification',
        caption: 'Placeholder: Add screenshot of Swagger endpoints or Postman/test run showing 201 Created vs 409 Conflict.',
        suggestedPath: 'public/screenshots/smartqueue/concurrency-test.png',
      },
    ],
  },
  {
    slug: 'financial-analytics',
    title: 'Financial Analytics',
    subtitle: 'Financial Market Intelligence & Risk Analytics System',
    categoryGroup: 'Data Analytics',
    categoryBadge: 'Financial Analytics & Data Engineering',
    domain: 'analytics',
    featured: true,
    highlightStat: '14,819+ NSE Rows · 8 SQL Queries · 5 BI Pages',
    shortDescription:
      'An end-to-end financial analytics pipeline combining Yahoo Finance equity data and FRED macroeconomic indicators in MySQL, engineered with rolling indicators, window-function SQL, and a 5-page Power BI dashboard.',
    problemStatement:
      'Raw market feeds and macroeconomic indicators live in disconnected formats, making it hard for analysts to evaluate sector rotation, rolling volatility, and currency sensitivity (USD/INR vs IT sector) from a single unified data model.',
    solution:
      'Built a Python ETL pipeline extracting 3 years of daily OHLCV prices for 20 large-cap NSE stocks and 4 FRED macro series, engineered technical features in pandas, loaded a normalized 5-table MySQL schema, wrote 8 window-function SQL analytical queries, and modeled a 5-page Power BI dashboard with 12 DAX measures.',
    roleSummary: 'Data Analyst & ETL / BI Developer',
    techStack: [
      'Python 3.11',
      'Pandas',
      'NumPy',
      'SQLAlchemy',
      'yfinance',
      'FRED API (fredapi)',
      'MySQL 8.0',
      'SQL Window Functions',
      'Power BI',
      'DAX',
    ],
    contributions: [
      'Built modular Python ETL scripts (fetch_stocks.py, fetch_macro.py, clean_data.py, load_to_mysql.py) loading 14,819+ NSE equity rows (20 stocks across IT, Banking, Auto, Pharma, FMCG) and 842 FRED macroeconomic rows.',
      'Engineered 4 technical features per ticker using pandas groupby().transform() and rolling() windows: MA-20, MA-50, daily_return_pct, and 30-day rolling volatility (volatility_30d).',
      'Designed a 5-table MySQL schema (findb: sectors, stocks, stock_prices, macro_indicators, market_summary) with composite indexing on (stock_id, trade_date).',
      'Authored 8 analytical SQL queries leveraging CTEs, RANK(), DENSE_RANK(), ROW_NUMBER(), LAG(), FIRST_VALUE(), and STDDEV() OVER (ROWS BETWEEN 29 PRECEDING AND CURRENT ROW).',
      'Constructed a 5-page Power BI report (Executive Dashboard, Portfolio Overview, Sector Analysis, Stock Analysis, Macro Economic) backed by 12 custom DAX measures.',
    ],
    implementationDetails: [
      'Data-Driven SQL Filtering: Replaced CURDATE() with MAX(trade_date) subqueries so historical window analyses (e.g., 30-day top gainers and sector leaders) always evaluate cleanly against the latest loaded trading date.',
      'Macro-Market Signal Query: Joined monthly stock_prices aggregations with pivoted macro_indicators (CASE WHEN + MAX) to surface a rule-based signal tracking IT sector returns alongside USD/INR levels (> 83).',
      'Power BI Model & DAX: Built measures for Avg Daily Return, Avg Volatility, Positive Breadth %, Latest USD/INR, 52W High/Low, Best/Worst Performing Sector, and Bullish/Bearish MA-20 technical signal.',
      'Honest Analytical Boundaries: Explicitly distinguished approximate annualized returns (AVG * 252) from CAGR and documented rule-based macro signals separately from statistical Pearson correlation.',
    ],
    challenges: [
      {
        challenge:
          'SQLAlchemy database connection string failed when the MySQL password contained an @ symbol, and Yahoo Finance returned HTTP 404 for TATAMOTORS.NS.',
        solution:
          'Encoded credentials safely using urllib.parse.quote_plus() in config.py and replaced the failing ticker with EICHERMOT.NS to keep Auto sector coverage intact.',
      },
      {
        challenge:
          '30-day lookback SQL queries using CURDATE() returned empty sets when executed on a historical dataset.',
        solution:
          'Refactored date filters to anchor dynamically on SELECT DATE_SUB(MAX(trade_date), INTERVAL 30 DAY) FROM stock_prices.',
      },
      {
        challenge:
          'Preventing scope creep (extra indicators like Sharpe/Sortino/RSI or unverified cloud migrations) from bloating the data model.',
        solution:
          'Enforced a clean feature freeze ("Placement Edition v1.0") focused on the 4 verified technical indicators, 5 MySQL tables, 8 SQL queries, and 5 Power BI pages.',
      },
    ],
    architectureTitle: 'Financial ETL & BI Analytics Pipeline',
    architectureSubtitle:
      'Dual-API ingestion → Python feature engineering → MySQL (findb) → SQL Analytics & Power BI.',
    architectureNodes: [
      {
        label: 'Yahoo Finance + FRED API',
        sublabel: '20 NSE Stocks + 4 Macro Series',
        detail: 'yfinance OHLCV (3Y) + FRED USD/INR, US CPI, Fed Rate, India CPI.',
        tone: 'indigo',
      },
      {
        label: 'clean_data.py',
        sublabel: 'Pandas Feature Engineering',
        detail: 'Computes MA-20, MA-50, Daily Return %, and 30D Rolling Volatility.',
        tone: 'zinc',
      },
      {
        label: 'MySQL 8.0 (findb)',
        sublabel: '5-Table Normalized Schema',
        detail: '14,819+ stock_prices & 842 macro_indicators indexed on (stock_id, trade_date).',
        tone: 'amber',
      },
      {
        label: 'SQL & 5-Page Power BI',
        sublabel: '8 Queries + 12 DAX Measures',
        detail: 'Executive, Portfolio, Sector Heatmap, Stock MA Signals, and Macro views.',
        tone: 'emerald',
      },
    ],
    codeArtifacts: [
      {
        title: 'top_gainers.sql — Data-Driven 30D Cumulative Return',
        language: 'sql',
        description:
          'Uses CTEs, FIRST_VALUE() window frames, RANK(), and MAX(trade_date) instead of CURDATE() so results never go stale.',
        snippet: `WITH last_30 AS (
  SELECT
    s.ticker, s.company_name, s.sector, sp.close_price,
    FIRST_VALUE(sp.close_price) OVER (
      PARTITION BY s.ticker ORDER BY sp.trade_date
      ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
    ) AS first_price,
    MAX(sp.close_price) OVER (
      PARTITION BY s.ticker ORDER BY sp.trade_date
      ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
    ) AS last_price
  FROM stock_prices sp
  JOIN stocks s ON sp.stock_id = s.id
  WHERE sp.trade_date >= (SELECT DATE_SUB(MAX(trade_date), INTERVAL 30 DAY) FROM stock_prices)
)
SELECT ticker, company_name, sector,
  ROUND((MAX(last_price) - MIN(first_price)) / MIN(first_price) * 100, 3) AS cumulative_return_30d
FROM last_30
GROUP BY ticker, company_name, sector
ORDER BY cumulative_return_30d DESC
LIMIT 5;`,
      },
      {
        title: 'DAX Measures — Market Breadth & MA-20 Signal',
        language: 'dax',
        description:
          'Sample DAX measures built for the Power BI Executive Dashboard and Stock Analysis pages.',
        snippet: `Positive Breadth % =
DIVIDE(
  COUNTROWS(FILTER(stock_prices, stock_prices[daily_return_pct] > 0)),
  COUNTROWS(FILTER(stock_prices, stock_prices[daily_return_pct] <> BLANK())),
  0
) * 100

Price vs MA20 Signal =
IF([Latest Close] > [MA20 Value], "Bullish ▲", "Bearish ▼")`,
      },
    ],
    metricsSummary: [
      { label: 'Equities Tracked', value: '20 NSE Stocks · 5 Sectors' },
      { label: 'Dataset Volume', value: '14,819+ Price · 842 Macro' },
      { label: 'SQL Suite', value: '8 Window-Function Queries' },
      { label: 'BI Layer', value: '5 Power BI Pages · 12 DAX' },
    ],
    githubPlaceholderNote:
      'Placeholder: Confirm/push your Financial Analytics repository (referenced in docs as finmarket-intelligence) and add the verified GitHub URL in src/data/projects.ts.',
    screenshots: [
      {
        title: 'Page 1 — Executive Dashboard (Power BI)',
        caption: 'Placeholder: Export and add page1_executive.png from Financial Analytics.pbix.',
        suggestedPath: 'public/screenshots/financial-analytics/page1_executive.png',
      },
      {
        title: 'Page 3 — Sector Analysis & Heatmap (Power BI)',
        caption: 'Placeholder: Export and add page3_sector.png showing Sector × Month return matrix.',
        suggestedPath: 'public/screenshots/financial-analytics/page3_sector.png',
      },
      {
        title: 'Page 5 — Macro Economic & IT Return View (Power BI)',
        caption: 'Placeholder: Export and add page5_macro.png showing USD/INR vs IT sector return.',
        suggestedPath: 'public/screenshots/financial-analytics/page5_macro.png',
      },
    ],
  },
  {
    slug: 'skill-radar',
    title: 'Skill Radar',
    subtitle: 'SkillRadar India — Data Analytics & Skills Intelligence Pipeline',
    categoryGroup: 'Data Analytics',
    categoryBadge: 'Data Analytics & Skills Intelligence',
    domain: 'analytics',
    featured: true,
    highlightStat: 'Adzuna + Google Trends · dbt Marts · PostgreSQL',
    shortDescription:
      'A data analytics and skills intelligence pipeline tracking Indian IT job demand, city hiring concentration, salary benchmarks, and skill growth trajectories across 10 core tech roles using Python, PostgreSQL, and dbt.',
    problemStatement:
      'Job seekers and analysts struggle to separate genuinely growing technical skills from hype because job board postings and candidate search interest live in separate silos with inconsistent city names, duplicate postings, and salary outliers.',
    solution:
      'Engineered an automated ELT pipeline ingesting Indian IT job listings (Adzuna API) and search interest (Google Trends via pytrends) into PostgreSQL, validated with pre-load data quality audits, modeled across dbt staging/intermediate/mart layers, and analyzed with SQL window queries.',
    roleSummary: 'Data Analyst & Analytics Engineer',
    techStack: [
      'Python',
      'Pandas',
      'SQLAlchemy',
      'PostgreSQL',
      'dbt (skillradar_dbt)',
      'SQL Analytics',
      'Adzuna REST API',
      'PyTrends',
      'Data Quality Audits',
    ],
    contributions: [
      'Built fetch_jobs.py to ingest Indian IT job postings across 10 targeted skill keywords (Python, Java, Data Analyst, Data Engineer, React, DevOps, AWS, Backend, ML, SQL) with retry handling and idempotent ON CONFLICT (job_id) DO NOTHING loading.',
      'Built fetch_trends.py to collect 12-month Indian Google Trends search interest (geo=IN) in throttled 5-keyword batches with per-batch fault isolation.',
      'Implemented utils/data_quality.py to audit incoming job DataFrames—dropping missing keys, deduplicating job_ids, nulling out invalid salary outliers outside ₹100–₹1,00,00,000, and logging structured quality reports.',
      'Developed dbt models across three layers: staging views (stg_jobs with normalized Indian Tier-1/Tier-2 tech cities), intermediate views (int_skill_demand), and materialized mart tables (mart_skill_trends, mart_skill_decay, mart_city_analysis) with dbt schema tests.',
      'Authored 4 analytical SQL queries covering Top 10 In-Demand Skills, City Hiring Concentration, Emerging Fast-Growth Skills, and a 4-tier Skill Saturation Index.',
    ],
    implementationDetails: [
      'Skill Trajectory Classification (mart_skill_decay.sql): Uses LAST_VALUE and FIRST_VALUE window frames to compare current vs 6-month and 12-month job volume, tagging skills as Rising (> +20% YoY), Declining (< -20% YoY), Stable, or Insufficient data.',
      'Skill Saturation Index (query4_skill_saturation.sql): Combines job demand counts with average Google Trends scores to classify roles into Oversaturated, High demand / lower competition, High interest / low roles, or Emerging.',
      'City Normalization (stg_jobs.sql): Standardizes raw location strings into canonical Indian tech hubs (Bangalore/Bengaluru → Bangalore, Hyderabad, Pune, Mumbai, Chennai, Delhi, Noida, Gurgaon, Coimbatore, Ahmedabad, Jaipur, Kochi, Kolkata) and joins dim_cities for state and city-tier breakdown.',
      'Schema Testing: Enforced unique, not_null, and accepted_values dbt tests on staging sources and mart outputs.',
    ],
    challenges: [
      {
        challenge:
          'Joining raw_trends (multiple rows per date) directly against job postings caused a Cartesian fan-out that inflated job counts.',
        solution:
          'Pre-aggregated trend scores by skill_first_word and month inside a CTE before performing the LEFT JOIN in both mart_skill_trends.sql and query4_skill_saturation.sql.',
      },
      {
        challenge:
          'pytrends is an unofficial interface prone to rate limits and empty responses when queried too aggressively.',
        solution:
          'Batched keywords in groups of 5 with 8-second cooldown intervals, wrapped each batch in isolated exception handling, and enforced UNIQUE(skill_keyword, trend_date) at the PostgreSQL layer for safe re-runs.',
      },
      {
        challenge:
          'Adzuna job descriptions occasionally included outlier or malformed salary values that skewed averages.',
        solution:
          'Added explicit range bounds (₹100 to ₹1,00,00,000) in validate_jobs_df() so outlier salaries are nulled cleanly rather than discarding valid job records.',
      },
    ],
    architectureTitle: 'SkillRadar India ELT & dbt Modeling Architecture',
    architectureSubtitle:
      'Dual-source Python ingestion → Data Quality Gate → PostgreSQL → dbt Staging / Intermediate / Marts.',
    architectureNodes: [
      {
        label: 'Adzuna API + PyTrends',
        sublabel: '10 IT Skill Keywords (India)',
        detail: 'Fetches job postings, salaries, cities, and 12M Google search interest.',
        tone: 'indigo',
      },
      {
        label: 'validate_jobs_df()',
        sublabel: 'Python Quality Gate',
        detail: 'Deduplicates job_ids, sanitizes salary outliers, and emits audit reports.',
        tone: 'amber',
      },
      {
        label: 'PostgreSQL Warehouse',
        sublabel: 'raw_jobs · raw_trends · dims',
        detail: 'Idempotent upserts via ON CONFLICT DO NOTHING and composite keys.',
        tone: 'zinc',
      },
      {
        label: 'dbt Marts & SQL Queries',
        sublabel: 'Trends · Decay · City · Saturation',
        detail: 'Classifies Rising/Stable/Declining skills and city hiring concentration.',
        tone: 'emerald',
      },
    ],
    codeArtifacts: [
      {
        title: 'mart_skill_decay.sql — Skill Trajectory Classification',
        language: 'sql',
        description:
          'dbt mart model classifying each skill as Rising, Stable, or Declining based on 12-month demand delta.',
        snippet: `SELECT DISTINCT
    skill, latest_month_jobs, jobs_6m_ago, jobs_12m_ago, avg_search_interest,
    ROUND((latest_month_jobs - jobs_12m_ago)::NUMERIC
        / NULLIF(jobs_12m_ago, 0) * 100, 1) AS pct_change_12m,
    CASE
        WHEN latest_month_jobs < 10 THEN 'Insufficient data'
        WHEN (latest_month_jobs - jobs_12m_ago)::NUMERIC
            / NULLIF(jobs_12m_ago, 0) > 0.20 THEN 'Rising'
        WHEN (latest_month_jobs - jobs_12m_ago)::NUMERIC
            / NULLIF(jobs_12m_ago, 0) < -0.20 THEN 'Declining'
        ELSE 'Stable'
    END AS skill_trajectory
FROM skill_stats
WHERE jobs_12m_ago IS NOT NULL;`,
      },
      {
        title: 'query4_skill_saturation.sql — Fan-Out Safe Saturation Index',
        language: 'sql',
        description:
          'Pre-aggregates Google Trends scores in a CTE before joining to job demand counts.',
        snippet: `WITH trend_avg AS (
    SELECT SPLIT_PART(skill_keyword, ' ', 1) AS skill_first_word,
           AVG(interest_score) AS avg_interest
    FROM raw_trends
    GROUP BY SPLIT_PART(skill_keyword, ' ', 1)
),
job_counts AS (
    SELECT search_keyword AS skill, COUNT(*) AS job_count
    FROM analytics.stg_jobs
    GROUP BY search_keyword
)
SELECT j.skill, j.job_count, ROUND(t.avg_interest, 1) AS avg_search_interest,
  CASE
    WHEN j.job_count > 30 AND t.avg_interest > 15 THEN 'Oversaturated'
    WHEN j.job_count > 30 THEN 'High demand, lower competition'
    WHEN t.avg_interest > 15 THEN 'High interest, low roles'
    ELSE 'Emerging'
  END AS saturation_label
FROM job_counts j
LEFT JOIN trend_avg t ON SPLIT_PART(j.skill, ' ', 1) = t.skill_first_word;`,
      },
    ],
    metricsSummary: [
      { label: 'Pipeline Domain', value: 'Data Analytics (ELT + dbt)' },
      { label: 'Tracked Keywords', value: '10 Indian IT Roles' },
      { label: 'dbt Models', value: 'Staging · Int · 3 Marts' },
      { label: 'SQL Views', value: 'Top Skills · City · Saturation' },
    ],
    githubPlaceholderNote:
      'Placeholder: Push C:\\Users\\HP\\Desktop\\skillradar-india to GitHub and add the repository URL in src/data/projects.ts.',
    screenshots: [
      {
        title: 'dbt Lineage & Model Execution Output',
        caption: 'Placeholder: Add screenshot of dbt run/test output or PostgreSQL mart query tables.',
        suggestedPath: 'public/screenshots/skill-radar/dbt-lineage.png',
      },
      {
        title: 'Skill Saturation & City Hiring Analysis',
        caption: 'Placeholder: Add screenshot or chart export of city hiring share and saturation index.',
        suggestedPath: 'public/screenshots/skill-radar/saturation-analysis.png',
      },
    ],
  },
  {
    slug: 'cdac-hub',
    title: 'CDAC Hub',
    subtitle: 'Backend Engineering for Student Project Repository & Review Platform',
    categoryGroup: 'Backend & Software Development',
    categoryBadge: 'Full Stack / Backend Engineering',
    domain: 'backend',
    featured: false,
    highlightStat: '5 JUnit/Mockito Tests · @Async JavaMailSender',
    shortDescription:
      'A collaborative student project repository platform built with Spring Boot, MySQL, and React where my primary contributions focused on backend testing, asynchronous HTML email notifications, and transactional submission workflows.',
    problemStatement:
      'Academic cohorts need a centralized, reviewed repository where students can upload project artifacts safely, faculty reviewers receive automated notifications, and only vetted projects appear publicly—without slow SMTP calls blocking API responses.',
    solution:
      'Contributed to the Spring Boot + MySQL backend implementing disk-first file validation and transactional persistence, a bounded asynchronous email notification service using JavaMailSender and MimeMessageHelper, and a 5-case JUnit 5 + Mockito unit test suite for ProjectService.',
    roleSummary: 'Backend Contributor (Testing, Async Email & Persistence)',
    techStack: [
      'Java 17',
      'Spring Boot',
      'MySQL 8',
      'Spring Data JPA',
      'Spring Security (OAuth2 + JWT)',
      'JavaMailSender',
      'MimeMessageHelper',
      'JUnit 5',
      'Mockito',
      'React (Companion UI)',
    ],
    contributions: [
      'Authored ProjectServiceTest with 5 JUnit 5 + Mockito unit tests verifying successful project submission, disallowed file extension rejection (.exe), disk-write failure rollback, successful deletion, and missing-project exception handling.',
      'Worked on asynchronous email notifications in EmailService using JavaMailSender and MimeMessageHelper (UTF-8 HTML templates) annotated with @Async("emailTaskExecutor").',
      'Configured/utilized a bounded ThreadPoolTaskExecutor (corePoolSize=2, maxPoolSize=5, queueCapacity=50) in AsyncConfig so background email delivery never stalls submission or review HTTP responses.',
      'Implemented backend service & persistence flows in ProjectService including extension whitelisting, team-member/guide CC deduplication, specialization-based reviewer routing with admin fallback, and transactional rollback safety.',
    ],
    implementationDetails: [
      '5 Unit Tests in ProjectServiceTest: (1) testSubmitProject_Success, (2) testSubmitProject_ThrowsException_OnInvalidExtension, (3) testSubmitProject_TransactionRollback_OnDiskWriteFailure, (4) testDeleteProject_Success, and (5) testDeleteProject_ThrowsException_ProjectNotFound.',
      'Async Email Lifecycle: Sends HTML notifications on submission receipt (sendSubmissionReceivedEmail), reviewer alert (notifyReviewersOfNewSubmission), and approval/rejection decision (sendReviewDecisionEmail) with safe HTML escaping and error logging.',
      'Role & Review Workflow: Collaborative team platform supporting STUDENT, REVIEWER, and ADMIN roles with Google OAuth2 + JWT authentication and PENDING → APPROVED / REJECTED project states.',
      'Role Transparency: Frontend UI (React/Vite/Tailwind) was built collaboratively; my primary engineering focus and verified commit history center on backend unit testing and backend service workflows.',
    ],
    challenges: [
      {
        challenge:
          'Preventing orphaned database records if multipart file storage fails mid-submission, and ensuring invalid executable uploads are blocked early.',
        solution:
          'Enforced extension whitelisting and disk writes prior to JPA repository saves inside @Transactional, verified via a dedicated @TempDir test simulating a path collision IOException.',
      },
      {
        challenge:
          'Avoiding synchronous SMTP latency and duplicate email recipients when notifying submitters, guides, and team members.',
        solution:
          'Offloaded MimeMessageHelper dispatching to a bounded @Async executor pool, isolated SMTP failures with structured logging, and deduplicated guide/team emails against the submitter address.',
      },
    ],
    architectureTitle: 'CDAC Hub Backend Submission & Async Notification Flow',
    architectureSubtitle:
      'Transactional persistence + isolated background mail thread pool + Mockito unit verification.',
    architectureNodes: [
      {
        label: 'ProjectController',
        sublabel: 'Multipart REST Endpoint',
        detail: 'Receives project metadata, team DTOs, and documentation files under JWT auth.',
        tone: 'indigo',
      },
      {
        label: 'ProjectService (@Transactional)',
        sublabel: 'Validate & Persist',
        detail: 'Whitelists file extensions, writes to disk first, then saves Project & File rows.',
        tone: 'zinc',
      },
      {
        label: 'AsyncConfig Executor',
        sublabel: 'Pool: 2 Core / 5 Max / 50 Q',
        detail: 'Non-blocking @Async("emailTaskExecutor") decouples HTTP response from SMTP.',
        tone: 'amber',
      },
      {
        label: 'EmailService (JavaMailSender)',
        sublabel: 'MimeMessageHelper HTML',
        detail: 'Sends student receipts, reviewer alerts, and deduplicated CC decision emails.',
        tone: 'emerald',
      },
    ],
    codeArtifacts: [
      {
        title: 'ProjectServiceTest.java — 5 JUnit 5 & Mockito Tests',
        language: 'java',
        description:
          'Verifies submission happy path, .exe extension rejection, disk IOException rollback, deletion, and not-found handling.',
        snippet: `@ExtendWith(MockitoExtension.class)
class ProjectServiceTest {
    @Mock private ProjectRepository projectRepository;
    @Mock private ProjectFileRepository projectFileRepository;
    @Mock private UserRepository userRepository;
    @Mock private TeamMemberRepository teamMemberRepository;
    @Mock private EmailService emailService;
    @InjectMocks private ProjectService projectService;
    @TempDir Path tempDir;

    // 1. testSubmitProject_Success()
    // 2. testSubmitProject_ThrowsException_OnInvalidExtension() -> "File type .exe is not allowed"
    // 3. testSubmitProject_TransactionRollback_OnDiskWriteFailure() -> verifies never() on saves
    // 4. testDeleteProject_Success()
    // 5. testDeleteProject_ThrowsException_ProjectNotFound() -> "Project not found"
}`,
      },
      {
        title: 'EmailService.java — Async MimeMessageHelper Dispatch',
        language: 'java',
        description:
          'HTML notification helper running asynchronously on the bounded emailTaskExecutor pool.',
        snippet: `@Async("emailTaskExecutor")
public void sendSubmissionReceivedEmail(Project project) {
    String subject = "CDACHub — We received your project: " + escapeHtml(project.getTitle());
    // Builds escaped HTML body with project title & category
    sendHtmlEmail(project.getSubmitterEmail(), null, subject, body);
}

private void sendHtmlEmail(String to, List<String> cc, String subject, String htmlBody) {
    MimeMessage message = mailSender.createMimeMessage();
    MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
    helper.setFrom(fromAddress);
    helper.setTo(to);
    if (cc != null && !cc.isEmpty()) helper.setCc(cc.toArray(new String[0]));
    helper.setSubject(subject);
    helper.setText(htmlBody, true);
    mailSender.send(message);
}`,
      },
    ],
    metricsSummary: [
      { label: 'Unit Tests', value: '5 Tests (JUnit 5 + Mockito)' },
      { label: 'Async Pool', value: '2 Core · 5 Max · 50 Queue' },
      { label: 'Mail Stack', value: 'JavaMailSender + MimeHelper' },
      { label: 'Primary Role', value: 'Backend Engineering' },
    ],
    githubUrl: 'https://github.com/AdityaBarakoti1998/aditya-cdac-hub-backend',
    githubSecondaryUrl: 'https://github.com/AdityaBarakoti1998/AdityaBarakoti1998-aditya-cdac-hub-frontend',
    githubSecondaryLabel: 'Frontend Companion Repo',
    screenshots: [
      {
        title: 'JUnit 5 Test Execution & Coverage',
        caption: 'Placeholder: Add screenshot of IntelliJ / Maven Surefire showing all 5 ProjectServiceTest cases passing.',
        suggestedPath: 'public/screenshots/cdac-hub/junit-tests.png',
      },
      {
        title: 'CDAC Hub Review & Email Flow',
        caption: 'Placeholder: Add screenshot of submitted project approval status or email notification preview.',
        suggestedPath: 'public/screenshots/cdac-hub/review-flow.png',
      },
    ],
  },
];

export function getProjectBySlug(slug: string): ProjectItem | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}
