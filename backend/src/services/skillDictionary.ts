export interface CanonicalSkillDef {
  canonical: string;
  aliases: string[];
  category: 'language' | 'framework' | 'database' | 'cloud' | 'data' | 'soft' | 'domain';
}

export const SKILL_DICTIONARY: CanonicalSkillDef[] = [
  { canonical: 'JavaScript', aliases: ['js', 'ecmascript', 'es6', 'es2022', 'vanilla js'], category: 'language' },
  { canonical: 'TypeScript', aliases: ['ts'], category: 'language' },
  { canonical: 'Python', aliases: ['py', 'python3'], category: 'language' },
  { canonical: 'Java', aliases: ['java 17', 'java 11', 'core java'], category: 'language' },
  { canonical: 'C#', aliases: ['csharp', 'c sharp', '.net core', 'dotnet'], category: 'language' },
  { canonical: 'C++', aliases: ['cpp'], category: 'language' },
  { canonical: 'Go', aliases: ['golang'], category: 'language' },
  { canonical: 'Rust', aliases: ['rustlang'], category: 'language' },
  { canonical: 'PHP', aliases: ['php8', 'laravel'], category: 'language' },
  { canonical: 'SQL', aliases: ['structured query language', 't-sql', 'pl/sql'], category: 'database' },
  { canonical: 'React', aliases: ['react.js', 'reactjs'], category: 'framework' },
  { canonical: 'Next.js', aliases: ['nextjs', 'next js'], category: 'framework' },
  { canonical: 'Node.js', aliases: ['nodejs', 'node js', 'node'], category: 'framework' },
  { canonical: 'Express', aliases: ['express.js', 'expressjs'], category: 'framework' },
  { canonical: 'Angular', aliases: ['angularjs'], category: 'framework' },
  { canonical: 'Vue.js', aliases: ['vue', 'vuejs'], category: 'framework' },
  { canonical: 'Django', aliases: ['django rest framework', 'drf'], category: 'framework' },
  { canonical: 'FastAPI', aliases: ['fast api'], category: 'framework' },
  { canonical: 'Spring Boot', aliases: ['spring', 'springboot'], category: 'framework' },
  { canonical: 'Tailwind CSS', aliases: ['tailwindcss', 'tailwind'], category: 'framework' },
  { canonical: 'PostgreSQL', aliases: ['postgresql database', 'postgres', 'psql'], category: 'database' },
  { canonical: 'MySQL', aliases: ['mariadb'], category: 'database' },
  { canonical: 'MongoDB', aliases: ['mongo'], category: 'database' },
  { canonical: 'Redis', aliases: ['redis cache'], category: 'database' },
  { canonical: 'Prisma', aliases: ['prisma orm'], category: 'database' },
  { canonical: 'REST API', aliases: ['restful api', 'restful apis', 'rest apis', 'rest'], category: 'framework' },
  { canonical: 'GraphQL', aliases: ['apollo graphql'], category: 'framework' },
  { canonical: 'Docker', aliases: ['docker compose', 'containers'], category: 'cloud' },
  { canonical: 'Kubernetes', aliases: ['k8s'], category: 'cloud' },
  { canonical: 'AWS', aliases: ['amazon web services', 'ec2', 's3', 'lambda'], category: 'cloud' },
  { canonical: 'Google Cloud', aliases: ['gcp'], category: 'cloud' },
  { canonical: 'Azure', aliases: ['microsoft azure'], category: 'cloud' },
  { canonical: 'CI/CD', aliases: ['github actions', 'gitlab ci', 'jenkins'], category: 'cloud' },
  { canonical: 'Git', aliases: ['github', 'gitlab', 'version control'], category: 'cloud' },
  { canonical: 'Linux', aliases: ['ubuntu', 'bash', 'shell scripting'], category: 'cloud' },
  { canonical: 'Machine Learning', aliases: ['ml', 'scikit-learn', 'sklearn'], category: 'data' },
  { canonical: 'Deep Learning', aliases: ['pytorch', 'tensorflow', 'keras'], category: 'data' },
  { canonical: 'Data Analysis', aliases: ['pandas', 'numpy', 'power bi', 'tableau', 'excel'], category: 'data' },
  { canonical: 'NLP', aliases: ['natural language processing', 'llm', 'transformers'], category: 'data' },
  { canonical: 'Automated Testing', aliases: ['jest', 'vitest', 'playwright', 'cypress', 'selenium', 'unit testing', 'qa'], category: 'framework' },
  { canonical: 'Communication', aliases: ['written communication', 'verbal communication', 'presentation'], category: 'soft' },
  { canonical: 'Leadership', aliases: ['team lead', 'mentoring', 'project management'], category: 'soft' },
  { canonical: 'Problem Solving', aliases: ['analytical thinking', 'critical thinking'], category: 'soft' },
  { canonical: 'Agile', aliases: ['scrum', 'kanban', 'jira'], category: 'domain' },
];

const ALIAS_TO_CANONICAL = new Map<string, string>();
for (const def of SKILL_DICTIONARY) {
  ALIAS_TO_CANONICAL.set(def.canonical.toLowerCase(), def.canonical);
  for (const alias of def.aliases) {
    ALIAS_TO_CANONICAL.set(alias.toLowerCase(), def.canonical);
  }
}

export function normalizeSkillName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  const hit = ALIAS_TO_CANONICAL.get(cleaned.toLowerCase());
  return hit ?? cleaned;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractSkillsFromText(text: string): { technical: string[]; soft: string[] } {
  const lower = text.toLowerCase();
  const technical = new Set<string>();
  const soft = new Set<string>();

  for (const def of SKILL_DICTIONARY) {
    const terms = [def.canonical, ...def.aliases];
    const matched = terms.some((term) => {
      const pattern = new RegExp(`(^|[^a-z0-9+#])${escapeRegex(term.toLowerCase())}([^a-z0-9+#]|$)`, 'i');
      return pattern.test(lower);
    });
    if (matched) {
      if (def.category === 'soft') {
        soft.add(def.canonical);
      } else {
        technical.add(def.canonical);
      }
    }
  }

  return {
    technical: Array.from(technical),
    soft: Array.from(soft),
  };
}
