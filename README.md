# PDF Tools

A modern, client-side PDF toolkit that runs entirely in your browser — no files are ever uploaded to a server.

## Features

- **Merge PDF**: Combine multiple PDF files into one, with drag-and-drop page reordering
- **Split PDF**: Extract specific pages, page ranges, or every Nth page — with single-file and bulk export modes
- **Convert to PDF**: Turn images (JPG, PNG, WebP, and more) into PDFs — either one image per PDF or merged into a single document
- **Convert from PDF**: Export PDF pages as PNG or JPEG images with adjustable quality — single download or bulk ZIP export
- **Dark Mode**: Automatic theme detection based on system preferences, with manual toggle
- **Internationalization**: Full English and Spanish support with automatic browser language detection
- **Privacy-First**: All processing happens client-side — no server uploads, no data collection

## Tech Stack

- **Framework**: Next.js 16.1.6 (App Router, Static Export)
- **UI Library**: HeroUI v3 (beta)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Fonts**: Geist Sans & Geist Mono (Google Fonts)
- **Animations**: Framer Motion
- **PDF Manipulation**: pdf-lib
- **PDF Rendering**: pdf.js (pdfjs-dist)
- **ZIP Generation**: JSZip

## Development

Install dependencies:
```bash
npm install
```

Run development server:
```bash
npm run dev
```

Open [http://localhost:3000/pdf-tools](http://localhost:3000/pdf-tools) in your browser.

## Build

Create production build:
```bash
npm run build
```

Static files will be generated in the `out/` directory, ready for deployment to any static hosting service (GitHub Pages, Vercel, Netlify, etc.).

## Deployment

The app is configured for static export and includes a GitHub Actions workflow for automatic deployment to GitHub Pages.

1. Push to GitHub repository
2. Enable GitHub Pages (Settings → Pages → Source: GitHub Actions)
3. Workflow will automatically build and deploy on push to `main` branch
