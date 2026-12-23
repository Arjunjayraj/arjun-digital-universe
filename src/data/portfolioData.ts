export type IslandId =
  | 'home'
  | 'garden'
  | 'gallery'
  | 'achievements'
  | 'library'
  | 'contact';

export type AppView = 'sanctuary' | 'world' | 'gallery' | 'contact';

export type TimeOfDay = 'day' | 'sunset' | 'night';

export const SOCIAL_LINKS = {
  github: 'https://github.com/Arjunjayraj',
  linkedin: 'https://www.linkedin.com/in/arjun-jayraj-cloud',
  instagram: 'https://instagram.com/arjun_jayraj67',
  email: 'arjunarkmma@gmail.com',
  phone: '+91 9035299301',
  phoneHref: 'tel:+919035299301',
  location: 'Bengaluru, India',
} as const;

export interface IslandMeta {
  id: IslandId;
  number: string;
  name: string;
  shortName: string;
  subtitle: string;
  icon: string;
  accentClass: string;
  position: [number, number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  summary: string;
}

export type ProjectModelType =
  | 'neural'
  | 'commerce'
  | 'shelf'
  | 'sanctuary'
  | 'database'
  | 'cloud'
  | 'analytics'
  | 'mobile';

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  filterGroup: 'Cloud & AI' | 'Web & UI/UX';
  featured: boolean;
  status: 'Live' | 'Hackathon' | 'Open Source' | 'Architecture';
  modelType: ProjectModelType;
  liveUrl?: string;
  repoUrl?: string;
  stack: string[];
  description: string;
  architecture: string;
  highlights: string[];
}

export interface SkillOrbitItem {
  name: string;
  category: string;
  proficiency: number;
  description: string;
  tools: string[];
  relatedProjectIds: string[];
}

export interface CredentialItem {
  title: string;
  tag: string;
  period?: string;
  description: string;
  quote?: string;
}

export const ARTWORK = {
  heroCastle: '/src/assets/images/hero_castle_world_1795581399196.jpg',
  islandsPanorama: '/src/assets/images/islands_panorama_1795581399703.jpg',
  homeVista: '/src/assets/images/island_home_vista_1795581400360.jpg',
  knowledgeGarden: '/src/assets/images/island_knowledge_garden_1795581400205.jpg',
  projectGallery: '/src/assets/images/island_project_gallery_1795581400257.jpg',
  hallAchievements: '/src/assets/images/island_hall_achievements_1795581401367.jpg',
  library: '/src/assets/images/island_library_1795581401965.jpg',
  contactPortal: '/src/assets/images/island_contact_portal_1795581402007.jpg',
} as const;

