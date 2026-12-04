# Mikey Dunne – Portfolio

Portfolio website for CS7026 Authoring for Digital Media, Assignment 1 (MSc Interactive Digital Media, Trinity College Dublin).

**Live site:** https://mikehub001.github.io/portfolio_v2/

## Structure

Main navigation: Work, UX Design, Research, About, CV. Home is the logo; Contact, Accessibility and Art & experiments are in the footer.


- `index.html` – Home: introduction and featured projects
- `work.html` – All main projects (context, role, process, outcome), with a filter
- `ux.html` – UX Design: the projects where the design work is about people and context
- `research.html` – Research: projects that start with a question
- `art.html` – Art & experiments: not in the main nav; linked from the footer and the bottom of Work
- `gone.html` – Gone! case study (TES Startup Weekend 2026)
- `identity-hotel.html` – Identity Hotel case study (MSc research project)
- `yikes.html` – Yikes! case study (bike assistant for Dublin)
- `twelve-pubs.html` – 12 Pubs Galway case study (interactive-narrative party game)
- `about.html` – Background, skills, and "About this site" (the design rationale)
- `contact.html` – Contact details and message form
- `accessibility.html` – Accessibility statement
- `404.html` – Custom "page not found" page (served by GitHub Pages)
- `css/style.css` – The single external stylesheet, built on design tokens
- `js/work-filter.js`, `js/contact-form.js` – The only scripts; the site works without them
- `fonts/` – Self-hosted fonts (SIL Open Font License)
- `media/` – Images (AVIF, WebP and JPEG sizes) and video

## Design rationale

**Concept: a hotel of rooms.** My research project imagines identity as a hotel you explore. The site works the same way: a calm building taken from my CV, with each project as a room in its own colour, numbered like rooms.

**Colour: every colour has one job.** Each one was chosen for a meaning, and every text/background pair was checked against WCAG AA (4.5:1 for text, 3:1 for large text and field borders).

| Role | Token | Colour | Why | Contrast |
|---|---|---|---|---|
| Brand | `--color-brand` | `#163853` navy | My CV heading colour: my name and headings | 11.1:1 on paper, 5.2:1 on sage |
| Header band | `--color-band` | `#9cada7` sage | My CV header band, so CV and site match | (background) |
| Text | `--color-ink` / `--color-muted` | `#323b4c` / `#5d6573` | My CV slate; muted for secondary text | 10.3:1 / 5.4:1 on paper |
| Buttons | `--color-button` | `#163853` navy pill, deep sage on hover | My CV navy, as in the first version of the site; the pill shape marks it as a button | white on it 12.0:1 (hover 5.5:1) |
| Links | `--color-action` | `#1b5e8c` blue, underlined | Text links and focus rings, following the web's own link convention | 6.3:1 on paper |
| Success | `--color-success` | `#2d6a3e` green | Something worked | 5.6:1 on its tint |
| Error | `--color-error` | `#b3261e` red | Something needs fixing | 5.6:1 on its tint |
| Warning | `--color-warning` | `#8a5300` amber | Worth knowing before you act | 5.7:1 on its tint |
| Surfaces | `--color-paper` / `--color-surface` | `#f4f5f2` / `#ffffff` | Soft off-white page; white for cards and fields | – |

Room colours (one per project, used for borders, dots and labels, all at least 4.5:1 on paper and white):

| Room | Colour | Why |
|---|---|---|
| Identity Hotel | `#4f6f68` deep sage | Calm, personal space |
| Rewind the Turntables | `#b5523b` terracotta | The warmth of a voice |
| Art video | `#875d0f` ochre | Film light |
| Aran Islands | `#2f7480` sea teal | The Atlantic around Inis Oírr |
| 3D maze | `#5f6368` stone grey | Maze walls; not blue, so it never reads as a link |
| Gone! | `#c2410c` orange | Gone!'s brand colour, darkened for contrast |
| Yikes! | `#5f6400` hi-vis olive | Hi-vis yellow (cyclist safety), darkened for contrast; Yikes' own red would read as an error |
| 12 Pubs Galway | `#7a3b6e` deep plum | A winter night out |

