# Contracts design tokens

The client uses `tailwindcss` and `@tailwindcss/vite` 4.3.5. [`tokens.css`](../../client/src/styles/tokens.css) defines the colours, three font sizes, six spacing steps and radius. Tailwind theme utilities and the stylesheet reference those values.

## Contrast

Ratios use the WCAG relative luminance calculation on the sRGB values in `tokens.css`. The calculation linearizes each channel, weights them by 0.2126, 0.7152 and 0.0722, then divides `lighter + 0.05` by `darker + 0.05`.

| Text | Background | Ratio |
| --- | --- | ---: |
| Gray 900 | White / gray 50 | 17.74 / 16.98 |
| Gray 500 | White / gray 50 | 4.83 / 4.63 |
| White | Primary / primary hover | 5.47 / 7.58 |
| White | Danger | 6.47 |
| Primary hover | White / mint | 7.58 / 6.53 |
| Gray 900 | Amber draft badge | 8.26 |
| Gray 900 | Gray pending badge or disabled action | 14.33 |
| Gray 900 | Mint signed or completed badge | 15.28 |
| Danger | White / gray 50 / rose | 6.47 / 6.19 / 5.30 |

Lowest ratio for text is **4.63:1** against the **4.5:1** threshold. The input outline is 3.13:1 on white, and the amber focus indicator is 3.53:1 against the dark teal header.

## Literal scan

- Before, `components/` did not exist and `pages/` contained no hex or arbitrary Tailwind colours. The styles were hard-coded in `client/src/styles.css` (backgrounds, borders, text, buttons and badges).
- The old stylesheet used `#f4f6f8`, `#1f2933`, `#fff`, `#cbd2d9`, `#c62828`, `#2b6cb0`, `#e4e7eb`, `#fef3c7`, `#dbeafe`, `#dcfce7`, `#bbf7d0`, `#fecaca` and `#f8fafc`.
- After, the scan found zero hex literals or arbitrary Tailwind values in the production components and page. The theme literals are in `client/src/styles/tokens.css`.
