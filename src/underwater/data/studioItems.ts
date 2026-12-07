export type ItemKind = 'project' | 'pill' | 'buoy';

export interface ProjectDetails {
  subtitle: string;
  domain: string;
  summary: string;
  architectureNotes: string[];
  techStack: string[];
  specs: { label: string; value: string }[];
  visualTheme: 'ai-maestro' | 'spotfinder' | 'cliniko' | 'devops' | 'airbabouche';
  liveUrl?: string;
  repoUrl?: string;
  githubRepoName?: string;
}

export interface StudioItemConfig {
  id: string;
  kind: ItemKind;
  title: string;
  subtitle?: string;
  width: number;
  height: number;
  /**
   * Relative density compared to water (water = 1.0).
   * < 1.0 floats; > 1.0 sinks slowly to the seabed.
   */
  buoyancyDensity: number;
  isHeavy?: boolean;
  initialXRatio: number;
  initialYOffset: number;
  initialAngle?: number;
  project?: ProjectDetails;
}

export const STUDIO_ITEMS: StudioItemConfig[] = [
  {
    id: 'ai-maestro',
    kind: 'project',
    title: 'AI Maestro',
    subtitle: 'Neural Symphony Engine',
    width: 226,
    height: 152,
    buoyancyDensity: 0.46,
    initialXRatio: 0.31,
    initialYOffset: -90,
    initialAngle: -0.04,
    project: {
      subtitle: 'Deep Learning Neural Symphony Engine',
      domain: 'Deep Learning / Audio DSP',
      summary:
        'Trained a sequence-to-sequence Transformer model from scratch in PyTorch on the MAESTRO dataset to synthesize polyphonic MIDI arrangements, paired with an async FastAPI backend and a 60 FPS browser synthesizer.',
      architectureNotes: [
        'Built and trained a multi-head attention seq2seq Transformer from scratch in PyTorch on the MAESTRO piano dataset.',
        'Designed an asynchronous FastAPI inference service handling real-time MIDI generation.',
        'Built a 60 FPS spectral visualizer and polyphonic synthesizer with React 18, WebAudio API, and HTML5 Canvas.',
      ],
      techStack: ['Python', 'PyTorch', 'Transformers', 'FastAPI', 'React 18', 'WebAudio', 'HTML5 Canvas'],
      specs: [
        { label: 'Model', value: 'Seq2Seq Transformer' },
        { label: 'Dataset', value: 'MAESTRO MIDI' },
        { label: 'Renderer', value: '60 FPS Canvas + DSP' },
      ],
      visualTheme: 'ai-maestro',
      liveUrl: 'https://vercel-maestro.vercel.app',
      repoUrl: 'https://github.com/yahyaegz/AI-Maestro-advanced',
      githubRepoName: 'ai-maestro-advanced',
    },
  },
  {
    id: 'spotfinder',
    kind: 'project',
    title: 'SpotFinder',
    subtitle: 'Microservices Parking SaaS',
    width: 226,
    height: 152,
    buoyancyDensity: 0.51,
    initialXRatio: 0.46,
    initialYOffset: -145,
    initialAngle: 0.03,
    project: {
      subtitle: 'Microservices Parking Telemetry SaaS',
      domain: 'Distributed Systems / SaaS',
      summary:
        'Microservices telemetry platform combining Node.js and Spring Boot to manage real-time parking reservations and atomic database locks behind a load-balanced NGINX reverse proxy.',
      architectureNotes: [
        'Combined Node.js and Spring Boot services to handle concurrent reservation state transitions and atomic PostgreSQL/Prisma locks.',
        'Containerized the entire stack with Docker Compose behind an NGINX reverse proxy.',
        'Automated build and deployment checks with GitHub Actions CI/CD workflows.',
      ],
      techStack: ['Node.js', 'Spring Boot', 'React 18', 'Prisma', 'PostgreSQL', 'Docker', 'NGINX', 'GitHub Actions'],
      specs: [
        { label: 'Services', value: 'Node.js + Spring Boot' },
        { label: 'Concurrency', value: 'Atomic PG Locks' },
        { label: 'CI/CD', value: 'GitHub Actions' },
      ],
      visualTheme: 'spotfinder',
    },
  },
  {
    id: 'cliniko',
    kind: 'project',
    title: 'Cliniko',
    subtitle: 'Hospital & Medical Platform',
    width: 226,
    height: 152,
    buoyancyDensity: 0.44,
    initialXRatio: 0.61,
    initialYOffset: -100,
    initialAngle: -0.03,
    project: {
      subtitle: 'Hospital & Medical Practice Management',
      domain: 'Clean Architecture / DDD',
      summary:
        'Hospital management system built with Spring Boot / .NET 8 and Next.js, delivering multi-role JWT authentication, practitioner scheduling, and immutable medical audit trails.',
      architectureNotes: [
        'Implemented Clean Architecture and Domain-Driven Design (DDD) across Spring Boot / .NET 8 backend services.',
        'Built multi-role Spring Security / JWT authorization, clinical scheduling boards, and medical audit logging.',
        'Modeled relational clinical entities with Hibernate JPA / EF Core over PostgreSQL.',
      ],
      techStack: [
        'Spring Boot',
        'Spring Security',
        '.NET 8',
        'Next.js',
        'PostgreSQL',
        'Hibernate JPA',
        'EF Core',
        'DDD',
      ],
      specs: [
        { label: 'Architecture', value: 'Clean Arch + DDD' },
        { label: 'Auth', value: 'Multi-Role JWT' },
        { label: 'Persistence', value: 'JPA / EF Core + PG' },
      ],
      visualTheme: 'cliniko',
    },
  },
  {
    id: 'devops-platform',
    kind: 'project',
    title: 'DevOps CI/CD Stack',
    subtitle: '8-Stage Pipeline & Metrics',
    width: 226,
    height: 152,
    buoyancyDensity: 0.49,
    initialXRatio: 0.75,
    initialYOffset: -155,
    initialAngle: 0.04,
    project: {
      subtitle: 'Multi-Stage DevOps CI/CD & Observability Platform',
      domain: 'DevOps / SRE Lab',
      summary:
        '8-stage Jenkins CI/CD pipeline integrating SonarQube Quality Gate, Docker containerization, and Ansible orchestration, monitored in real time with Prometheus and Grafana in a VMware Ubuntu lab.',
      architectureNotes: [
        'Configured an 8-stage Jenkins pipeline gating Docker builds on automated SonarQube code quality checks.',
        'Orchestrated container deployments and NGINX routing with Ansible on Ubuntu Linux.',
        'Instrumented container metrics, system availability, and proactive alerts using Prometheus and Grafana.',
      ],
      techStack: ['Docker', 'Jenkins', 'Ansible', 'SonarQube', 'Prometheus', 'Grafana', 'NGINX', 'Linux'],
      specs: [
        { label: 'Pipeline', value: '8-Stage Jenkins' },
        { label: 'Quality', value: 'SonarQube Gate' },
        { label: 'Monitoring', value: 'Prometheus + Grafana' },
      ],
      visualTheme: 'devops',
      repoUrl: 'https://github.com/yahyaegz/advanced-devops-sonarqube',
      githubRepoName: 'advanced-devops-sonarqube',
    },
  },
  {
    id: 'airbabouche',
    kind: 'project',
    title: 'Air Babouche',
    subtitle: 'Full-Stack E-Commerce',
    width: 226,
    height: 152,
    buoyancyDensity: 0.43,
    initialXRatio: 0.87,
    initialYOffset: -85,
    initialAngle: -0.04,
    project: {
      subtitle: 'Full-Stack E-Commerce Platform',
      domain: 'Production Web / Commerce',
      summary:
        'Production full-stack e-commerce storefront with secure JWT authentication, catalog management, caching optimizations, and integrated checkout built on React, Node.js, Express, and MySQL.',
      architectureNotes: [
        'Built React storefront connected to Express REST APIs with JWT/RBAC authentication and product management.',
        'Introduced server-side caching (+30% execution speed) and tuned relational SQL queries (-25% latency).',
        'Shipped live in production at airbabouche.com.',
      ],
      techStack: ['React', 'Node.js', 'Express.js', 'MySQL', 'JWT Auth', 'REST APIs'],
      specs: [
        { label: 'Speed', value: '+30% via Caching' },
        { label: 'Database', value: 'MySQL (-25% Latency)' },
        { label: 'Status', value: 'Live Production' },
      ],
      visualTheme: 'airbabouche',
      liveUrl: 'https://www.airbabouche.com/',
    },
  },
  // Buoyant application-layer skill pills (from yahyaelgzouli.engineer #skills)
  {
    id: 'pill-react',
    kind: 'pill',
    title: 'React 18 / Next.js',
    width: 152,
    height: 36,
    buoyancyDensity: 0.4,
    initialXRatio: 0.34,
    initialYOffset: -18,
    initialAngle: 0.05,
  },
  {
    id: 'pill-spring',
    kind: 'pill',
    title: 'Spring Boot',
    width: 120,
    height: 36,
    buoyancyDensity: 0.42,
    initialXRatio: 0.46,
    initialYOffset: -30,
    initialAngle: -0.05,
  },
  {
    id: 'pill-fastapi',
    kind: 'pill',
    title: 'FastAPI / Python',
    width: 144,
    height: 36,
    buoyancyDensity: 0.39,
    initialXRatio: 0.57,
    initialYOffset: -20,
    initialAngle: 0.04,
  },
  {
    id: 'pill-dotnet',
    kind: 'pill',
    title: '.NET 8 / C#',
    width: 118,
    height: 36,
    buoyancyDensity: 0.45,
    initialXRatio: 0.69,
    initialYOffset: -32,
    initialAngle: -0.06,
  },
  {
    id: 'pill-ts',
    kind: 'pill',
    title: 'TypeScript',
    width: 112,
    height: 36,
    buoyancyDensity: 0.37,
    initialXRatio: 0.79,
    initialYOffset: -18,
    initialAngle: 0.04,
  },
  // Heavy infrastructure & deep-learning engine pills (sink slowly to seabed)
  {
    id: 'pill-heavy-pytorch',
    kind: 'pill',
    title: 'PyTorch / LLMs',
    width: 148,
    height: 38,
    buoyancyDensity: 1.18,
    isHeavy: true,
    initialXRatio: 0.38,
    initialYOffset: -6,
    initialAngle: -0.04,
  },
  {
    id: 'pill-heavy-docker',
    kind: 'pill',
    title: 'Docker / Jenkins',
    width: 158,
    height: 38,
    buoyancyDensity: 1.24,
    isHeavy: true,
    initialXRatio: 0.56,
    initialYOffset: -10,
    initialAngle: 0.05,
  },
  {
    id: 'pill-heavy-pg',
    kind: 'pill',
    title: 'PostgreSQL / MySQL',
    width: 168,
    height: 38,
    buoyancyDensity: 1.2,
    isHeavy: true,
    initialXRatio: 0.74,
    initialYOffset: -8,
    initialAngle: -0.03,
  },
  // Ultra-buoyant Contact Buoy
  {
    id: 'contact-buoy',
    kind: 'buoy',
    title: 'Contact',
    width: 96,
    height: 96,
    buoyancyDensity: 0.3,
    initialXRatio: 0.92,
    initialYOffset: -140,
    initialAngle: 0.02,
  },
];
