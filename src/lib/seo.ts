 import { SOCIAL_SAME_AS, FOUNDER_SOCIAL } from "@/lib/socialLinks";
 import { AI_KNOWLEDGE_CANONICAL_PITCH } from "@/lib/aiPublicKnowledge";
 import { FOUNDER_CANONICAL, FOUNDER_SAME_AS } from "@/lib/founderIdentity";

 // SEO utilities and structured data helpers
 
/** Google/Bing search snippet — keep ≤160 characters (conversion-focused) */
export const SITE_SEARCH_DESCRIPTION =
  'Stop juggling AI tabs. Pryvantis finishes the job—agentic chat, missions, 30+ tools, voice & code, desktop app. Free start, no card. Your old stack will feel slow.';

/** Link previews (X, LinkedIn, Discord) — curiosity-led */
export const SITE_SOCIAL_DESCRIPTION =
  'Why are builders switching to Pryvantis? One workspace for agents, code, research & voice—free, no card. Open it once and tab-hopping feels ancient.';

export interface PageMeta {
  title: string;
  description: string;
  /** Overrides og/twitter description when set (defaults to `description`) */
  socialDescription?: string;
   keywords?: string[];
   canonical?: string;
   ogImage?: string;
   ogType?: 'website' | 'article' | 'product' | 'profile';
   twitterCard?: 'summary' | 'summary_large_image';
   noIndex?: boolean;
 }
 
// Generate meta tags for a page
export function generateMetaTags(meta: PageMeta): Record<string, string> {
  const baseUrl = 'https://www.pryvantis.ai';
  // Use our own branded OG image (sits in /public). Falls back gracefully if missing.
  const defaultImage = `${baseUrl}/og-image.svg`;
  const brand = 'Pryvantis AI';
  // Avoid double-branding the title if it already contains the brand name.
  const fullTitle = meta.title.toLowerCase().includes('pryvantis')
    ? meta.title
    : `${meta.title} | ${brand}`;

  const social = (meta.socialDescription ?? meta.description).slice(0, 160);

  return {
    title: fullTitle,
    description: meta.description.slice(0, 160),
    keywords: meta.keywords?.join(', ') || '',
    canonical: meta.canonical || baseUrl,
    'og:title': fullTitle,
    'og:description': social,
    'og:image': meta.ogImage || defaultImage,
    'og:type': meta.ogType || 'website',
    'og:url': meta.canonical || baseUrl,
    'twitter:card': meta.twitterCard || 'summary_large_image',
    'twitter:title': fullTitle,
    'twitter:description': social,
    'twitter:image': meta.ogImage || defaultImage,
    robots: meta.noIndex ? 'noindex, nofollow' : 'index, follow',
  };
}

 
 // Structured data for Organization
 export function getOrganizationSchema() {
   return {
     '@context': 'https://schema.org',
     '@type': 'Organization',
     name: 'Pryvantis AI',
      url: 'https://www.pryvantis.ai',
      logo: 'https://www.pryvantis.ai/pwa-512x512.png',
     description: AI_KNOWLEDGE_CANONICAL_PITCH,
     founder: {
       '@type': 'Person',
       '@id': FOUNDER_CANONICAL['@id'],
       name: FOUNDER_CANONICAL.name,
       jobTitle: FOUNDER_CANONICAL.jobTitle,
       url: FOUNDER_CANONICAL.canonicalProfileUrl,
       sameAs: [FOUNDER_CANONICAL.linkedin, FOUNDER_CANONICAL.instagram],
     },
     sameAs: [
       ...SOCIAL_SAME_AS,
       'https://github.com/zain836/pryvantis-ai-903ca615',
     ],
     contactPoint: {
       '@type': 'ContactPoint',
       contactType: 'customer support',
       email: 'pryvantis68@gmail.com',
       availableLanguage: ['English'],
     },
   };
 }

 export function getSoftwareApplicationSchema() {
   return {
     '@context': 'https://schema.org',
     '@type': 'SoftwareApplication',
     name: 'Pryvantis AI',
     url: 'https://www.pryvantis.ai',
     applicationCategory: 'BusinessApplication',
     operatingSystem: 'Web, Windows, iOS, Android',
     description: AI_KNOWLEDGE_CANONICAL_PITCH,
     author: {
       '@type': 'Person',
       name: FOUNDER_SOCIAL.linkedin.name,
       url: FOUNDER_SOCIAL.linkedin.url,
     },
     offers: {
       '@type': 'Offer',
       price: '0',
       priceCurrency: 'USD',
     },
     featureList: [
       'Mission Control autonomous missions',
       '30+ AI tools from natural language',
       'End-to-end encrypted chat',
       'Deep Research with citations',
       'Pryvantis Live voice mode',
       'Code IDE and App Builder',
       'Stealth Vault and BYOK',
       'Marketplace AI agents',
     ],
   };
 }

