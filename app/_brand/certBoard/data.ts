import { sample } from "../../samples/sampleContent";

/** Certification facts for the board options, all from sampleContent.ts. */
export type Cert = (typeof sample.certifications)[number];
export type BoardCert = {
  title: string;
  issuer: string;
  logo: string;
  issued: string;
  year: string;
  /** "Valid to Jul 2027", "Since Mar 2026", or "Expired Mar 2027" */
  status: string;
  /** "Jul 2025 - Jul 2027" or "Mar 2026 - Present" */
  range: string;
  /** the tooltip's dates: "Jul 2025 – Jul 2027", or "Mar 2026 – Present" when it does not expire */
  dates: string;
  gone: boolean;
  /** the public credential, or the issuer's program page when there is none */
  url: string;
  verified: boolean;
  blurb: string;
  /** the official badge image in /public/badges */
  badge: string;
  /** the same badge with its outline and shadows baked in (scripts/badges/bake.mjs) */
  outlined: string;
  /** the on-brand boards' layers: the badge alone, its resting shadow, its raised shadow */
  layers: { art: string; rest: string; lift: string };
};

/** Official badge art per credential, downloaded 2026-12-07 from each issuer:
    Credly (Google Cloud, Astronomer, AWS), Accredible (OpenAI, Databricks),
    and Microsoft Learn (Azure, shared per certification level). */
const BADGE: Record<string, string> = {
  "Foundational Knowledge": "openai-foundational.png",
  "API Deployment Practitioner": "openai-api-deployment.png",
  "AI Technical Practitioner": "openai-technical.png",
  "Professional Machine Learning Engineer": "gcp-pmle.png",
  "Certified Data Engineer Associate": "databricks-dea.png",
  "Azure AI Engineer Associate": "azure-associate.svg",
  "Generative AI Leader": "gcp-genai-leader.png",
  "AI/ML Pre-Sales Technical Expert": "gcp-aiml-presales.png",
  "Airflow 3 Fundamentals": "airflow-3.png",
  "Certified Cloud Practitioner": "aws-ccp.png",
  "Azure Fundamentals": "azure-fundamentals.svg",
  "Cloud Digital Leader": "gcp-cdl.png",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const idx = (s: string) => { const [m, y] = s.split(" "); return Number(y) * 12 + MONTHS.indexOf(m); };

const PROGRAM_PAGE: Record<string, string> = {
  "Cloud Digital Leader": "https://cloud.google.com/learn/certification/cloud-digital-leader",
  "Certified Cloud Practitioner": "https://aws.amazon.com/certification/certified-cloud-practitioner/",
};

export function boardCerts(now = new Date()): BoardCert[] {
  const today = now.getFullYear() * 12 + now.getMonth();
  return sample.certifications.map((c) => {
    const gone = c.expires !== null && idx(c.expires) < today;
    const verified = c.url.startsWith("http");
    return {
      title: c.title,
      issuer: c.issuer,
      logo: c.logo,
      issued: c.issued,
      year: c.issued.split(" ")[1],
      status: gone ? `Expired ${c.expires}` : c.expires ? `Valid to ${c.expires}` : `Since ${c.issued}`,
      range: c.expires ? `${c.issued} - ${c.expires}` : `${c.issued} - Present`,
      dates: `${c.issued} – ${c.expires ?? "Present"}`,
      gone,
      verified,
      url: verified ? c.url : PROGRAM_PAGE[c.title] ?? "",
      blurb: c.blurb,
      badge: `/badges/${BADGE[c.title]}`,
      outlined: `/badges/outlined/${BADGE[c.title].replace(/\.(png|svg)$/, ".webp")}`,
      layers: Object.fromEntries((["art", "rest", "lift"] as const).map((l) =>
        [l, `/badges/outlined/${BADGE[c.title].replace(/\.(png|svg)$/, `-${l}.webp`)}`])) as BoardCert["layers"],
    };
  });
}

/** Issuer groups in data order. */
export function byIssuer(certs: BoardCert[]) {
  const groups: { issuer: string; logo: string; certs: BoardCert[] }[] = [];
  for (const c of certs) {
    const g = groups.find((x) => x.issuer === c.issuer);
    if (g) g.certs.push(c); else groups.push({ issuer: c.issuer, logo: c.logo, certs: [c] });
  }
  return groups;
}
