export const profile = {
  monogram: "S.V.K.",
  hero: {
    eyebrow: "B.TECH CSE  ·  SRM UNIVERSITY-AP",
    firstName: "SIDHARTH",
    lastName: "V KURUP",
    fullName: "SIDHARTH V KURUP",
    headline: "Computer Science Engineering Student  |  Young Entrepreneur  |  Innovator",
    tagline: "THINK BEYOND. BUILD WHAT'S NEXT.",
    portraitSrc: "/portrait.png",
    portraitAlt: "Monochrome portrait of Sidharth V Kurup",
  },

  manifesto: {
    quote:
      "I don't want to simply witness the future of technology. I want to be among those who build it.",
    attribution: "— SIDHARTH V KURUP",
    subtext:
      "I am not defined only by what I study today, but also by what I explore, what I build, the ideas I pursue, and the possibilities I intend to create.",
  },

  academic: {
    eyebrow: "01 // ACADEMIC FOUNDATION",
    institution: "SRM University-AP",
    degree: "Bachelor of Technology (B.Tech) — Computer Science and Engineering",
    year: "First Year — Currently Pursuing",
    biography: [
      "Operating at the intersection of Artificial Intelligence, Machine Learning, Cybersecurity, Computer Science, and advanced engineering—building a rigorous technical foundation aimed at real-world systems.",
      "Actively exploring intelligent automation, backend and secure software architecture, embedded systems, and hardware-software integration where computational intelligence meets physical execution.",
      "Driven by curiosity, discipline, and strategic thinking—treating every engineering problem as an opportunity to design durable, high-integrity solutions.",
    ],
    interests: [
      "Artificial Intelligence & ML",
      "Generative AI & Agentic AI",
      "Cybersecurity & InfoSec",
      "AI & Autonomous Agent Security",
      "Software Engineering & Backend",
      "Drone & UAV Engineering",
      "Swarm Intelligence",
      "Defence Technology",
      "Embedded Systems & IoT",
      "Entrepreneurship & Startups",
      "Research & Innovation",
      "Advanced Computing",
    ],
  },

  honours: {
    eyebrow: "02 // HONOURS & CREDENTIALS",
    flagship: {
      watermark: "YIP 6.0",
      badge: "STATE-LEVEL WINNER",
      title: "Young Innovators Programme (YIP 6.0)",
      description:
        "Recognised at the state level for original idea development, creative problem-solving, and technology-driven solutions—anchoring a commitment to turning bold concepts into practical reality.",
    },
    /**
     * HOW TO ADD CREDENTIALS TO THE ARCHIVE:
     * 1. Place your certificate image (JPG, PNG, or WEBP) inside `public/certificates/`.
     *    Example: `public/certificates/yip-6.jpg`
     * 2. Add a new object to the `archive` array below with `image: "/certificates/your-file.jpg"`.
     * 3. Set `image: null` if you want to display an entry with the monochrome archival seal
     *    before uploading a scan.
     */
    archive: [
      {
        id: "yip-6-state-winner",
        title: "Young Innovators Programme (YIP 6.0) — State-Level Winner",
        issuer: "Young Innovators Programme",
        year: "YIP 6.0",
        category: "INNOVATION & IDEATION",
        image: null,
        summary:
          "State-level recognition for original idea development, structured problem-solving, and technology-driven solution design.",
      },
    ],
  },

  domains: {
    eyebrow: "03 // DOMAINS OF INQUIRY",
    subtitle:
      "Languages, architectures, and engineering disciplines actively worked with and explored.",
    categories: [
      {
        index: "01",
        title: "Programming Languages",
        items: [
          "Python",
          "C",
          "C++",
          "Java",
          "JavaScript",
          "SQL",
          "HTML",
          "CSS",
          "Bash / Shell Scripting",
        ],
      },
      {
        index: "02",
        title: "Artificial Intelligence & ML",
        items: [
          "AI",
          "Machine Learning",
          "Deep Learning",
          "Neural Networks",
          "Generative AI",
          "LLMs",
          "AI Agents & Agentic AI",
          "NLP",
          "Computer Vision",
          "Intelligent Automation",
          "AI-Powered App Development",
          "AI Model Integration",
        ],
      },
      {
        index: "03",
        title: "Cybersecurity & InfoSec",
        items: [
          "Cybersecurity Fundamentals",
          "Application Security",
          "Network Security",
          "Web App Security",
          "Ethical Hacking Concepts",
          "Penetration Testing Fundamentals",
          "Secure Software Development",
          "AI Security",
          "AI Agent Security",
          "API Security",
          "AuthN/AuthZ",
          "Security Architecture",
          "Digital Infrastructure Security",
        ],
      },
      {
        index: "04",
        title: "Software Engineering",
        items: [
          "Backend Development",
          "REST APIs",
          "Software Architecture",
          "Database Management",
          "Full-Stack Fundamentals",
          "Systems Programming Fundamentals",
          "Linux Environments",
          "Version Control",
          "Collaborative Development",
        ],
      },
      {
        index: "05",
        title: "Drone, Embedded & Defence Tech",
        items: [
          "UAVs",
          "Drone Technology",
          "Swarm Drone Systems",
          "Autonomous Systems",
          "Defence-Oriented Drone Tech",
          "Embedded Systems",
          "Microcontrollers",
          "IoT",
          "Hardware-Software Integration",
          "Electronics Prototyping",
        ],
      },
      {
        index: "06",
        title: "Tools & Frameworks",
        items: [
          "Git",
          "GitHub",
          "VS Code",
          "Linux",
          "FastAPI",
          "React",
          "Streamlit",
          "Docker",
          "SQLite",
          "Python Ecosystem",
        ],
      },
    ],
  },

  autonomous: {
    eyebrow: "04 // AUTONOMOUS & DEFENCE SYSTEMS",
    subtitle: "Active engineering exploration into intelligent flight, embedded control, and resilient autonomous architectures.",
    cards: [
      {
        code: "SYS // 01",
        title: "Unmanned Aerial Vehicles (UAVs)",
        description:
          "Exploring airframe dynamics, flight-control logic, telemetry pipelines, and mission-oriented UAV engineering.",
      },
      {
        code: "SYS // 02",
        title: "Swarm Drone & Autonomous Systems",
        description:
          "Investigating multi-agent coordination, decentralized decision-making, and autonomous navigation principles.",
      },
      {
        code: "SYS // 03",
        title: "Embedded & Hardware-Software Integration",
        description:
          "Bridging microcontrollers, sensor fusion, IoT telemetry, and low-level firmware with intelligent software stacks.",
      },
      {
        code: "SYS // 04",
        title: "India's Defence Innovation Ecosystem & iDEX Exploration",
        description:
          "Active technical exploration of dual-use autonomous systems, defence-oriented drone concepts, and problem statements within India's defence innovation landscape.",
      },
    ],
  },

  venture: {
    eyebrow: "05 // VENTURE & IDEATION",
    subtitle: "An aspiring young entrepreneur and innovator focused on translating technical insight into durable ventures.",
    pillars: [
      {
        number: "01",
        title: "Original Idea Development",
        description:
          "Formulating first-principles concepts that address structural gaps rather than incremental surface trends.",
      },
      {
        number: "02",
        title: "Identifying Real-World Problems",
        description:
          "Observing operational bottlenecks across digital infrastructure, automation, and physical systems to uncover high-leverage opportunities.",
      },
      {
        number: "03",
        title: "Product Ideation",
        description:
          "Translating technical capabilities in AI, security, and systems engineering into coherent, viable product architectures.",
      },
      {
        number: "04",
        title: "Technology-Driven Entrepreneurship",
        description:
          "Approaching innovation with executive discipline—combining deep engineering curiosity with long-term strategic execution.",
      },
    ],
  },

  pursuit: {
    eyebrow: "06 // DISCIPLINE & PURSUIT",
    featured: [
      {
        id: "chess",
        title: "Chess",
        subtitle: "Strategic Foresight",
        description:
          "Strategic thinking, logical reasoning, decision-making, and tactical planning.",
      },
      {
        id: "badminton",
        title: "Badminton",
        subtitle: "Velocity & Precision",
        description:
          "Speed, agility, competitive spirit, physical discipline, and continuous improvement.",
      },
    ],
    supporting: [
      {
        title: "Outdoor Exploration & Adventure",
        description:
          "Mountaineering, trekking, hiking, mountain exploration, nature trails, adventure travel, and exploring unfamiliar destinations.",
      },
      {
        title: "Technology Exploration",
        description:
          "Tracking frontier advancements in AI, cybersecurity, computer science, and emerging engineering.",
      },
      {
        title: "Fitness & Personal Development",
        description:
          "Physical fitness, discipline, self-improvement, and a balanced high-performance lifestyle.",
      },
    ],
  },

  correspondence: {
    eyebrow: "07 // CORRESPONDENCE",
    display: "LET'S BUILD WHAT'S NEXT.",
    email: "sidharthvkurup@gmail.com",
    links: [
      {
        id: "email",
        label: "Email",
        value: "sidharthvkurup@gmail.com",
        href: "mailto:sidharthvkurup@gmail.com",
        external: false,
      },
      {
        id: "linkedin",
        label: "LinkedIn",
        value: "sidharth-v-kurup",
        href: "https://www.linkedin.com/in/sidharth-v-kurup-317510407/",
        external: true,
      },
      {
        id: "github",
        label: "GitHub",
        value: "sidharthkurup-coder",
        href: "https://github.com/sidharthkurup-coder",
        external: true,
      },
      {
        id: "instagram",
        label: "Instagram",
        value: "@its_.me_sid",
        href: "https://www.instagram.com/its_.me_sid/",
        external: true,
      },
    ],
    footer: "© 2026 Sidharth V Kurup · B.Tech CSE, SRM University-AP",
  },
};