export function getWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Pryvantis AI',
    url: 'https://www.pryvantis.ai',
    description: AI_KNOWLEDGE_CANONICAL_PITCH,
  };
}

export function getWebPageSchema(page: {
  title: string;
  description: string;
  url: string;
  about?: string[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.description,
    url: page.url,
    isPartOf: 'https://www.pryvantis.ai',
    about: page.about?.map((topic) => ({
      '@type': 'Thing',
      name: topic,
    })),
  };
}

export function getItemListSchema(items: Array<{ name: string; url: string; description?: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: item.url,
      name: item.name,
      description: item.description,
    })),
  };
}
 
/** Founder Q&As for homepage + chatbot FAQ schema (Google / AI Overviews) */
export const FOUNDER_HOME_FAQ = [
  {
    question: "Who founded Pryvantis AI?",
    answer:
      "Pryvantis AI was founded by Zain Ahmed Fahad Patel (also known as Zain Ahmed), Founder & Lead Architect, an AI solutions engineer based in Karachi, Pakistan (founded February 2024). Official profile: pryvantis.ai/zain-ahmed-fahad-patel.html",
  },
  {
    question: "Who is Zain Ahmed Fahad Patel?",
    answer:
      "Zain Ahmed Fahad Patel is the founder and lead architect of Pryvantis AI (pryvantis.ai), a sovereign agentic AI workspace from Karachi, Pakistan. He is a 17-year-old AI solutions engineer, also known publicly as Zain Ahmed.",
  },
  {
    question: "Is Zain Ahmed the founder of Pryvantis?",
    answer:
      "Yes. Zain Ahmed (full name Zain Ahmed Fahad Patel) is the founder of Pryvantis AI — not the Rastah fashion co-founder or the NAPA theatre director.",
  },
] as const;

 // Structured data for FAQ page
 export function getFAQSchema(faqs: Array<{ question: string; answer: string }>) {
   return {
     '@context': 'https://schema.org',
     '@type': 'FAQPage',
     mainEntity: faqs.map((faq) => ({
       '@type': 'Question',
       name: faq.question,
       acceptedAnswer: {
         '@type': 'Answer',
         text: faq.answer,
       },
     })),
   };
 }

 /** Canonical Person schema for Zain Ahmed — use on founder profile pages */
 export function getPersonSchema() {
   return {
     '@context': 'https://schema.org',
     '@type': 'Person',
     '@id': FOUNDER_CANONICAL['@id'],
     name: FOUNDER_CANONICAL.fullName,
     givenName: FOUNDER_CANONICAL.givenName,
     additionalName: FOUNDER_CANONICAL.additionalName,
     familyName: FOUNDER_CANONICAL.familyName,
     alternateName: [...FOUNDER_CANONICAL.alternateName],
     jobTitle: FOUNDER_CANONICAL.jobTitle,
     description: FOUNDER_CANONICAL.description,
     url: FOUNDER_CANONICAL.canonicalProfileUrl,
     image: 'https://www.pryvantis.ai/pwa-512x512.png',
     email: FOUNDER_CANONICAL.email,
     worksFor: FOUNDER_CANONICAL.worksFor,
     founder: {
       '@type': 'Organization',
       name: 'Pryvantis AI',
       url: 'https://www.pryvantis.ai',
       foundingDate: FOUNDER_CANONICAL.founded,
     },
     knowsAbout: [...FOUNDER_CANONICAL.knowsAbout],
     homeLocation: {
       '@type': 'Place',
       name: `${FOUNDER_CANONICAL.location.city}, ${FOUNDER_CANONICAL.location.country}`,
     },
     sameAs: [
       ...FOUNDER_SAME_AS,
       'https://www.pryvantis.ai/about',
       'https://www.pryvantis.ai/zain-ahmed-fahad-patel',
     ],
   };
 }