export const ISLANDS: IslandMeta[] = [
  {
    id: 'home',
    number: '01',
    name: 'The Home',
    shortName: 'The Home',
    subtitle: 'Central Sanctuary & Profile',
    icon: 'castle',
    accentClass: 'bg-primary-container text-on-primary-container',
    position: [0, 2.6, -2.5],
    cameraPos: [3.2, 7.4, 13.4],
    cameraTarget: [0, 5.1, -2.4],
    summary:
      'A central ivory sanctuary suspended above the clouds—home to Arjun Jayraj’s journey as a Cloud Computing Student, Web Developer, and Aspiring DevOps Engineer.',
  },
  {
    id: 'garden',
    number: '02',
    name: 'The Knowledge Garden',
    shortName: 'Knowledge Garden',
    subtitle: 'Floating Skills & Cloud Craft',
    icon: 'eco',
    accentClass: 'bg-secondary-container text-on-secondary-container',
    position: [12.5, 1.4, -3.5],
    cameraPos: [12.5, 6.0, 8.0],
    cameraTarget: [12.5, 2.5, -3.5],
    summary:
      'A living sky terrace where core cloud, DevOps, and software engineering disciplines orbit like luminous crystals. Click any crystal to inspect its craft.',
  },
  {
    id: 'gallery',
    number: '03',
    name: 'The Project Gallery',
    shortName: 'Project Gallery',
    subtitle: 'Glass Museum of Creations',
    icon: 'museum',
    accentClass: 'bg-powder-blue text-on-surface',
    position: [-12.5, 2.2, -5.0],
    cameraPos: [-12.5, 6.8, 6.8],
    cameraTarget: [-12.5, 3.4, -5.0],
    summary:
      'A translucent crystal pavilion housing holographic showcases of CareerPilot AI, FindKart, ShelfSync, Aether, and cloud-native web applications.',
  },
  {
    id: 'achievements',
    number: '04',
    name: 'The Hall of Achievements',
    shortName: 'Achievements',
    subtitle: 'NCC, Sports & Credentials',
    icon: 'trophy',
    accentClass: 'bg-dusty-blush text-on-surface',
    position: [8.8, -1.0, 9.5],
    cameraPos: [8.8, 3.4, 20.0],
    cameraTarget: [8.8, 0.6, 9.5],
    summary:
      'A grand colonnade honoring discipline, national-level athletics, NCC leadership, campus recognition, and hackathon building.',
  },
  {
    id: 'library',
    number: '05',
    name: 'The Library',
    shortName: 'The Library',
    subtitle: 'Education & Career Horizon',
    icon: 'menu_book',
    accentClass: 'bg-soft-lavender text-on-surface',
    position: [-8.2, -1.2, 9.2],
    cameraPos: [-8.2, 3.4, 19.6],
    cameraTarget: [-8.2, 0.5, 9.2],
    summary:
      'An elevated architectural rotunda dedicated to continuous learning, cloud systems study, and DevOps engineering aspirations.',
  },
  {
    id: 'contact',
    number: '06',
    name: 'The Contact Portal',
    shortName: 'Contact Portal',
    subtitle: 'Gateway to Collaborate',
    icon: 'auto_awesome',
    accentClass: 'bg-primary-container text-on-primary-container',
    position: [-14.2, 0.4, 2.8],
    cameraPos: [-14.2, 4.6, 13.8],
    cameraTarget: [-14.2, 1.6, 2.8],
    summary:
      'A luminous champagne-gold archway opening direct channels to collaborate on cloud, DevOps, AI, and web projects.',
  },
];

export const OVERVIEW_CAMERA = {
  pos: [0, 11.2, 36.5] as [number, number, number],
  target: [0, 2.0, 0.5] as [number, number, number],
};

export const INTRO_CAMERA = {
  pos: [0, 8.0, 26] as [number, number, number],
  target: [0, 3.2, -1.0] as [number, number, number],
};

export const SKILLS_ORBIT: SkillOrbitItem[] = [
  {
    name: 'AWS',
    category: 'Cloud Platform',
    proficiency: 85,
    description:
      'Provisioning resilient compute, object storage, and least-privilege access policies alongside multi-cloud exploration on Azure and GCP.',
    tools: ['EC2', 'S3', 'IAM', 'VPC', 'Azure', 'GCP'],
    relatedProjectIds: ['cloud-database-hub', 'cloud-migration', 'careerpilot'],
  },
  {
    name: 'Linux',
    category: 'Systems & Shell',
    proficiency: 84,
    description:
      'Comfortable managing Ubuntu environments, system services, permissions, SSH workflows, and automated shell utilities for cloud hosts.',
    tools: ['Ubuntu', 'Bash', 'SSH', 'systemd', 'Permissions'],
    relatedProjectIds: ['cloud-migration', 'cloud-database-hub'],
  },
  {
    name: 'Docker',
    category: 'Containers',
    proficiency: 78,
    description:
      'Packaging web services and APIs into repeatable container images for consistent local development, testing, and CI/CD delivery.',
    tools: ['Docker Engine', 'Compose', 'Multi-stage Builds', 'GitHub Actions'],
    relatedProjectIds: ['shelfsync', 'cloud-migration'],
  },
  {
    name: 'Python',
    category: 'Automation & Data',
    proficiency: 82,
    description:
      'Scripting cloud automation, backend utilities, and structured data workflows using Python, Pandas, and NumPy.',
    tools: ['Python 3', 'Pandas', 'NumPy', 'Automation Scripts'],
    relatedProjectIds: ['careerpilot', 'dashboard-analytics'],
  },
  {
    name: 'Git',
    category: 'Version Control',
    proficiency: 90,
    description:
      'Collaborative branching, pull-request reviews, release tagging, and automated deployment pipelines via GitHub Actions, Vercel, and Netlify.',
    tools: ['Git', 'GitHub', 'GitHub Actions', 'Vercel', 'Netlify'],
    relatedProjectIds: ['aether-universe', 'findcart', 'careerpilot'],
  },
  {
    name: 'Networking',
    category: 'Infrastructure',
    proficiency: 80,
    description:
      'Applying DNS resolution, IPv4 addressing, subnetting, HTTP/TLS security, and routing fundamentals to cloud architectures.',
    tools: ['DNS', 'IP & Subnets', 'TCP/IP', 'HTTPS/TLS', 'Firewalls'],
    relatedProjectIds: ['cloud-migration', 'cloud-database-hub'],
  },
  {
    name: 'SQL',
    category: 'Databases',
    proficiency: 83,
    description:
      'Modeling relational schemas and integrating cloud-hosted data stores across MySQL, MongoDB, Firebase, and Supabase.',
    tools: ['MySQL', 'SQL', 'MongoDB', 'Supabase', 'Firebase'],
    relatedProjectIds: ['cloud-database-hub', 'dashboard-analytics', 'shelfsync'],
  },
  {
    name: 'Cloud Computing',
    category: 'Architecture',
    proficiency: 88,
    description:
      'Combining full-stack React/TypeScript web craft with cloud hosting, AI APIs, and modern DevOps practices to ship end-to-end products.',
    tools: ['React', 'TypeScript', 'Next.js', 'Node.js', 'Three.js'],
    relatedProjectIds: ['aether-universe', 'careerpilot', 'findcart', 'shelfsync'],
  },
];

