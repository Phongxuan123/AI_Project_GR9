# Contracts UI evidence

| Design | Desktop | Mobile |
| --- | --- | --- |
| A · Filtered list | [1280 px](option-a.png) | [375 px](option-a-mobile.png) |
| B · Delivery cards | [1280 px](option-b.png) | [375 px](option-b-mobile.png) |

[Prompt and provenance](design-prompt.md) · [Decision](choice.md)

[Before](before.png) · [Final desktop](final-desktop.png) · [Final mobile](final-mobile.png) · [API stopped](error-state.png)

[Token contrast](tokens.md) · [Accessibility audit](a11y-audit.md)

## Reproduce the prototype captures

From a detached worktree at `643b1dd`, run `npm ci`. Create a temporary `client/lab06-preview.html` with the normal client HTML, replacing the module entry with `/lab06-preview.tsx`. Create that module next to it.

```tsx
import { createRoot } from "react-dom/client";
import { OptionAPreview } from "./src/components/generated/option-a/option-a-preview";
import { OptionBPreview } from "./src/components/generated/option-b/option-b-preview";
import "./lab06-preview.css";

createRoot(document.getElementById("root")!).render(
  new URLSearchParams(location.search).get("option") === "b" ? <OptionBPreview /> : <OptionAPreview />,
);
```

Use the following for the temporary stylesheet.

```css
@import "tailwindcss";
@import "./src/styles/tokens.css";

body { background: var(--color-gray-50); color: var(--color-gray-900); }
.contracts-list { border: 1px solid var(--color-gray-200); }
.list-toolbar { display: flex; align-items: center; flex-wrap: wrap; justify-content: space-between; gap: var(--space-3); padding: var(--space-4); border-bottom: 1px solid var(--color-gray-200); }
select, button { padding: var(--space-2) var(--space-3); border-radius: var(--radius); }
select, .preview-secondary { border: 1px solid var(--color-control); background: var(--color-surface); }
.preview-primary { background: var(--color-primary); color: var(--color-surface); font-weight: 600; }
```

Start the client with `npm run dev -w client`. For each combination, use full-page captures at `1280,900` and `375,667`, substituting the option and output name.

```sh
npx playwright screenshot --channel chrome --viewport-size "1280,900" --wait-for-selector "li h3" --full-page "http://localhost:5173/lab06-preview.html?option=a" option-a.png
npx playwright screenshot --channel chrome --viewport-size "375,667" --wait-for-selector "article h2" --full-page "http://localhost:5173/lab06-preview.html?option=b" option-b-mobile.png
```
