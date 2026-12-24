# Subscriptions Calendar

A spiral-bound calendar for tracking subscription renewals, with a realistic page turn. Built with Next.js, React Three Fiber, Motion and Tailwind CSS.

![Subscriptions Calendar showing January 2027 with renewal stickers and the upcoming list](docs/screenshot.png)

## Run it

You need [Node.js](https://nodejs.org) 20.9.0 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000 (or the URL shown in the terminal if that port is busy).

## How to use it

- **Turn the page:** drag the lower edge up, pull the binding down, click the month arrows, or press the Left and Right keys.
- **Add a renewal:** tap an empty day.
- **Edit or remove one:** tap its sticker, or its row in the upcoming list.
- **Sound:** off by default. Turn it on from the info button.

The calendar opens on January 2027 with demo data. Your changes are saved in your browser's local storage.

## Use it in your own project

1. Copy `components/`, `lib/` and `public/brands/` into your Next.js app, keeping `components` and `lib` side by side.
2. Install the packages:
   ```bash
   npm install @react-three/fiber three motion lucide-react @fontsource-variable/inter
   npm install -D @types/three
   ```
3. Set up Tailwind CSS v4 and copy the styles from `app/globals.css`.
4. Import the font in your layout: `import "@fontsource-variable/inter/index.css";`
5. Render `<SubscriptionCalendar />` from `components/SubscriptionCalendar.tsx`. See `app/page.tsx` for an example.

## Where things are

| File | What it does |
| --- | --- |
| `components/SubscriptionCalendar.tsx` | Main component, start here |
| `components/CalendarPaper.tsx` | The calendar page |
| `components/PageFlipEngine.tsx` | The 3D page turn |
| `components/Sheets.tsx` | Add, edit and info panels |
| `components/Summary.tsx` | Totals and upcoming renewals |
| `lib/calendar.ts` | Dates, prices, brands and demo data |

## Credits

Brand icons come from Iconify's Logos collection and Simple Icons. Trademarks belong to their owners. The font is Inter.