export const TECH_STACK_LIST = [
  'AWS (EC2, S3, IAM)',
  'Linux / Ubuntu',
  'Docker & GitHub Actions',
  'Python (Pandas, NumPy)',
  'TypeScript / JavaScript',
  'React / Next.js / Three.js',
  'Git / GitHub',
  'Networking (DNS, IP, Subnet)',
  'MySQL / MongoDB / Supabase',
];

export const EXPERTISE_BARS = [
  { label: 'HTML / CSS / Tailwind', pct: 95 },
  { label: 'JavaScript / TypeScript', pct: 90 },
  { label: 'React / Next.js', pct: 88 },
  { label: 'AWS / Cloud Platforms', pct: 85 },
  { label: 'UI / UX & 3D Web', pct: 84 },
  { label: 'DevOps / Docker / CI/CD', pct: 78 },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'careerpilot',
    title: 'CareerPilot AI',
    category: 'AI & Cloud Architecture',
    filterGroup: 'Cloud & AI',
    featured: true,
    status: 'Open Source',
    modelType: 'neural',
    repoUrl: 'https://github.com/Arjunjayraj/CareerPilot-AI',
    stack: ['JavaScript', 'Node.js', 'AI APIs', 'Cloud'],
    description:
      'AI-powered career assistant providing personalized tech guidance, skill-gap assessments, and structured learning roadmaps.',
    architecture:
      'Built with a modular web frontend, Node.js orchestration layer, and prompt-driven AI endpoints designed for fast, contextual career recommendations.',
    highlights: [
      'AI-assisted skill gap mapping and role recommendations',
      'Personalized step-by-step learning roadmaps for tech roles',
      'Responsive, distraction-free editorial interface',
    ],
  },
  {
    id: 'findcart',
    title: 'FindKart (Build Bengaluru 2.0)',
    category: 'Smart Commerce Web App',
    filterGroup: 'Web & UI/UX',
    featured: true,
    status: 'Live',
    modelType: 'commerce',
    liveUrl: 'https://findkart-hackahon.netlify.app/',
    repoUrl: 'https://github.com/Arjunjayraj/findkart-hackathon',
    stack: ['TypeScript', 'React', 'Tailwind CSS', 'Netlify'],
    description:
      'High-impact hackathon commerce platform built during Build Bengaluru 2.0—featuring curated daily deals, fast discovery, and seamless checkout flows.',
    architecture:
      'TypeScript & React single-page application deployed on Netlify with saved addresses, order management, persistent cart state, and clean responsive UX.',
    highlights: [
      'Built and shipped during Build Bengaluru 2.0 hackathon',
      'Verified product catalog with Cash on Delivery support',
      'Fast responsive cart, saved addresses, and smooth discovery',
    ],
  },
  {
    id: 'shelfsync',
    title: 'ShelfSync (Hackathon)',
    category: 'Smart Inventory & Cloud Sync',
    filterGroup: 'Cloud & AI',
    featured: true,
    status: 'Hackathon',
    modelType: 'shelf',
    stack: ['React', 'Node.js', 'Cloud Sync', 'REST APIs'],
    description:
      'Real-time inventory and retail shelf-tracking prototype designed under hackathon constraints to reduce stockouts and keep store teams synchronized.',
    architecture:
      'Event-driven dashboard backed by structured REST sync endpoints, surfacing live shelf status indicators, low-stock alerts, and quick restock actions.',
    highlights: [
      'Instant shelf-health overview with low-stock threshold alerts',
      'Fast barcode/SKU search tuned for store-floor responsiveness',
      'Cloud-synced state keeping staff and managers aligned',
    ],
  },
  {
    id: 'aether-universe',
    title: 'Aether — Digital Universe',
    category: 'Interactive 3D Portfolio',
    filterGroup: 'Web & UI/UX',
    featured: true,
    status: 'Live',
    modelType: 'sanctuary',
    liveUrl: 'https://jayraj-folio-spark.lovable.app/',
    repoUrl: 'https://github.com/Arjunjayraj/arjun-digital-universe',
    stack: ['React', 'Three.js', 'TypeScript', 'Tailwind CSS'],
    description:
      'Immersive 3D floating-island portfolio sanctuary showcasing Arjun’s cloud, DevOps, and web craft with Day/Sunset/Night skies, spatial audio, and an interactive guide.',
    architecture:
      'Custom procedural Three.js archipelago with cel-shaded shaders, animated waterfalls, orbiting skill crystals, hash routing, and zero-asset Web Audio synthesis.',
    highlights: [
      'Six clickable floating islands with dynamic sky cycle & auto-tour',
      'Procedural Web Audio wind/pad soundscape & interactive chimes',
      'Built-in Aether Guide assistant, ⌘K palette, and printable CV',
    ],
  },
  {
    id: 'cloud-database-hub',
    title: 'Cloud & Database Hub',
    category: 'Cloud Hosting & Data',
    filterGroup: 'Cloud & AI',
    featured: false,
    status: 'Open Source',
    modelType: 'database',
    repoUrl: 'https://github.com/Arjunjayraj/my-first-cloud-project',
    stack: ['HTML5', 'Cloud Hosting', 'SQL', 'Database Pipelines'],
    description:
      'Foundational full-stack cloud project integrating structured database pipelines with modern cloud hosting and deployment best practices.',
    architecture:
      'Clean web frontend wired to cloud-hosted database tables, documenting environment setup, schema design, and reliable deployment workflows.',
    highlights: [
      'End-to-end cloud hosting and relational data integration',
      'Hands-on foundation in deployment configuration & security basics',
    ],
  },
  {
    id: 'cloud-migration',
    title: 'Cloud Infrastructure Blueprint',
    category: 'Cloud Solutions',
    filterGroup: 'Cloud & AI',
    featured: false,
    status: 'Architecture',
    modelType: 'cloud',
    stack: ['AWS', 'Azure', 'Linux', 'Docker', 'Networking'],
    description:
      'Reference multi-tier infrastructure architecture covering VPC segmentation, containerized workloads, automated backups, and IAM least-privilege policies.',
    architecture:
      'Layered cloud network topology isolating public ingress, application containers, and private data stores with repeatable provisioning guidelines.',
    highlights: [
      'Clear separation of public, compute, and database network tiers',
      'Designed for reliability, cost visibility, and security posture',
    ],
  },
  {
    id: 'dashboard-analytics',
    title: 'Telemetry & Analytics Dashboard',
    category: 'Web App',
    filterGroup: 'Web & UI/UX',
    featured: false,
    status: 'Architecture',
    modelType: 'analytics',
    stack: ['React', 'Next.js', 'SQL', 'Python'],
    description:
      'Interactive telemetry and metrics workspace translating complex operational data into clear, scannable views with tabular numeric precision.',
    architecture:
      'Modular widget grid combining typed data pipelines with calm visual hierarchy and responsive desktop-to-tablet layouts.',
    highlights: [
      'At-a-glance KPI summaries and trend visualizations',
      'Accessible typography and high-contrast status indicators',
    ],
  },
  {
    id: 'mobile-brand',
    title: 'Mobile Design System',
    category: 'UI/UX Design',
    filterGroup: 'Web & UI/UX',
    featured: false,
    status: 'Architecture',
    modelType: 'mobile',
    stack: ['UI/UX Design', 'Figma', 'Design Tokens', 'Prototyping'],
    description:
      'Human-centered mobile interface system and visual identity crafted for accessibility, calm aesthetics, and seamless cross-screen consistency.',
    architecture:
      'Tokenized color, typography, elevation, and spacing scale engineered to translate smoothly from Figma prototypes into React & Tailwind.',
    highlights: [
      'Accessible contrast ratios and ergonomic touch targets',
      'Cohesive component specs bridging design and frontend code',
    ],
  },
];

