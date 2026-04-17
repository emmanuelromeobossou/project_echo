# Echo Web — Vue 3

Site marketing + landing d'Echo (Vue 3 + Vite + TailwindCSS).

## Démarrage

```bash
npm install
npm run dev       # http://localhost:5173
npm run build
npm run preview
```

## Structure

```
src/
├── components/   # TopNav, HeroSection, FeaturesBento, SiteFooter
├── views/        # HomeView, PricingView, DownloadView
├── router/       # vue-router config
└── assets/       # Tailwind entry (main.css)
```

Le design system est calqué sur `UI_UX/stitch_echo_site_web_marketing_landing_page/` — tokens Material 3 (primary/secondary/tertiary/surface) dans `tailwind.config.js`.
