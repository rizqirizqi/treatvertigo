import { defineConfig } from "@webstorio/cli/config";

const TITLE = "Treat Vertigo — 3D BPPV Assessment & Treatment";
const DESCRIPTION =
  "Interactive vertigo assessment guided by a clinical BPPV flowchart, with 3D head and vestibular canal simulations of pathology and canalith repositioning maneuvers.";

export default defineConfig({
  name: "Treat Vertigo",
  subdomain: "treatvertigo",
  description: DESCRIPTION,
  compatibilityDate: "2026-11-27",
  schemasDir: "schemas",
  features: {
    header: true,
    footer: true,
    content: false,
    form_and_survey: false,
    online_store: false,
    user_authentication: false,
    app_data: false,
    webstorio_badge: true,
  },
  branding: {
    colors: {
      primary: "#0891b2",
      secondary: "#22d3ee",
      background: "#f0fdfa",
      text: "#134e4a",
    },
    fonts: {
      primary: "custom:Figtree",
      secondary: "custom:Noto Sans",
    },
    brandInfoFile: "brand/brand-info.md",
    designSystemFile: "brand/design-system.md",
    favicon: "favicon.png",
    defaultOgImage: "og-image.png",
  },
  components: [
    { file: "components/_header.tsx", slug: "_header", title: "Header" },
    { file: "components/_footer.tsx", slug: "_footer", title: "Footer" },
  ],
  pages: [
    {
      file: "pages/home.tsx",
      slug: "/",
      title: TITLE,
      type: "system",
      seo: {
        title: TITLE,
        description: DESCRIPTION,
        keywords:
          "BPPV, vertigo, Epley, Semont, canalithiasis, cupulolithiasis, vestibular, nystagmus, canalith repositioning",
        ogImage: "og-image.png",
      },
    },
    {
      file: "pages/chart.tsx",
      slug: "/chart",
      title: "BPPV Assessment Chart — Treat Vertigo",
      type: "system",
      seo: {
        title: "BPPV Assessment Chart — Treat Vertigo",
        description:
          "Clinical BPPV flowchart: red flags, timing, Dix-Hallpike first, then Supine Roll for lateral canal, with CRP treatments.",
        keywords:
          "BPPV chart, Dix-Hallpike, Supine Roll, Epley, Semont, Gufoni, vertigo flowchart",
        ogImage: "og-image.png",
      },
    },
    {
      file: "pages/references.tsx",
      slug: "/references",
      title: "References — Treat Vertigo",
      type: "system",
      seo: {
        title: "References — Treat Vertigo",
        description:
          "Clinical guidelines, randomized trials, systematic reviews, videos, and source PDFs behind the Treat Vertigo BPPV pathway.",
        keywords:
          "BPPV references, GRACE-3, Epley, Gufoni, barbecue roll, Dix-Hallpike, vertigo guidelines",
        ogImage: "og-image.png",
      },
    },
    {
      file: "pages/about.tsx",
      slug: "/about",
      title: "About — Treat Vertigo",
      type: "system",
      seo: {
        title: "About — Treat Vertigo",
        description:
          "Why Treat Vertigo exists: built after a personal BPPV episode when information felt scattered and canal-specific answers were hard to find.",
        keywords:
          "about Treat Vertigo, BPPV story, vertigo education, canalith repositioning",
        ogImage: "og-image.png",
      },
    },
  ],
  dev: { dataMode: "dummy" },
});
