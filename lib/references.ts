export type ReferenceKind = "guideline" | "trial" | "review" | "video" | "article" | "pdf";

export interface ReferenceItem {
  id: string;
  kind: ReferenceKind;
  title: string;
  citation?: string;
  source?: string;
  url?: string;
  external?: boolean;
}

export interface ReferenceSection {
  id: string;
  title: string;
  description: string;
  items: ReferenceItem[];
}

export const REFERENCE_SECTIONS: ReferenceSection[] = [
  {
    id: "guidelines",
    title: "Guidelines & clinical practice",
    description:
      "Consensus guidance used for ED dizziness triage, BPPV diagnosis, and canalith repositioning.",
    items: [
      {
        id: "edlow-2023-grace3",
        kind: "guideline",
        title:
          "GRACE-3: Guidelines for Reasonable and Appropriate Care — Acute dizziness and vertigo in the ED",
        citation:
          "Edlow JA et al. (2023). Acad Emerg Med 30:442–486.",
        source: "Academic Emergency Medicine",
        url: "https://doi.org/10.1111/acem.14728",
        external: true,
      },
      {
        id: "bhattacharyya-2017-bppv",
        kind: "guideline",
        title: "Clinical Practice Guideline: Benign Paroxysmal Positional Vertigo (Update)",
        citation:
          "Bhattacharyya N et al. (2017). Otolaryngol Head Neck Surg 156(3 Suppl):S1–47.",
        source: "Otolaryngology–Head and Neck Surgery",
        url: "https://doi.org/10.1177/0194599816689667",
        external: true,
      },
      {
        id: "pdf-clinical-guideline-vertigo",
        kind: "pdf",
        title:
          "Clinical Guideline: Evaluation and Management of Vertigo (Including Horizontal BPPV)",
        source: "PDF summary · Deep Research by ChatGPT",
        url: "/assets/references/clinical-guideline-evaluation-and-management-of-vertigo-including-horizontal-bppv.pdf",
      },
    ],
  },
  {
    id: "trials",
    title: "Randomized trials — horizontal canal BPPV",
    description:
      "Head-to-head and sham-controlled evidence for barbecue roll, Gufoni, and related HC-BPPV maneuvers.",
    items: [
      {
        id: "kim-2012-geotropic",
        kind: "trial",
        title: "Geotropic horizontal canal BPPV: randomized trial",
        citation: "Kim JS et al. (2012). Neurology 79(7):700–707.",
        source: "Neurology",
        url: "https://doi.org/10.1212/WNL.0b013e3182648b8b",
        external: true,
      },
      {
        id: "mandala-2013-gufoni",
        kind: "trial",
        title: "Gufoni vs sham in lateral canal BPPV: double-blind RCT",
        citation: "Mandalà M et al. (2013). Laryngoscope 123(7):1782–1786.",
        source: "The Laryngoscope",
        url: "https://doi.org/10.1002/lary.23915",
        external: true,
      },
      {
        id: "casani-2011-bbq-gufoni",
        kind: "trial",
        title: "BBQ vs Gufoni in lateral canal BPPV: prospective RCT",
        citation: "Casani AP et al. (2011). Audiol Neurotol 16(3):175–184.",
        source: "Audiology and Neurotology",
        url: "https://doi.org/10.1159/000320319",
        external: true,
      },
      {
        id: "martens-2020-bbq-speed",
        kind: "trial",
        title: "High-speed vs low-speed barbecue roll vs sham in horizontal BPPV",
        citation:
          "Martens C et al. (2020). Laryngoscope Invest Otolaryngol 5(4):750–757.",
        source: "Laryngoscope Investigative Otolaryngology",
        url: "https://doi.org/10.1002/lio2.430",
        external: true,
      },
      {
        id: "li-2018-rapid-repositioning",
        kind: "trial",
        title:
          "Li quick repositioning vs barbecue roll: RCT in geotropic horizontal canal BPPV",
        citation: "Li J et al. (2018). Acta Otolaryngol 138(9):779–784.",
        source: "Acta Oto-Laryngologica",
        url: "https://doi.org/10.1080/00016489.2018.1476778",
        external: true,
      },
      {
        id: "cetin-2018-brandt-daroff-epley",
        kind: "trial",
        title:
          "Comparison of Brandt-Daroff vestibular training and Epley canalith repositioning: long-term RCT",
        citation:
          "Cetin YS et al. (2018). Pak J Med Sci 34(3):558–563.",
        source: "PMC6041543",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6041543",
        external: true,
      },
    ],
  },
  {
    id: "reviews",
    title: "Systematic reviews & pathophysiologic updates",
    description:
      "Recent syntheses of HC-BPPV maneuvers and residual dizziness after successful repositioning.",
    items: [
      {
        id: "alashram-2025-bbq-review",
        kind: "review",
        title: "Systematic review: barbecue roll maneuver for HC-BPPV",
        citation:
          "Alashram AR (2025). Eur Arch Otorhinolaryngol 282:3883–3896.",
        source: "European Archives of Oto-Rhino-Laryngology",
        url: "https://doi.org/10.1007/s00405-025-09304-0",
        external: true,
      },
      {
        id: "chen-2024-gufoni-review",
        kind: "review",
        title: "Systematic review: Gufoni maneuver for HC-BPPV",
        citation: "Chen L & Yang X (2024). Int J Audiol 63(7):497–507.",
        source: "International Journal of Audiology",
      },
      {
        id: "ozgirgin-2024-residual-dizziness",
        kind: "review",
        title:
          "Residual dizziness after BPPV management: pathophysiology and treatment beyond canalith repositioning",
        citation:
          "Özgirgin ON et al. (2024). Front Neurol 15:1382196.",
        source: "Frontiers in Neurology",
        url: "https://www.frontiersin.org/journals/neurology/articles/10.3389/fneur.2024.1382196/full",
        external: true,
      },
      {
        id: "pdf-horizontal-canal-maneuvers",
        kind: "pdf",
        title: "Horizontal-Canal BPPV and “Fixing” by Maneuvers",
        source: "PDF summary · Deep Research by ChatGPT",
        url: "/assets/references/horizontal-canal-bppv-and-fixing-by-maneuvers.pdf",
      },
      {
        id: "pdf-posterior-canal-maneuvers",
        kind: "pdf",
        title: "Repositioning maneuvers for posterior canal BPPV",
        source: "PDF summary · Deep Research by ChatGPT",
        url: "/assets/references/repositioning-maneuvers-for-posterior-canal-bppv.pdf",
      },
    ],
  },
  {
    id: "videos",
    title: "Videos & demonstrations",
    description:
      "Visual explainers for nystagmus patterns, BPPV flowchart reasoning, and residual symptoms after CRP.",
    items: [
      {
        id: "fb-nystagmus-types",
        kind: "video",
        title:
          "4 types of nystagmus and what each one is telling you — The Medical Lounge",
        source: "Facebook",
        url: "https://www.facebook.com/TheMedicalLounge/videos/4-types-of-nystagmus-and-what-each-one-is-telling-you-the-eyes-give-away-what-th/1729805368197871/",
        external: true,
      },
      {
        id: "yt-bppv-flowchart",
        kind: "video",
        title: "BPPV Flowchart — Guide to Diagnosis & Treatment Selection",
        source: "YouTube · Catalyst University",
        url: "https://www.youtube.com/watch?v=FFcO0F1Nees",
        external: true,
      },
      {
        id: "yt-why-vertigo",
        kind: "video",
        title: "Why Vertigo Happens (And How to Fix It)",
        source: "YouTube · Dr. Eric Berg DC",
        url: "https://youtu.be/p824XQXWHAg",
        external: true,
      },
      {
        id: "yt-residual-dizziness",
        kind: "video",
        title:
          "BPPV Fixed, But Still Wobbly? The Intriguing Truth About Residual Dizziness",
        source: "YouTube · Vertigo Recovery Dr.",
        url: "https://youtu.be/KA9thGQ6lWQ",
        external: true,
      },
    ],
  },
  {
    id: "articles",
    title: "Patient-facing & clinic resources",
    description:
      "Practical notes on post-maneuver precautions and outpatient BPPV treatment context.",
    items: [
      {
        id: "acibadem-after-maneuver",
        kind: "article",
        title:
          "After a repositioning maneuver for vertigo: head movements to avoid in the days that follow",
        source: "Acıbadem International",
        url: "https://acibademinternational.com/blog/after-a-repositioning-maneuver-for-vertigo-head-movements-to-avoid-in-the-days-that-follow/",
        external: true,
      },
      {
        id: "spectrum-bppv-wayne",
        kind: "article",
        title: "BPPV treatment in Wayne, NJ",
        source: "Spectrum Therapy",
        url: "https://spectrumtherapynj.com/blogs/news/bppv-treatment-in-wayne-nj",
        external: true,
      },
    ],
  },
];
