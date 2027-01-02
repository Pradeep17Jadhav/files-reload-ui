# Search engines (SEO)

How people find FilesReload through Google, Bing and others, and what every new page, tool or address has to bring. Read it before you add, rename or
remove a page, and before you change a title, a description or a guide.

## What there is

| Part | Where | By itself? |
| --- | --- | --- |
| Address of the site | `SITE` in `src/app/owner.ts`. Canonical links, sitemap, share picture and structured data need it | Set once |
| One finished HTML file for each page | `scripts/prerender.mjs`, from `PAGES` in `src/app/router.tsx` | Yes |
| Title and description | `PAGES`. A tool takes both from `guide.ts` | Words by hand |
| Canonical link, share tags, structured data | `headOf` in `src/app/seo.ts` | Yes |
| `sitemap.xml`, and its line in `robots.txt` | `scripts/prerender.mjs` | Yes |
| Guide below each tool | `src/tools/<id>/guide.ts`, shown by `src/app/ToolGuide.tsx` | Words by hand |
| Breadcrumbs | `ToolGuide.tsx` for people, `seo.ts` for search engines. Both have to say the same | Yes |
| Picture for shared links | `public/share.png`, 1200 × 630, the same for all pages. It names the groups of tools, so make it again when a group is added | By hand |
| Slash at the end of addresses, and security headers | `vercel.json` | Yes |
| Page for unknown addresses | `dist/404.html`, sent with status 404 and `noindex` | Yes |

Structured data is `WebSite` and `Organization` on the home page, `WebApplication` on tools, and `BreadcrumbList` on tools and on the pages of a group.

## Rules for every page

1. **All text is in the HTML.** Search engines do not click, type or open files. Text that only comes after that does not exist for them. So no
   `lazy` on an `Accordion` with text that should be found, and nothing that waits for an effect or a request.
2. **Title:** of its own, at most 60 letters with ` | FilesReload`, and the words that people search for come first.
3. **Description:** of its own, one or two full sentences about what the page does, at most about 160 letters. Search results cut off the rest.
4. **One `h1`,** and then `h2` and `h3` in order.
5. **Address:** short, lower case, words with `-` between them, a slash at the end. It should stay forever.
6. **Links** to other pages are real links (`<a href>`), not buttons. Every page can be reached by links from the home page or the footer.
7. **True and useful.** Every sentence has to be true for the code. No lists of search words, no text that is the same on many pages, no promises such as
   "best" or "number 1".
8. **The same for everybody.** Never show search engines something that people do not get.
9. **Fast.** The limits of size in `AGENTS.md` count here too, since speed is part of how Google ranks pages.
10. **The tool comes first.** Text for search engines never moves, covers or scrolls a tool that is in use.

## A new tool

1. Choose the `id` in the registry with the words people search for, such as `merge-pdf`. It is the address.
2. Write its `description` in the registry. It is what people read on the cards and above the tool, so keep it to one short sentence.
3. Write `guide.ts`. `src/tools/guide.ts` explains each part, and `merge-pdf` is an example:
   - `title` begins with the exact name of the tool, then other words people search for. At most 46 letters, since the name of the site follows.
   - `description` is what search results show below the title: what the tool does, with formats, sizes and uses that people search for. At most 160 letters.
   - `how` is a heading such as "How to merge PDF files".
   - `steps`: three or four, with the real names of the buttons.
   - `facts`: formats and limits, at least two.
   - `questions`: six to eight, the most important one first, since that one is open. Ask as people type it into Google ("How do I compress a PDF to
     100 KB?"), and begin the answer with the answer. Then one to three sentences more, each with something new: an example, a limit, a tip, or the tool that comes next.
     Use the words that people search for where they fit by themselves. Never repeat a word only for search engines, since they count that as spam. No answer may stand on another tool too.
   - `related`: three or four tools that people need before or after this one. Add the new tool to the guides of those as well, so that links lead to it.
4. A tool without files needs the classes `tool-page` and `workspace`, so that the guide goes away when somebody begins.

The page, its place in the sitemap, the tags and the structured data then come by themselves.

## A new page to read, or a new group

- **Page to read:** an entry in `src/app/infoPages.ts` with its name and description. It gets its address, its link in the footer and its place in the sitemap.
- **Group of tools:** add it to `GROUPS`, with its title and description in `T.group`, and a page in `GroupPage.tsx`. The page needs some words about the
  group of its own, not only the list.
- **Another kind of page:** it has to be in `PAGES`. A page that is not there has no HTML file, is not in the sitemap, and gives a 404. If it has a path of
  parents, add that to `stepsTo` in `seo.ts`.
- **A page that should not be found:** there is none yet. It would need `noindex` in `headOf`, and has to be left out of the sitemap. Do not block it
  in `robots.txt`, since search engines then never see the `noindex`.

## Renaming, moving or removing

- **An address that was published** is known to search engines and to other sites. Avoid changing it. If it has to change, add a permanent redirect from the old
  to the new one under `redirects` in `vercel.json`, and correct `related` in the guides that lead to it.
- **A removed tool** gets a redirect to the closest one, if it really does the same. Otherwise let it be a 404.
- **When the site moves,** change `SITE`, redirect the old domain, and use "Change of address" in Search Console.
- **When a tool changes** what it opens, saves or can do, correct its guide and its description in the same change.

## What we leave out, and why

- **Ratings:** we have none, and made-up ones break the rules of Google.
- **FAQ and how-to markup:** Google no longer shows them for ordinary sites. The questions themselves still help.
- **`keywords` tag:** search engines ignore it.
- **Pages for each search word,** such as one for every size in KB: nearly equal pages count as spam. A question in the guide does it.
- **Outside scripts** for statistics or search engines: they would break the promise that nothing is tracked. Search Console works without one.

## Checks

| Check | What it looks at |
| --- | --- |
| `tests/unit/guides.test.ts` | Every tool has a guide. Lengths, numbers of questions, no answer twice, titles and descriptions of their own, links to real tools, the tags |
| `tests/e2e/guides.spec.ts` | Guide and closed answers are in the HTML. The guide goes away in use, and the tool does not move |
| `tests/unit/hosting.test.ts` | `vercel.json` sends the same security headers as `scripts/headers.mjs` |
| `npm run build` | Sizes, and a warning when `SITE` is missing |

Nothing checks the length of descriptions of pages without a tool, whether the words are true, or redirects. Look at those yourself.

After new pages are published:

1. Open `/sitemap.xml` on the live site and look for the new address. Open the page and check its title, and that an old address leads to the new one.
2. In [Google Search Console](https://search.google.com/search-console), paste the address at the top and press "Request indexing". The sitemap was given to Google
   on 1 January 2027, and is read again by itself. Bing has [Webmaster Tools](https://www.bing.com/webmasters) for the same.
3. After two to four weeks, look at "Performance". For a page that is shown often but rarely opened, improve the title and description. For searches it is found
   with but does not answer, add or change a question.
