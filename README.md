# Citenest

A place to write your research papers and essays without juggling five different tabs.

I made Citenest because writing a paper in school usually means one tab for the doc, one for the citation generator, one for Desmos, one for Overleaf if you're doing LaTeX, and a group chat full of "wait which version is the right one." This puts all of that in one spot. It's free, and you don't need an account unless you want to share or sync.

**Live site:** [[citenest.org](citenest.org)](https://citenest.org/)

---

## What it does

### Write however you like
There are four ways to write, and they all share the same draft. Start in one and switch to another whenever you want. Your writing comes with you.

- **Docs**: a normal word processor. Click anywhere and type.
- **LaTeX**: a code editor with a live preview, line numbers, color-coded syntax, and red underlines when something's broken (like math outside of `$...$` or a command that doesn't exist).
- **Markdown**: if that's more your thing.
- **Fill the boxes**: a guided mode where each section of the paper gets its own box. Good when you're staring at a blank page.

Double-click anything in the LaTeX or Markdown preview to jump to that spot in the code.

### Templates
There are a bunch of them: research papers, essays, lab reports and more. They come with example text already filled in (like a fake lab with fake materials and steps), so you can see how each part should look and just type over it. If you switch templates partway through, your writing moves over to the new one.

MLA, APA and the other formats set up the header for you. If you don't pick a format, you don't get the yellow header boxes.

### Citations and research
Paste a link, DOI or ISBN and it builds the citation for you. You can also keep your sources and quotes next to the paper, read a PDF right in the app, and get your Works Cited at the end. The originality check is in there too.

### Charts and a graphing calculator
- A chart maker that works like Google Sheets, with a grid of data, regressions, R², trendline equations, axis and gridline settings, and zoom.
- A graphing calculator that's basically Desmos. You can drag it around and resize it. It does real math formatting, fractions, a symbol keypad, tables, regressions, derivatives, integrals, and sums.
- Highlight an equation in your paper and hit **Graph it** to see it plotted.

### Version history
Every few minutes a version gets saved automatically. Hit **History** above the doc to see each version laid out like the real paper, with what changed highlighted in the color of whoever changed it, plus the date, time, and who edited it. You can name a version or restore an old one.

### Writing together
Share a paper by email. If the other person doesn't have an account, they can make one and the paper shows up for them. You can let them edit or just view.

When you're both in the paper at once, it works like Google Docs: you'll see each other's cursors, mouse pointers, little avatar bubbles, and colors.

### Staying organized
- The home page has **Start new**, **Upload** (bring in a PDF or Word doc and keep editing it), and **My papers**.
- Folders, pinned papers, and a **Recently deleted** bin in case you regret something.
- Tabs at the top so you can have more than one paper open.
- A resizable sidebar and editor, fullscreen, real page breaks, export to PDF and other formats, lots of fonts, and dark or light mode in Settings.

---

## Running your own copy

It's just HTML, CSS and JavaScript, with no build step.

1. Put `index.html`, `style.css` and `app.js` in a GitHub repo and turn on GitHub Pages (Settings → Pages → deploy from the main branch).
2. That's it if you only want it to save in your browser.

### Accounts, sharing and live editing (optional)
These use [Supabase](https://supabase.com), which has a free tier.

1. Make a Supabase project.
2. Open the **SQL Editor**, make a new snippet, paste in everything from `supabase/setup.sql`, and run it. If that file gets updated later, run it again. It's safe to run more than once.
3. Put your project URL and anon key at the top of `app.js`.

### Email invites (optional)
`supabase/invite-function.ts` sends the share emails through [Resend](https://resend.com). Deploy it as an edge function and set these secrets: `RESEND_API_KEY`, `INVITE_FROM`, and `SITE_URL`.

### AI features (optional, off by default)
`supabase/ai-function.ts` is there if you ever want AI suggestions. If you don't set it up, those buttons stay hidden and everything else still works.

---

## Built with
Plain JavaScript, plus [KaTeX](https://katex.org) for math, [Yjs](https://yjs.dev) for live editing, [MathLive](https://cortexjs.io/mathlive/) for the calculator input, [pdf.js](https://mozilla.github.io/pdf.js/) and [mammoth](https://github.com/mwilliamson/mammoth.js) for imports, and Supabase for accounts.

## Found a bug?
Use the **Send feedback** button at the bottom of the sidebar, or open an issue here. I read them.

Made by Smera.

## Security rules (`_headers`)

The site tells browsers to run only the scripts we approved. If you change any inline `<script>` in an `.html` file, or the slides script in `app.js`, run `node update-headers.mjs` before you push. If you forget, that script stops working on the live site.

After changing database rules, add a new step to the end of `setup.sql` and run that step in Supabase.