export const ACHIEVEMENTS_PANEL_LIST = [
  'Two-time National & State MMA Champion',
  'District-level MMA Champion',
  'National-level BJJ Achievement',
  'NCC C Certificate – Grade A',
  'All India Inter-University Nationals',
  'Unstop Campus Champion',
  'Build Bengaluru 2.0 Hackathon Builder',
];

export const ACHIEVEMENTS: CredentialItem[] = [
  {
    title: 'NCC Journey & Grade A',
    tag: 'Leadership & Discipline',
    period: 'C Certificate',
    description:
      'NCC C Certificate (Grade A) training instilling resilience, teamwork, ceremonial discipline, and community leadership.',
  },
  {
    title: 'National & State Athletics',
    tag: 'Combat Sports & Spirit',
    period: 'Multi-Time Champion',
    description:
      'Two-time National & State MMA Champion, District-level MMA Champion, National-level BJJ Achievement, and All India Inter-University Nationals.',
  },
  {
    title: 'Hackathons & Campus Recognition',
    tag: 'Innovation & Community',
    period: 'Build Bengaluru 2.0',
    description:
      'Unstop Campus Champion and hands-on builder in technical hackathons—prototyping cloud-native, commerce, and AI-assisted apps like FindKart and ShelfSync.',
  },
];