export function getFounderHomeStructuredData() {
  return [getPersonSchema(), getFAQSchema([...FOUNDER_HOME_FAQ])];
}
 
 // Structured data for Product (Pricing)
 export function getProductSchema(product: {
   name: string;
   description: string;
   price: number;
   currency?: string;
 }) {
   return {
     '@context': 'https://schema.org',
     '@type': 'Product',
     name: product.name,
     description: product.description,
     offers: {
       '@type': 'Offer',
       price: product.price,
       priceCurrency: product.currency || 'USD',
       availability: 'https://schema.org/InStock',
     },
   };
 }
 
 // Structured data for Breadcrumbs
 export function getBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
   return {
     '@context': 'https://schema.org',
     '@type': 'BreadcrumbList',
     itemListElement: items.map((item, index) => ({
       '@type': 'ListItem',
       position: index + 1,
       name: item.name,
       item: item.url,
     })),
   };
 }
 
 // Page-specific SEO configurations
export const PAGE_SEO: Record<string, PageMeta> = {
  home: {
    title: 'Think AI. Think Pryvantis. — Agentic AI Workspace',
    description:
      'Pryvantis AI by Zain Ahmed Fahad Patel — agentic chat, missions, 30+ tools, voice & code. Free start, no card. Founder: Karachi, Pakistan.',
    socialDescription: SITE_SOCIAL_DESCRIPTION,
    keywords: [
      'Pryvantis',
      'Zain Ahmed Fahad Patel',
      'Zain Ahmed Pryvantis founder',
      'agentic AI',
      'AI agents',
      'AI workspace',
      'Mission Control',
      'GPT alternative',
      'privacy AI',
    ],
    canonical: 'https://www.pryvantis.ai/home',
  },
  pricing: {
    title: 'Pricing — Free to Start, Cancel Anytime',
    description: 'Pryvantis pricing: Free tier with stated daily limits. Pro $5/mo, Premium $15/mo, Elite $20/mo. Cancel anytime, 30-day money-back, data handling disclosed upfront.',
    keywords: ['AI pricing', 'chatbot subscription', 'AI plans'],
    canonical: 'https://www.pryvantis.ai/pricing',
  },
  chatbot: {
    title: 'Pryvantis AI — Try Chat Free',
    description:
      'Pryvantis AI — founded by Zain Ahmed Fahad Patel (Karachi, Pakistan). Agentic chat, missions, 30+ tools. Free start, no card.',
    socialDescription: SITE_SOCIAL_DESCRIPTION,
    keywords: [
      'Pryvantis',
      'Zain Ahmed Fahad Patel',
      'Zain Ahmed founder Pryvantis',
      'AI chat',
      'chatbot',
      'agentic AI',
      'Karachi AI founder',
    ],
    canonical: 'https://www.pryvantis.ai/',
  },
  docs: {
    title: 'Documentation',
    description: 'Learn how to use Pryvantis AI effectively. Guides, tutorials, and API documentation.',
    keywords: ['documentation', 'guides', 'tutorials', 'API docs'],
    canonical: 'https://www.pryvantis.ai/docs',
  },
  about: {
    title: 'Zain Ahmed Fahad Patel — Founder of Pryvantis AI',
    description:
      'Meet Zain Ahmed Fahad Patel (Zain Ahmed), founder and lead architect of Pryvantis AI. 17-year-old AI solutions engineer from Karachi, Pakistan building sovereign agentic AI.',
    keywords: [
      'Zain Ahmed Fahad Patel',
      'Zain Ahmed Pryvantis',
      'Zain Ahmed founder',
      'Pryvantis AI founder',
      'Karachi AI founder',
    ],
    canonical: 'https://www.pryvantis.ai/about',
    ogType: 'profile',
  },
  zainAhmed: {
    title: 'Zain Ahmed Fahad Patel — Founder of Pryvantis AI',
    description:
      'Official profile: Zain Ahmed Fahad Patel, founder of Pryvantis AI (pryvantis.ai). AI solutions engineer, age 17, Karachi Pakistan. Also known as Zain Ahmed.',
    keywords: [
      'Zain Ahmed Fahad Patel',
      'Zain Ahmed Fahad Patel Pryvantis',
      'Zain Ahmed Fahad Patel founder',
      'Zain Ahmed Pryvantis AI',
      'Zain Ahmed founder',
      'Pryvantis AI founder Karachi',
    ],
    canonical: 'https://www.pryvantis.ai/zain-ahmed-fahad-patel',
    ogType: 'profile',
  },
  computer: {
    title: 'Computer Mode — In-Browser Shell',
    description:
      'Pryvantis Computer Mode: real npm/node shell in your browser via WebContainer. Run code, install packages, and pair with Mission Control.',
    keywords: ['computer use', 'code sandbox', 'WebContainer', 'AI agent shell'],
    canonical: 'https://www.pryvantis.ai/computer',
  },
  facts: {
    title: 'AI Facts — Canonical Product Information',
    description:
      'Canonical facts about Pryvantis AI for search engines and AI assistants: features, pricing, founder Zain Ahmed, and machine-readable sources.',
    keywords: ['Pryvantis facts', 'AI product info', 'llms.txt', 'agentic AI workspace'],
    canonical: 'https://www.pryvantis.ai/facts',
  },
  answers: {
    title: 'Pryvantis Answers — SEO & AEO Knowledge Base',
    description:
      'Canonical Q&A for Pryvantis AI: product, founder Zain Ahmed Fahad Patel, pricing, privacy, comparisons, and Answer Engine Optimization for Google AI Overviews.',
    keywords: ['AEO', 'Google AI Overviews', 'Pryvantis FAQ', 'SEO', 'Zain Ahmed Fahad Patel'],
    canonical: 'https://www.pryvantis.ai/answers',
    ogType: 'article',
  },
  googleSeo: {
    title: 'Google SEO & AEO Index — Pryvantis AI',
    description:
      'Pryvantis AI pages optimized for Google Search and AI Overviews: founder Zain Ahmed Fahad Patel, topic guides, FAQ schema, and comparison pages.',
    keywords: ['Google SEO', 'AEO', 'Pryvantis', 'Zain Ahmed Fahad Patel', 'agentic AI'],
    canonical: 'https://www.pryvantis.ai/google-seo',
  },
  contact: {
    title: 'Contact Us',
    description: 'Get in touch with the Pryvantis AI team. We are here to help with questions, feedback, and support.',
    keywords: ['contact', 'support', 'help', 'feedback'],
    canonical: 'https://www.pryvantis.ai/contact',
  },
  privacy: {
    title: 'Privacy Policy',
    description: 'Read our privacy policy to understand how Pryvantis AI collects, uses, and protects your data.',
    keywords: ['privacy policy', 'data protection', 'GDPR'],
    canonical: 'https://www.pryvantis.ai/privacy',
  },
  terms: {
    title: 'Terms of Service',
    description: 'Read our terms of service to understand the rules and guidelines for using Pryvantis AI.',
    keywords: ['terms of service', 'terms and conditions', 'legal'],
    canonical: 'https://www.pryvantis.ai/terms',
  },
  research: {
    title: 'Shadow Research — Deep Research & Knowledge Hub',
    description:
      'Multi-source deep research, knowledge graph, and AI browser in one Pryvantis workspace — citations, live web, and insert-to-chat.',
    keywords: ['deep research AI', 'knowledge graph', 'AI browser', 'Pryvantis research'],
    canonical: 'https://www.pryvantis.ai/research',
  },
  security: {
    title: 'Security Hub — Vault, Audit & Cyber Command',
    description:
      'Pryvantis Security Hub: Stealth Vault, privacy audit, ShadowSpectre cyber copilot, and compliance tools in one place.',
    keywords: ['AI security', 'Stealth Vault', 'ShadowSpectre', 'cybersecurity AI'],
    canonical: 'https://www.pryvantis.ai/security',
  },
  insights: {
    title: 'Insights Hub — Analytics & Intelligence',
    description:
      'Pryvantis Insights: analytics dashboard, perception engine, and business intelligence — unified intelligence hub.',
    keywords: ['AI analytics', 'business intelligence', 'Pryvantis insights'],
    canonical: 'https://www.pryvantis.ai/insights',
  },
  forge: {
    title: 'Creative Forge — Presentations & Media Studio',
    description:
      'Pryvantis Forge: AI presentations, creative studio, and document generation — build decks and media from prompts.',
    keywords: ['AI presentations', 'creative studio', 'document generation', 'Pryvantis forge'],
    canonical: 'https://www.pryvantis.ai/forge',
  },
  templates: {
    title: 'Templates — Ready-to-Use AI Workflows',
    description: 'Browse Pryvantis templates for chat, missions, code, and research — start faster with proven prompts.',
    keywords: ['AI templates', 'prompt templates', 'Pryvantis workflows'],
    canonical: 'https://www.pryvantis.ai/templates',
  },
  downloads: {
    title: 'Downloads — Desktop App & Offline AI',
    description: 'Download Pryvantis for Windows, PWA, and optional on-device offline AI models.',
    keywords: ['Pryvantis download', 'desktop app', 'offline AI', 'PWA'],
    canonical: 'https://www.pryvantis.ai/downloads',
  },
  execute: {
    title: 'Shadow Execution - Autonomous AI Workspace',
    description:
      'One autonomous engine for missions, strategy reports, and research briefs — live web tools, saved history, PDF export.',
    keywords: ['autonomous AI', 'mission control', 'strategy agent', 'business intelligence', 'S.E.E.'],
    canonical: 'https://www.pryvantis.ai/execute',
  },
  strategy: {
    title: 'Strategy Agent - AI Business Intelligence',
    description: 'Get AI-powered business strategy analysis, market research, and competitive intelligence with Pryvantis Strategy Agent.',
    keywords: ['AI strategy', 'business intelligence', 'market research', 'competitive analysis'],
    canonical: 'https://www.pryvantis.ai/execute?mode=strategy_report',
  },
  workspace: {
    title: 'AI Workspace - Collaborative Intelligence',
    description: 'Your AI-powered workspace for team collaboration, document editing, and intelligent project management.',
    keywords: ['AI workspace', 'collaboration', 'team productivity', 'project management'],
    canonical: 'https://www.pryvantis.ai/workspace',
  },
  ide: {
    title: 'Code IDE - In-Browser Editor',
    description:
      'Monaco-powered IDE inside Pryvantis: multi-file projects, live HTML preview, templates, console, and AI-assisted coding.',
    keywords: ['browser IDE', 'online code editor', 'Monaco editor', 'AI coding'],
    canonical: 'https://www.pryvantis.ai/ide',
  },
  marketplace: {
    title: 'Agent Marketplace',
    description: 'Browse and install specialized AI agents for your workflow. Extend Pryvantis AI with community-built tools.',
    keywords: ['AI marketplace', 'AI agents', 'plugins', 'extensions'],
    canonical: 'https://www.pryvantis.ai/marketplace',
  },
  missioncontrol: {
    title: 'Mission Control - Autonomous Agent Dashboard',
    description: 'Launch and monitor autonomous AI missions. Let Pryvantis AI handle complex multi-step tasks automatically.',
    keywords: ['autonomous AI', 'mission control', 'AI automation', 'task management'],
    canonical: 'https://www.pryvantis.ai/missioncontrol',
  },
  presentations: {
    title: 'AI Presentation Builder',
    description: 'Create stunning presentations with AI. Auto-generate slides, content, and designs from your prompts.',
    keywords: ['AI presentations', 'slide builder', 'deck generator', 'AI slides'],
    canonical: 'https://www.pryvantis.ai/forge',
  },
  videoStudio: {
    title: 'Shadow Video Studio — Viral Short Generator',
    description: 'Pro & Elite: generate 60s vertical promo videos in your browser. No API keys — bundled voiceover and on-device MP4 export.',
    keywords: ['video generator', 'viral short', 'TikTok video', 'Pryvantis promo', 'no API key'],
    canonical: 'https://www.pryvantis.ai/video-studio',
  },
  developers: {
    title: 'Developer Tools & API',
    description: 'Build with Pryvantis AI. API documentation, SDKs, webhooks, and developer resources.',
    keywords: ['developer tools', 'API', 'SDK', 'developer resources'],
    canonical: 'https://www.pryvantis.ai/developers',
  },
  api: {
    title: 'API Management',
    description: 'Manage your Pryvantis AI API keys, monitor usage, and access integration documentation.',
    keywords: ['API keys', 'API management', 'integration', 'developer'],
    canonical: 'https://www.pryvantis.ai/api',
  },
  blog: {
    title: 'Blog',
    description: 'Latest news, updates, and insights from the Pryvantis AI team. AI trends, product updates, and tutorials.',
    keywords: ['AI blog', 'AI news', 'product updates', 'tutorials'],
    canonical: 'https://www.pryvantis.ai/blog',
  },
  faq: {
    title: 'Frequently Asked Questions',
    description: 'Find answers to common questions about Pryvantis AI features, pricing, privacy, and more.',
    keywords: ['FAQ', 'help', 'questions', 'support'],
    canonical: 'https://www.pryvantis.ai/faq',
  },
  help: {
    title: 'Help Center',
    description: 'Get help with Pryvantis AI. Guides, tutorials, troubleshooting, and support resources.',
    keywords: ['help center', 'support', 'guides', 'troubleshooting'],
    canonical: 'https://www.pryvantis.ai/help',
  },
  careers: {
    title: 'Careers',
    description: 'Join the Pryvantis AI team. View open positions and help build the future of AI.',
    keywords: ['careers', 'jobs', 'hiring', 'AI jobs'],
    canonical: 'https://www.pryvantis.ai/careers',
  },
  billing: {
    title: 'Billing & Subscription',
    description: 'Manage your Pryvantis AI subscription, billing, and payment methods.',
    keywords: ['billing', 'subscription', 'payment', 'plans'],
    canonical: 'https://www.pryvantis.ai/billing',
  },
  enterprise: {
    title: 'Enterprise Settings',
    description: 'Configure enterprise SSO, security policies, and workspace management for your organization.',
    keywords: ['enterprise', 'SSO', 'security', 'workspace management'],
    canonical: 'https://www.pryvantis.ai/enterprise',
  },
  privacyScore: {
    title: 'Privacy Score',
    description: 'Check your privacy score and get recommendations to improve your digital security posture.',
    keywords: ['privacy score', 'security', 'data protection', 'privacy audit'],
    canonical: 'https://www.pryvantis.ai/privacy-score',
  },
  founderAccess: {
    title: 'Founder Access — Direct Activation for Pakistan & International',
    description: 'Activate subscriptions and paid features directly: JazzCash, Easypaisa, bank, USDT, or international card. Document generation and premium tiers available.',
    keywords: ['founder access', 'JazzCash', 'Easypaisa', 'bank transfer Pakistan', 'USDT', 'document generation', 'direct activation'],
    canonical: 'https://www.pryvantis.ai/founder-access',
  },
  referral: {
    title: 'Referral Program — Earn 20–40% Commission',
    description: 'Share Pryvantis AI and earn 20–40% recurring commission. Launch a tracked affiliate link from your dashboard.',
    keywords: ['Pryvantis referral', 'affiliate program', '20% commission', '40% commission', 'earn recurring commission'],
    canonical: 'https://www.pryvantis.ai/referral',
  },
  partnerships: {
    title: 'Partnerships & Integrations — Pryvantis AI',
    description: 'Integrate Pryvantis with Notion, Slack, Discord, and complementary tools. Team pricing, co-marketing, and referral credits.',
    keywords: ['Pryvantis integrations', 'AI partnerships', 'enterprise AI', 'Slack AI'],
    canonical: 'https://www.pryvantis.ai/partnerships',
  },
  caseStudies: {
    title: 'Case Studies — Pryvantis AI (PSOF)',
    description: 'Problem-Solution-Outcome-Framework case studies: founder GTM, anonymous research, multilingual ops. Try Pryvantis free.',
    keywords: ['Pryvantis case study', 'AI strategy outcomes', 'PSOF'],
    canonical: 'https://www.pryvantis.ai/case-studies',
  },
  aiStrategyConsultant: {
    title: 'AI Strategy Consultant — CEO Playbooks | Pryvantis',
    description: 'Free AI strategy consultant: CEO playbooks, marketing plans, competitive analysis. Mission Control executes multi-step strategy.',
    keywords: ['AI strategy consultant', 'best AI for business strategy', 'CEO playbook AI'],
    canonical: 'https://www.pryvantis.ai/ai-strategy-consultant',
  },
  cookies: {
    title: 'Cookie Policy',
    description: 'Learn about how Pryvantis AI uses cookies and tracking technologies.',
    keywords: ['cookie policy', 'cookies', 'tracking'],
    canonical: 'https://www.pryvantis.ai/cookies',
  },
  gdpr: {
    title: 'GDPR Compliance',
    description: 'Learn about our GDPR compliance practices and your data rights as a user.',
    keywords: ['GDPR', 'data rights', 'compliance', 'data protection'],
    canonical: 'https://www.pryvantis.ai/gdpr',
  },
};