**Type.** Montserrat (headings) and Lato (text) are the pair on my CV. One word per heading is set in Instrument Serif italic: a human note in a structured layout. Sizes follow a 1.25 scale from a 1.05rem body (`--step--1` to `--step-5`), with the two largest sizes fluid.

**Grid and spacing.** A 1100px content width. Projects and case studies use two columns (1:1 for projects, 1:2 for case-study sections) that stack below 768px. All spacing comes from an 8px-based scale (`--space-1` to `--space-9`).

**Shape.** Two radii: 6px for images and cards, full pills for buttons. Room colour appears as an 8px top border.

**Motion.** Short and purposeful: cards and linked screenshots lift on hover, pages fade in over 250ms. Everything is switched off under `prefers-reduced-motion`.

**Looks match function.** Anything you can click is a blue underlined link, or a filled/outlined navy pill. Anything that only describes (disciplines, status, tags, skills) is flat text with no border, fill or hover.

## Playful layer

`js/play.js`: on the home page a pixel me stands by my name. Clicking my name, the logo or a project card makes it run a few steps toward the link, the screen breaks into pixel blocks in the room colours, and the next page assembles (120 + 180 + 140 = 440ms of animation; under 600ms including the page load in tests).

- Links are ordinary links; without the script everything still works.
- Keyboard activation, Ctrl/Cmd/Shift and middle clicks, new-tab and external links navigate normally with no effect.
- `prefers-reduced-motion`: no running, no dissolve, instant navigation.
- The sprite is decorative (`aria-hidden`), the blocks never catch clicks, the cursor is the system cursor, and an always-visible "Skip to work" link sits at the top of the hero.

## Accessibility and quality

See `accessibility.html`. In short: skip link, visible focus, landmarks, heading order, alt text, AA contrast, reduced motion, an accessible form (errors with icon + text, `aria-invalid`, `aria-describedby`, `role="alert"`), valid HTML and CSS (W3C validators), and modern images with fixed dimensions so nothing shifts as it loads.

## To add (placeholders in the HTML, marked `PLACEHOLDER`)

- [ ] `gone.html` – Research: what the team looked at over the weekend
- [ ] `gone.html` – Process: a photo of sketches or the whiteboard (`media/gone-sketch.jpg`)
- [ ] `gone.html` – Outcome: the demo recording (`media/gone-demo.mp4`), then un-comment the `<figure>`
- [ ] `gone.html` – What I'd improve (section commented out until written)
- [ ] `identity-hotel.html` – the research question, word for word
- [ ] `identity-hotel.html` – two or three key sources from the literature review
- [ ] `identity-hotel.html` – sketches or wireframes of the lo-fi prototype
- [ ] `identity-hotel.html` – What I'd improve (after user testing)

- [ ] `yikes.html` – home page screenshot (desktop) and four phone screenshots (photo check, stolen-bike watch, theft map, rides)
- [ ] `yikes.html` – one sourced figure on Dublin bike theft, with its link
- [ ] `yikes.html` – the Gone! team names
- [ ] `yikes.html` – sketches or wireframes; What I'd improve
- [ ] `twelve-pubs.html` – chapter screenshot, lobby, side rail and map screenshots, a short recording
- [ ] `twelve-pubs.html` – branch-and-bottleneck diagram or Arcweave board screenshot
- [ ] `twelve-pubs.html` – how the first real night went; What I'd improve
- [ ] `work.html` and `index.html` – images for the Yikes! and 12 Pubs entries and cards
- [ ] `media/sprite-me.svg` – the final pixel-art sprite (keep the layout: two 12×16 frames side by side, standing then running)

Visible placeholders use the `.placeholder` class (a dashed amber box). Search for `PLACEHOLDER` to find them all; replace them before publishing.

## Built with

HTML5, CSS3 (custom properties for tokens, flexbox for the header and rows, grid for layouts and the gallery, media queries at 768px and 750px) and a little vanilla JavaScript.
