export interface ExperienceEntry {
  role: string;
  company: string;
  period: string;
  location: string;
  highlights: string[];
}

export interface EducationEntry {
  degree: string;
  school: string;
  period: string;
  location: string;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface OtherProjectLink {
  title: string;
  description: string;
  stack: string[];
  url: string;
}

export const PROFILE = {
  name: 'Yahya El Gzouli',
  headline: 'AI (ML / DL / NLP) & Full-Stack / DevOps Engineer',
  location: 'Oujda, Morocco',
  availability: 'Seeking 6-Month PFE Internship (Feb 2027) · Remote / Hybrid',
  email: 'yahyaegz@gmail.com',
  phone: '+212 654 495 827',
  website: 'https://www.yahyaelgzouli.engineer/',
  resumePdfUrl: '/yahya_el_gzouli_cv_en.pdf',
  linkedinUrl: 'https://www.linkedin.com/in/yahya-el-gzouli-99536b331',
  githubUrl: 'https://github.com/yahyaegz',
  summary:
    'Final-year Computer Engineering student at EHEI combining Artificial Intelligence (ML, DL, NLP) with Full-Stack and DevOps engineering. Experienced in distributed architectures (Microservices, Clean Architecture, DDD), measurable performance tuning (-25% SQL latency, +30% execution speed), and CI/CD automation.',
  skillGroups: [
    {
      category: 'AI & Machine Learning',
      items: [
        'PyTorch',
        'Deep Learning & Transformers',
        'NLP & LLMs',
        'Scikit-Learn',
        'TensorFlow / Keras',
        'Feature Engineering',
        'REST Inference Pipelines',
      ],
    },
    {
      category: 'Languages & Frontend',
      items: [
        'Python 3',
        'Java',
        'C# / .NET 8',
        'TypeScript',
        'JavaScript (ES6+)',
        'React 18',
        'Next.js',
        'React Native',
        'Tailwind CSS',
        'HTML5 Canvas',
        'WebAudio API',
        'PHP / C / C++',
      ],
    },
    {
      category: 'Backend & Databases',
      items: [
        'Spring Boot & Security',
        'ASP.NET Core / .NET 8',
        'FastAPI',
        'Node.js & Express',
        'Symfony',
        'PostgreSQL',
        'MySQL',
        'MongoDB',
        'Prisma ORM',
        'Hibernate JPA',
        'EF Core',
      ],
    },
    {
      category: 'DevOps, Cloud & Observability',
      items: [
        'Docker & Compose',
        'Jenkins (8-Stage CI/CD)',
        'GitHub Actions',
        'Ansible',
        'SonarQube',
        'Prometheus',
        'Grafana',
        'NGINX',
        'Linux / Ubuntu',
        'AWS & Azure',
      ],
    },
  ] as SkillGroup[],
  otherProjects: [
    {
      title: 'Cactus Leather London',
      description:
        'Responsive dark-luxury e-commerce store for a Moroccan artisanal leather brand in London, with store architecture and technical SEO.',
      stack: ['Wix', 'E-Commerce', 'SEO', 'UX/UI'],
      url: 'https://www.cactusleatherlondon.com/',
    },
    {
      title: 'Portfolio Website',
      description:
        'Single-page personal engineering portfolio built with React, Vite, Tailwind CSS, and Framer Motion.',
      stack: ['React', 'Vite', 'Tailwind CSS', 'Framer Motion'],
      url: 'https://www.yahyaelgzouli.engineer/',
    },
    {
      title: "Women's Day Tribute",
      description:
        'Interactive animated React celebration page with particle effects and showcases for International Women’s Day.',
      stack: ['React', 'Framer Motion', 'Vite'],
      url: 'https://international-womens-day-chi.vercel.app/',
    },
  ] as OtherProjectLink[],
  experience: [
    {
      role: 'Software Engineering & Project Management Intern',
      company: 'Agence Digitale FCPO',
      period: '06/2026 – Present',
      location: 'Oujda, Morocco',
      highlights: [
        'Architected and deployed modular web/mobile apps with React, Symfony, and React Native following SOLID and Clean Architecture.',
        'Led Agile/Scrum ceremonies, GitFlow code reviews, and automated Dockerized CI/CD pipelines.',
      ],
    },
    {
      role: 'Artificial Intelligence Intern',
      company: 'Code Alpha',
      period: '06/2026 – 07/2026',
      location: 'Remote',
      highlights: [
        'Trained and evaluated Python ML/DL models for analytical stream processing and classification.',
        'Executed feature engineering, hyperparameter tuning, and REST inference pipelines.',
      ],
    },
    {
      role: 'Full-Stack Software Engineer',
      company: 'Cactus Leather London',
      period: '05/2026 – 06/2026',
      location: 'London, UK',
      highlights: [
        'Integrated multi-currency payment gateways (transactional webhooks, server-side validation) and optimized technical SEO / Core Web Vitals.',
      ],
    },
    {
      role: 'Full-Stack Developer Intern',
      company: 'Codveda Technologies',
      period: '03/2026 – 04/2026',
      location: 'India',
      highlights: [
        'Built React 18 interfaces backed by secured Node.js / Express REST APIs and PostgreSQL schemas.',
      ],
    },
    {
      role: 'Freelance Full-Stack Developer',
      company: 'AirBabouche & My Rock Attitude',
      period: '04/2025 – 05/2025',
      location: 'Morocco',
      highlights: [
        'Architected React/Node.js platform (+30% speed via caching), RBAC/JWT auth, and reduced SQL latency by 25%.',
      ],
    },
  ] as ExperienceEntry[],
  education: [
    {
      degree: "Cycle d'Ingénieur, Génie Informatique (Final Year)",
      school: 'EHEI Oujda',
      period: '2023 – Present',
      location: 'Oujda, Morocco',
    },
    {
      degree: 'CPGE, Mathematics & Physics',
      school: 'Lycée Omar Ibn Abdelaziz',
      period: '2020 – 2022',
      location: 'Oujda, Morocco',
    },
  ] as EducationEntry[],
};