export const CREDENTIALS_AND_MILESTONES: CredentialItem[] = [
  {
    title: 'Athlete Mindset in Engineering',
    tag: 'Core Philosophy',
    description:
      'Bringing high focus, consistency, and rapid problem-solving grit from competitive martial arts directly into software delivery and cloud architecture.',
    quote: 'Discipline and consistency conquer what talent alone cannot.',
  },
  {
    title: 'NCC ‘C’ Certificate — Grade A',
    tag: 'Verified Credential',
    description:
      'Awarded Grade A in the National Cadet Corps C Certificate—demonstrating sustained leadership, team coordination, and composure under pressure.',
  },
  {
    title: 'Unstop Campus Champion',
    tag: 'Campus Leadership',
    description:
      'Recognized at Kristu Jayanti University for driving student participation across coding challenges, hackathons, and technical opportunities.',
  },
  {
    title: 'Build Bengaluru 2.0 Hackathon',
    tag: 'Shipping Under Pressure',
    description:
      'Architected and deployed full-stack prototypes including FindKart and ShelfSync—moving rapidly from concept to working cloud-deployed products.',
  },
  {
    title: 'Cloud & DevOps Continuous Track',
    tag: 'Hands-On Labs',
    description:
      'Actively practicing infrastructure and automation across AWS, Azure, Google Cloud, Linux, Docker, Firebase, Supabase, and GitHub Actions.',
  },
];

export const LIBRARY_TOPICS = [
  'Cloud Computing',
  'Programming & TypeScript',
  'Computer Networks',
  'Linux Administration',
  'Database Management',
];

