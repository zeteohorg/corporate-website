# Zeteoh Corporate Website

This is the official corporate website for Zeteoh, built with modern web technologies to deliver a fast, accessible, and internationalized experience.

## 🚀 Features

- **Modern Stack**: Built with SvelteKit and Svelte 5
- **Internationalization**: Full support for English and Japanese
- **Blog & News System**: MDX-powered content management
- **Design System**: Custom components using shadcn-svelte
- **Performance**: Server-side rendering and static site generation
- **Accessibility**: WCAG compliant with full keyboard navigation
- **Dark Mode**: System-aware theme switching

## 📦 Tech Stack

- [SvelteKit](https://kit.svelte.dev/) - Web application framework
- [Svelte 5](https://svelte.dev/) - UI framework with runes
- [TypeScript](https://www.typescriptlang.org/) - Type safety
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [shadcn-svelte](https://github.com/huntabyte/shadcn-svelte) - UI components
- [MDsveX](https://github.com/pngwn/MDsveX) - Markdown processing
- [Netlify](https://www.netlify.com/) - Hosting and forms

## 🏗️ Project Structure

```
├── src/
│   ├── lib/
│   │   ├── components/     # Reusable components
│   │   ├── i18n/          # Translation files
│   │   ├── layouts/       # Page layouts
│   │   └── stores/        # Svelte stores
│   ├── content/
│   │   ├── blog/          # Blog posts (MDX)
│   │   │   ├── en/
│   │   │   └── ja/
│   │   └── news/          # News articles (MDX)
│   │       ├── en/
│   │       └── ja/
│   └── routes/            # SvelteKit routes
├── static/                # Static assets
└── tests/                 # Test files
```

## 🛠️ Development

### Prerequisites

- Node.js 22.12 or higher
- pnpm 10.x (the version used in CI)

### Setup

1. Clone the repository:

```bash
git clone https://github.com/zeteoh/corporate-website.git
cd corporate-website
```

2. Install dependencies:

```bash
pnpm install
```

3. Start development server:

```bash
pnpm dev
```

### Environment Variables

Create a `.env` file in the root directory:

```env
PUBLIC_ORIGIN=http://localhost:5173
```

For production, set the appropriate values in your hosting platform.

## ✅ Checks

GitHub Actions runs these checks on every pull request and on every push to `main` (see `.github/workflows/ci.yml`).

| Check         | Command                     | Blocks a pull request |
| ------------- | --------------------------- | --------------------- |
| Build         | `pnpm run build`            | Yes                   |
| Unit tests    | `pnpm exec vitest run`      | Yes                   |
| Browser tests | `pnpm exec playwright test` | Yes                   |
| Type check    | `pnpm run check`            | No                    |
| Lint          | `pnpm run lint`             | No                    |

The type check and lint already report errors on `main`, so they do not block for now. Do not add new ones.

The browser tests need Chromium once: `pnpm exec playwright install chromium`. They build the site and serve it on port 4173. Set `PREVIEW_PORT` to use another port:

```bash
PREVIEW_PORT=4301 pnpm exec playwright test
```

The build needs `PUBLIC_ORIGIN` and `PUBLIC_SITE_URL` in `.env` or in the environment.

## 📝 Content Management

### Blog Posts

Add new blog posts in `src/content/blog/{lang}/` following the format:

```md
---
title: 'Post Title'
description: 'Post description'
date: '2025-01-01'
published: true
author:
  name: 'Author Name'
  avatar: '/images/authors/name.png'
  bio: 'Author bio'
thumbnail:
  url: '/images/blog/post-image.png'
  alt: 'Image description'
---

Post content here...
```

### Demo video

The home page shows the latest published entry of `src/lib/video/videos.json` (fields: `schema.ts` beside it), and nothing while there is none. To publish a video:

1. Add an entry without `publishedOn`, and the files it names: the poster and, for the provider `file`, the video in `static/`.
2. Make the transcript on your own machine, for example with [Whisper](https://github.com/openai/whisper), which writes `walk.tsv` here. Correct the text, then translate it into the other language with the same time marks.

   ```bash
   whisper walk.mp4 --language ja --output_format tsv &&
     awk -F'\t' 'NR > 1 { s = int($1 / 1000); printf "%02d:%02d %s\n", s / 60, s % 60, $3 }' walk.tsv \
     > src/lib/video/transcripts/walk.ja.txt
   ```

3. Write and check the subtitles: `pnpm run subtitles <video id>`. For a YouTube video, upload these files there too.
4. Set `publishedOn`. The unit tests fail if a file is missing or the subtitles are older than the transcript.

### Translations

1. Add new translation keys in `src/lib/i18n/translations/`
2. Update types in `src/lib/i18n/types.ts`
3. Use translations with:

```typescript
const t = translations[currentLanguage];
```

## 🚢 Deployment

The site automatically deploys to Netlify on push to the main branch.

### Build

```bash
pnpm build
```

### Preview Build

```bash
pnpm preview
```

## 📱 Browser Support

- Modern evergreen browsers
- Chrome/Edge 90+
- Firefox 90+
- Safari 14+

## 🌐 Internationalization

The site supports English and Japanese with dynamic language switching. Content and UI elements are fully translated.

### Adding a New Language

1. Add language code to `KNOWN_LANGUAGES` in `src/routes/+layout.ts`
2. Create translation files in `src/lib/i18n/translations/`
3. Add content folders in `src/content/{blog,news}/`

## 🛠️ Developer Tools

### Trajectory Creator (`tools/traj_creator/index.html`)

A standalone browser tool for drawing hero section trajectories directly on the factory image and exporting the correct `path` and `pathLength` values.

**Usage:**

1. Open `tools/traj_creator/index.html` directly in your browser (no server needed)
2. Click on the factory image to place waypoints — the path draws live
3. Toggle **Line** / **Smooth** mode (Smooth uses Catmull-Rom → Cubic Bezier splines)
4. Use **Undo** (`Z` / `Ctrl+Z`) or **Clear** (`Escape`) to edit points
5. Select the target operator from the dropdown to preview in the correct color
6. Copy the generated `path d=` and `pathLength` values into `OPERATORS[n]` in `src/lib/components/home/Hero.svelte`

All coordinates are output in the 1920×1072 SVG viewBox space used by the hero overlay.

---

## 📄 License

Copyright © 2024 Zeteoh, Inc. All rights reserved.
