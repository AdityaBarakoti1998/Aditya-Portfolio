export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  year: string;
  highlights: string[];
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  period: string;
  highlights: string[];
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  status: 'verified' | 'placeholder';
  note: string;
  certificateUrl?: string;
}

export interface ProfileData {
  name: string;
  shortName: string;
  positioning: string;
  availabilityBadge: string;
  location: string;
  hero: {
    heading: string;
    tagline: string;
    supportingText: string;
  };
  about: {
    headline: string;
    paragraphs: string[];
    targetRoles: string[];
  };
  contact: {
    email: string;
    emailNote: string;
    githubUrl: string;
    githubHandle: string;
    linkedinUrl: string;
    linkedinIsPlaceholder: boolean;
    linkedinPlaceholderLabel: string;
    resumePath: string;
    resumeIsPlaceholder: boolean;
  };
  education: EducationItem[];
  experience: ExperienceItem[];
  certifications: CertificationItem[];
}

export const PROFILE: ProfileData = {
  name: 'Aditya Barakoti',
  shortName: 'AB',
  positioning: 'Aspiring Software Developer | Backend Developer | Data Analyst',
  availabilityBadge: 'Open to Entry-Level Software & Data Roles',
  location: 'India',
  hero: {
    heading: "Hi, I'm Aditya Barakoti.",
    tagline:
      'Building Practical Solutions Through Software Development & Data Analytics.',
    supportingText:
      'An aspiring IT professional with a background in Mechanical Engineering and advanced computing training from CDAC, passionate about backend engineering, databases, and data-driven problem-solving.',
  },
  about: {
    headline:
      'Engineering mindset, structured problem-solving, and practical computing training.',
    paragraphs: [
      'I hold a B.Tech in Mechanical Engineering from UPES Dehradun (2020) and gained industry exposure as a Mechanical Graduate Trainee at RS Infra Projects (2023–2024). That foundation trained me to think in terms of systems, constraints, reliability, and root-cause analysis.',
      'To formalize my transition into software and data engineering, I completed the PGCP-AC (Post Graduate Certificate Programme in Advanced Computing) at CDAC Hyderabad (2026). Through hands-on projects, I built production-style Java/Spring Boot REST APIs, database schemas with concurrency protections, automated JUnit/Mockito test suites, and end-to-end SQL, Python, dbt, and Power BI analytics pipelines.',
      'I enjoy solving concrete technical problems—whether preventing race conditions during concurrent slot bookings or transforming raw market and hiring datasets into decision-ready insights.',
    ],
    targetRoles: [
      'Java Backend Development',
      'Software Development',
      'SQL / MIS / Data Analytics',
      'Business Intelligence',
      'Technical Support & IT Operations',
    ],
  },
  contact: {
    email: 'adityabarakoti1998@gmail.com',
    emailNote: 'Verified from local Git config — update if you prefer a different contact address.',
    githubUrl: 'https://github.com/AdityaBarakoti1998',
    githubHandle: 'AdityaBarakoti1998',
    linkedinUrl: 'https://www.linkedin.com/in/your-linkedin-profile',
    linkedinIsPlaceholder: true,
    linkedinPlaceholderLabel: 'LinkedIn URL Placeholder — add your profile URL in src/data/profile.ts',
    resumePath: '/Aditya_Barakoti_Resume.pdf',
    resumeIsPlaceholder: true,
  },
  education: [
    {
      id: 'cdac',
      degree: 'PGCP-AC (Advanced Computing)',
      institution: 'CDAC Hyderabad',
      year: '2026',
      highlights: [
        'Intensive postgraduate training in Core Java, Spring Boot, MySQL, Web Technologies, and Software Engineering.',
        'Applied backend architecture, unit/integration testing, and database modeling across capstone projects.',
      ],
    },
    {
      id: 'btech',
      degree: 'B.Tech — Mechanical Engineering',
      institution: 'UPES Dehradun',
      year: '2020',
      highlights: [
        'Four-year undergraduate engineering degree building analytical rigor, quantitative modeling, and systems thinking.',
      ],
    },
  ],
  experience: [
    {
      id: 'rs-infra',
      company: 'RS Infra Projects',
      role: 'Mechanical Graduate Trainee',
      period: '2023–2024',
      highlights: [
        'Collaborated with engineering and operations teams on structured technical documentation and execution workflows.',
        'Applied systematic troubleshooting, quality checks, and timeline coordination in an industrial project environment.',
      ],
    },
  ],
  certifications: [
    {
      id: 'cert-cdac',
      title: 'CDAC Advanced Computing Qualification (PGCP-AC)',
      issuer: 'CDAC Hyderabad · 2026',
      status: 'verified',
      note: 'Postgraduate computing qualification covering Java, Spring Boot, databases, and full-stack fundamentals.',
    },
    {
      id: 'cert-sql',
      title: 'SQL Certification',
      issuer: 'Issuing Organization Placeholder',
      status: 'placeholder',
      note: 'Placeholder: Add certificate provider name, completion date, and credential link or image.',
    },
    {
      id: 'cert-powerbi',
      title: 'Power BI Certification',
      issuer: 'Issuing Organization Placeholder',
      status: 'placeholder',
      note: 'Placeholder: Add certificate provider name, completion date, and credential link or image.',
    },
  ],
};
