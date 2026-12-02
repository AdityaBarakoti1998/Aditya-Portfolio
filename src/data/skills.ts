export interface SkillCategory {
  id: string;
  title: string;
  subtitle: string;
  domain: 'backend' | 'analytics' | 'shared';
  skills: string[];
}

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'languages',
    title: 'Programming Languages',
    subtitle: 'Core languages used across backend services and analytical pipelines',
    domain: 'shared',
    skills: ['Java', 'Python', 'SQL', 'JavaScript'],
  },
  {
    id: 'backend',
    title: 'Backend Development',
    subtitle: 'RESTful architecture, persistence, transactional safety, and testing',
    domain: 'backend',
    skills: [
      'Core Java',
      'Spring Boot',
      'JDBC',
      'REST APIs',
      'JUnit',
      'Mockito',
      'JavaMailSender',
    ],
  },
  {
    id: 'databases',
    title: 'Database Technologies',
    subtitle: 'Relational schema design, indexing, locking, and analytical querying',
    domain: 'shared',
    skills: ['MySQL', 'PostgreSQL', 'Database Design', 'SQL Queries'],
  },
  {
    id: 'analytics',
    title: 'Data Analytics & Visualization',
    subtitle: 'BI dashboards, DAX modeling, data transformation, and statistical EDA',
    domain: 'analytics',
    skills: [
      'Power BI',
      'DAX',
      'Power Query',
      'Advanced Excel',
      'Pandas',
      'NumPy',
      'Matplotlib',
      'Seaborn',
      'Tableau',
      'Looker Studio',
    ],
  },
  {
    id: 'web',
    title: 'Web Technologies',
    subtitle: 'Responsive client interfaces and frontend integration',
    domain: 'backend',
    skills: ['HTML5', 'CSS3', 'Bootstrap', 'React'],
  },
  {
    id: 'tools',
    title: 'Tools',
    subtitle: 'Version control, notebooks, and daily development environments',
    domain: 'shared',
    skills: ['Git', 'GitHub', 'Jupyter Notebook', 'VS Code', 'IntelliJ IDEA'],
  },
];
