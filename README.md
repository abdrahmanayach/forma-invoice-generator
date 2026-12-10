# Forma Invoice Generator

Forma is a browser-based invoice generator for freelancers and small businesses. Edit your billing details, see the invoice update live, and download a professional A4 PDF.

![Forma invoice editor and live preview](docs/preview.png)

*Example invoice with fictional billing details.*

## Features

- Edit billing details, dates, line items, tax, and notes.
- Create invoices in USD, EUR, GBP, CAD, or AUD.
- Save your current draft automatically in your browser.
- Export invoices as multi-page PDFs, with totals that match the preview.

## Run locally

Use Node.js 22.12 or newer. From the project folder, run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Forma starts with a sample invoice you can edit and export right away.

## Tech stack

**React · TypeScript · Vite · React-pdf · Vitest**

The preview and PDF share the same calculation logic. Forma calculates money in integer cents or pence for consistent rounding and generates the PDF entirely in the browser.

Run `npm test` to check calculations and validation, or `npm run build` to create a production build in `dist/`.
