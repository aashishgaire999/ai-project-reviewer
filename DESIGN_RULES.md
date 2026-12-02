# Design rules

These rules are binding. Any change to the UI, by a person or an agent, follows them. If a change needs to break one, change this file in the same pull request and say why.

The goal: the page looks like a tool someone made on purpose, not a template. Every pixel either shows real data or helps someone act.

## Tokens

- Colours come only from the CSS variables in `app/globals.css`: `--bg`, `--surface`, `--surface-2`, `--text`, `--text-2`, `--hairline`, `--accent`, `--on-accent`, `--warn`, and `--ring-1` to `--ring-4`. No hex, `rgb()`, `white` or `black` in components.
- `--accent` marks things you can act on: buttons, links, focus. `--ring-*` are only for score data (rings and their legend dots).
- Every token has a light and a dark value. A new token gets both.
- One exception: link preview images (`components/review-image.tsx`) cannot read CSS variables, so they repeat the light theme's values by hand.

## Type

One scale. Use only these Tailwind sizes:

| Class | Size | Use |
|---|---|---|
| `text-xs` | 12px | metadata, tags, captions |
| `text-sm` | 14px | body text in dense areas, labels |
| `text-base` | 16px | body text, every text input (stops iOS zoom) |
| `text-xl` | 20px | section leads, card titles |
| `text-3xl` | 30px | section headings, page title on phones |
| `text-5xl` | 48px | page title on wider screens, the score |

- No arbitrary sizes (`text-[17px]`).
- Weights: 400, 500, 600.
- `tracking-tight` only on `text-3xl` and up.

## Surfaces

- A card is `.card`: `--surface`, a 1px `--hairline` border, 12px radius, no shadow.
- Never put a card inside a card. Split the inside of a card with hairline dividers or spacing.
- Radius: `rounded-lg` (8px) for inputs and small blocks, `.card` (12px), `rounded-full` only for pills (buttons, chips, tags).
- No shadows, gradients, glows, blur or `backdrop-filter`.

## Motion

- Every animation lasts 300ms or less, including any delay or stagger. The default is 200ms with `EASE` from `lib/motion.ts`.
- Animate only `opacity` and `transform`, and only to show a change of state: something opening, appearing or finishing.
- No entrance choreography, scroll-triggered reveals, scroll-linked or pointer-following motion, count-ups, hover lifts or scales.
- Endless loops are allowed only for a spinner that stands for real pending work.
- Reduced motion is honoured everywhere: `MotionProvider` covers framer-motion, and a CSS rule covers the rest.

## Content

- No decoration that pretends to be content: fake browser chrome, skeleton bars as illustrations, made-up scores, mock product shots.
- No slogan headings ("Read. Visit. Score."). A heading says what is below it.
- Real data beats illustration: the public board shows real reviews, so it is the page's visual.

## Layout

- Works at 375px wide with no horizontal scroll, in light and dark.
- Side padding is `px-4` on phones, `sm:px-6` above.

## Checking a change

Before merging a UI change, take screenshots of the home page at 1280px and 375px, in light and dark, and look at them. Check there is no horizontal overflow at 375px.