export const CV_DATA = {
  name: 'Arjun Jayraj',
  headline: 'BCA Cloud Computing Student · Cloud & Web Developer · Aspiring DevOps Engineer',
  location: 'Bengaluru, India',
  email: SOCIAL_LINKS.email,
  phone: SOCIAL_LINKS.phone,
  linkedin: SOCIAL_LINKS.linkedin,
  github: SOCIAL_LINKS.github,
  instagram: SOCIAL_LINKS.instagram,
  summary:
    'Cloud Computing undergraduate at Kristu Jayanti University (2025–2028) and National-level MMA Champion applying athlete-level discipline, resilience, and speed to build scalable web applications, AI-assisted tools, and resilient cloud infrastructure.',
  quote: 'Discipline and consistency conquer what talent alone cannot.',
  education: [
    {
      degree: 'Bachelor of Computer Applications (BCA) — Cloud Computing',
      institution: 'Kristu Jayanti University, Bengaluru',
      period: '2025 – 2028',
      focus:
        'Cloud Computing, Computer Networks (DNS/IP/Subnetting), Linux Administration, Database Management Systems, and Modern Software Engineering.',
    },
  ],
  skillGroups: [
    {
      title: 'Cloud & DevOps',
      items: ['AWS (EC2, S3, IAM)', 'Azure', 'Google Cloud', 'Docker', 'GitHub Actions', 'Firebase', 'Vercel', 'Netlify', 'Linux / Ubuntu'],
    },
    {
      title: 'Frontend & Web',
      items: ['TypeScript', 'JavaScript', 'React', 'Next.js', 'Three.js / WebGL', 'Astro', 'Tailwind CSS', 'HTML5 / CSS3'],
    },
    {
      title: 'Backend, Data & Languages',
      items: ['Node.js', 'Python', 'Java', 'C++', 'MySQL / SQL', 'MongoDB', 'Supabase', 'Pandas / NumPy'],
    },
    {
      title: 'Tools & Design',
      items: ['Git & GitHub', 'Figma', 'Canva', 'UI/UX Design Systems', 'REST APIs', 'Networking Fundamentals'],
    },
  ],
  selectedProjects: [
    {
      title: 'Aether — Digital Universe',
      role: 'Creator & 3D Web Developer',
      stack: 'React · Three.js · TypeScript · Tailwind CSS',
      summary: 'Interactive 3D floating-island portfolio with dynamic sky cycle, Web Audio soundscape, auto-tour, and AI-style guide.',
      repoUrl: 'https://github.com/Arjunjayraj/arjun-digital-universe',
      liveUrl: 'https://jayraj-folio-spark.lovable.app/',
    },
    {
      title: 'CareerPilot AI',
      role: 'Full-Stack Developer',
      stack: 'JavaScript · Node.js · AI APIs',
      summary: 'AI-powered career assistant providing skill-gap analysis, tech role guidance, and personalized learning roadmaps.',
      repoUrl: 'https://github.com/Arjunjayraj/CareerPilot-AI',
    },
    {
      title: 'FindKart (Build Bengaluru 2.0)',
      role: 'Frontend & Product Builder',
      stack: 'TypeScript · React · Tailwind CSS · Netlify',
      summary: 'Hackathon e-commerce platform shipped for Build Bengaluru 2.0 with persistent cart, address management, and fast discovery.',
      repoUrl: 'https://github.com/Arjunjayraj/findkart-hackathon',
      liveUrl: 'https://findkart-hackahon.netlify.app/',
    },
    {
      title: 'ShelfSync (Hackathon)',
      role: 'Builder',
      stack: 'React · Node.js · REST APIs · Cloud Sync',
      summary: 'Real-time retail shelf tracking and low-stock alert dashboard prototyped under hackathon constraints.',
    },
    {
      title: 'Cloud & Database Hub',
      role: 'Cloud Developer',
      stack: 'HTML5 · Cloud Hosting · SQL',
      summary: 'Full-stack cloud project integrating relational database pipelines with clean cloud deployment practices.',
      repoUrl: 'https://github.com/Arjunjayraj/my-first-cloud-project',
    },
  ],
  honors: [
    'Two-time National & State MMA Champion',
    'District-level MMA Champion & National-level BJJ Achievement',
    'All India Inter-University Nationals Representative',
    'NCC ‘C’ Certificate — Grade A',
    'Unstop Campus Champion — Kristu Jayanti University',
    'Build Bengaluru 2.0 Hackathon Builder',
  ],
} as const;
