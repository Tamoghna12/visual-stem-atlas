import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import {
  ALL_GLOSSARY_TERMS,
  ALL_LEARNING_OBJECTIVES,
  CHAPTER_GUIDES,
  TOTAL_EPISODES_COUNT,
} from '../src/registry/curriculumIndex';
import { EPISODE_EQUATIONS } from '../src/registry/equations';
import { DEBUG_AI_CASES } from '../src/debugAi/debugAiData';
import { CHAPTER_CATALOG, CROSS_SUBJECT_PATHWAYS, SUBJECT_MAP, SUBJECTS } from '../src/registry/subjects';

function escHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
}

function titleFromSlug(slug: string): string {
  return slug
    .split('-')
    .map((w) => (w.length ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function writeOut(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function renderHtmlPage(
  template: string,
  opts: {
    title: string;
    description: string;
    canonicalUrl: string;
    jsonLd: unknown[];
    bodyHtml: string;
  },
): string {
  let html = template;
  const safeTitle = escHtml(opts.title);
  const safeDesc = escHtml(opts.description);
  const safeCanon = escHtml(opts.canonicalUrl);

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${safeDesc}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${safeTitle}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${safeDesc}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${safeTitle}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  );

  const ldScripts = opts.jsonLd
    .map((schema) => `    <script type="application/ld+json">\n${safeJsonLd(schema)}\n    </script>`)
    .join('\n');

  const headInject = [
    `    <link rel="canonical" href="${safeCanon}" />`,
    `    <meta property="og:url" content="${safeCanon}" />`,
    ldScripts,
  ].join('\n');

  html = html.replace('<!--GEO_HEAD-->', headInject);
  html = html.replace(
    '<!--GEO_BODY-->',
    `<article id="seo-prerender" aria-label="Course and reference summary">\n${opts.bodyHtml}\n    </article>`,
  );
  return html;
}

export function geoStaticPlugin(): Plugin {
  let outDir = 'dist';
  let rootDir = process.cwd();

  return {
    name: 'stem3d-geo-static-generator',
    apply: 'build',
    configResolved(cfg) {
      outDir = cfg.build.outDir || 'dist';
      rootDir = cfg.root || process.cwd();
    },
    closeBundle() {
      const distDir = path.resolve(rootDir, outDir);
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;

      const baseTemplate = fs.readFileSync(indexPath, 'utf8');
      const rawSiteUrl =
        process.env.VITE_SITE_URL ||
        (process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
          : process.env.VERCEL_URL
            ? `https://${process.env.VERCEL_URL}`
            : 'https://visual-stem-atlas.org');
      const siteUrl = rawSiteUrl.replace(/\/+$/, '');
      const buildDate = new Date().toISOString().slice(0, 10);
      const liveChapters = CHAPTER_CATALOG.filter((c) => c.status === 'live');

      const sitemapUrls: Array<{ loc: string; priority: string }> = [];
      let htmlPagesCount = 0;

      // 1. Root index.html (Home / 3D Atlas)
      const homeUrl = `${siteUrl}/`;
      sitemapUrls.push({ loc: homeUrl, priority: '1.0' });
      const homeBody = `
      <h1>Visual STEM Atlas (stem·3d) — Interactive 3D Science &amp; Mathematics</h1>
      <p>Free, 100% client-side interactive 3D learning platform covering ${liveChapters.length} chapters and ${TOTAL_EPISODES_COUNT} hands-on episodes across Biology, Biotechnology, Chemistry, Physics, and Mathematics. Every episode pairs a live 3D WebGL simulation with failure-state experimentation and real-world transfer diagnostics.</p>
      <h2>All ${liveChapters.length} Interactive 3D Chapters</h2>
      <ul>
        ${liveChapters
          .map((ch) => {
            const subj = SUBJECT_MAP[ch.subject];
            return `<li><a href="/chapters/${ch.id}/">${escHtml(ch.title)}</a> (${escHtml(subj.name)} · ${escHtml(ch.level)} · ${ch.episodeCount} episodes, ${ch.minutes} min) — ${escHtml(ch.subtitle)}</li>`;
          })
          .join('\n        ')}
      </ul>
      <nav aria-label="Reference resources">
        <a href="/subjects/">Courses &amp; Cross-Subject Pathways</a> |
        <a href="/glossary/">${ALL_GLOSSARY_TERMS.length}-Term STEM Glossary</a> |
        <a href="/learn/">${ALL_LEARNING_OBJECTIVES.length} Learning Objectives</a> |
        <a href="/teach/">Educator Kit &amp; Common Misconceptions</a> |
        <a href="/about/">Scope &amp; Scientific Simplifications</a> |
        <a href="/llms.txt">LLMs Index (Markdown)</a> |
        <a href="/api/catalog.json">Catalog JSON API</a>
      </nav>`;

      writeOut(
        indexPath,
        renderHtmlPage(baseTemplate, {
          title: 'Visual STEM Atlas · Interactive 3D Science & Maths',
          description: `Explore ${liveChapters.length} interactive 3D chapters and ${TOTAL_EPISODES_COUNT} hands-on STEM experiments across Biology, Biotechnology, Chemistry, Physics, and Mathematics.`,
          canonicalUrl: homeUrl,
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'Visual STEM Atlas (stem·3d)',
              url: homeUrl,
              description:
                `Interactive 3D STEM learning atlas with ${liveChapters.length} chapters, ${TOTAL_EPISODES_COUNT} hands-on failure-state simulations, ${ALL_GLOSSARY_TERMS.length} glossary terms, ${DEBUG_AI_CASES.length} anti-sycophancy Debug-the-AI labs, and stateless classroom proof cards.`,
              inLanguage: 'en',
            },
            {
              '@context': 'https://schema.org',
              '@type': 'ItemList',
              name: 'Visual STEM Atlas Interactive 3D Courses',
              numberOfItems: liveChapters.length,
              itemListElement: liveChapters.map((ch, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                url: `${siteUrl}/chapters/${ch.id}/`,
                name: ch.title,
              })),
            },
          ],
          bodyHtml: homeBody,
        }),
      );
      htmlPagesCount++;

      // 2. All 15 Chapter Pages + 62 Episode Pages + 15 Chapter JSON API files
      for (const ch of liveChapters) {
        const subj = SUBJECT_MAP[ch.subject];
        const guide = CHAPTER_GUIDES[ch.id];
        const chapterUrl = `${siteUrl}/chapters/${ch.id}/`;
        sitemapUrls.push({ loc: chapterUrl, priority: '0.9' });

        const episodesData = (guide?.episodes ?? []).map((ep, idx) => {
          const eq = EPISODE_EQUATIONS[`${ch.id}/${ep.episodeId}`];
          return {
            index: idx,
            number: idx + 1,
            id: ep.episodeId,
            label: titleFromSlug(ep.episodeId),
            minutes: ep.minutes,
            objectives: ep.objectives,
            terms: ep.terms,
            formula: eq?.formula ?? null,
            variables: eq?.variables ?? [],
            components: eq?.components ?? [],
            canonicalUrl: `${siteUrl}/chapters/${ch.id}/${ep.episodeId}/`,
            interactiveUrl: `${siteUrl}/?model=${encodeURIComponent(ch.id)}&ep=${idx + 1}`,
          };
        });

        // Chapter JSON API
        writeOut(
          path.join(distDir, 'api', 'chapters', `${ch.id}.json`),
          JSON.stringify(
            {
              id: ch.id,
              subject: ch.subject,
              subjectName: subj.name,
              title: ch.title,
              subtitle: ch.subtitle,
              level: ch.level,
              minutes: ch.minutes,
              episodeCount: ch.episodeCount,
              tags: ch.tags,
              canonicalUrl: chapterUrl,
              interactiveUrl: `${siteUrl}/?model=${encodeURIComponent(ch.id)}&ep=1`,
              embedUrl: `${siteUrl}/?embed=1&model=${encodeURIComponent(ch.id)}`,
              audience: guide?.audience ?? '',
              prerequisites: guide?.prerequisites ?? '',
              standards: guide?.standards ?? '',
              episodes: episodesData,
              glossary: guide?.glossary ?? [],
              misconceptions: guide?.misconceptions ?? [],
              classroomUse: guide?.classroomUse ?? [],
              simplifications: guide?.simplifications ?? [],
            },
            null,
            2,
          ),
        );

        // Chapter HTML Page
        const chapterSchemas: unknown[] = [
          {
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: ch.title,
            description: ch.subtitle,
            url: chapterUrl,
            educationalLevel: ch.level,
            about: subj.name,
            isAccessibleForFree: true,
            inLanguage: 'en',
            provider: {
              '@type': 'Organization',
              name: 'Visual STEM Atlas (stem·3d)',
              url: homeUrl,
            },
            teaches: episodesData.flatMap((e) => e.objectives),
            hasPart: episodesData.map((e) => ({
              '@type': 'LearningResource',
              name: `${ch.title}: Episode ${e.number} — ${e.label}`,
              url: e.canonicalUrl,
              learningResourceType: 'Interactive 3D Simulation',
              interactivityType: 'active',
              timeRequired: `PT${e.minutes}M`,
            })),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Visual STEM Atlas', item: homeUrl },
              { '@type': 'ListItem', position: 2, name: 'Courses', item: `${siteUrl}/subjects/` },
              { '@type': 'ListItem', position: 3, name: ch.title, item: chapterUrl },
            ],
          },
        ];

        if (guide?.misconceptions?.length) {
          chapterSchemas.push({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: guide.misconceptions.map((m) => ({
              '@type': 'Question',
              name: `Common misconception in ${ch.title}: "${m.myth}"`,
              acceptedAnswer: {
                '@type': 'Answer',
                text: m.fact,
              },
            })),
          });
        }

        const chapterBody = `
      <h1>${escHtml(ch.title)} — Interactive 3D ${escHtml(subj.name)} Chapter</h1>
      <p>${escHtml(ch.subtitle)}</p>
      <p><strong>Discipline:</strong> ${escHtml(subj.name)} · <strong>Level:</strong> ${escHtml(ch.level)} · <strong>Duration:</strong> ${ch.minutes} minutes · <strong>Standards:</strong> ${escHtml(guide?.standards ?? '')}</p>
      <p><a href="/?model=${encodeURIComponent(ch.id)}&amp;ep=1">Launch Interactive 3D Simulation →</a></p>
      <h2>Episodes (${episodesData.length})</h2>
      <ol>
        ${episodesData
          .map(
            (e) => `<li>
          <h3><a href="/chapters/${ch.id}/${e.id}/">Episode ${e.number}: ${escHtml(e.label)}</a> (${e.minutes} min)</h3>
          ${e.formula ? `<p><strong>Key Equation:</strong> <code>${escHtml(e.formula)}</code></p>` : ''}
          <ul>${e.objectives.map((o) => `<li>${escHtml(o)}</li>`).join('')}</ul>
        </li>`,
          )
          .join('\n        ')}
      </ol>
      ${
        guide?.misconceptions?.length
          ? `<h2>Common Misconceptions Addressed</h2>
      <dl>${guide.misconceptions
        .map((m) => `<dt>${escHtml(m.myth)}</dt><dd>${escHtml(m.fact)}</dd>`)
        .join('')}</dl>`
          : ''
      }
      ${
        guide?.glossary?.length
          ? `<h2>Key Glossary Terms</h2>
      <dl>${guide.glossary.map((g) => `<dt>${escHtml(g.term)}</dt><dd>${escHtml(g.def)}</dd>`).join('')}</dl>`
          : ''
      }`;

        writeOut(
          path.join(distDir, 'chapters', ch.id, 'index.html'),
          renderHtmlPage(baseTemplate, {
            title: `${ch.title} · 3D ${subj.name} Simulation · Visual STEM Atlas`,
            description: `${ch.subtitle} Interactive 3D walkthrough with ${ch.episodeCount} hands-on labs and real-world diagnostics.`,
            canonicalUrl: chapterUrl,
            jsonLd: chapterSchemas,
            bodyHtml: chapterBody,
          }),
        );
        htmlPagesCount++;

        // Individual Episode HTML Pages (62 total)
        for (const ep of episodesData) {
          sitemapUrls.push({ loc: ep.canonicalUrl, priority: '0.8' });
          const epBody = `
      <h1>${escHtml(ch.title)} · Episode ${ep.number}: ${escHtml(ep.label)}</h1>
      <p>Interactive 3D ${escHtml(subj.name)} simulation (${ep.minutes} minutes). <a href="/chapters/${ch.id}/">Back to ${escHtml(ch.title)}</a>.</p>
      ${ep.formula ? `<p><strong>Governing Formula:</strong> <code>${escHtml(ep.formula)}</code></p>` : ''}
      ${
        ep.variables.length
          ? `<h2>Variables &amp; Meaning</h2><ul>${ep.variables
              .map((v) => `<li><strong>${escHtml(v.sym)}:</strong> ${escHtml(v.desc)}</li>`)
              .join('')}</ul>`
          : ''
      }
      <h2>Learning Objectives</h2>
      <ul>${ep.objectives.map((o) => `<li>${escHtml(o)}</li>`).join('')}</ul>
      ${
        ep.components.length
          ? `<h2>3D Simulation Components</h2><ul>${ep.components.map((c) => `<li>${escHtml(c)}</li>`).join('')}</ul>`
          : ''
      }
      <p><strong>Key Terms:</strong> ${ep.terms.map(escHtml).join(', ')}</p>`;

          writeOut(
            path.join(distDir, 'chapters', ch.id, ep.id, 'index.html'),
            renderHtmlPage(baseTemplate, {
              title: `${ep.label} · ${ch.title} (3D Lab) · Visual STEM Atlas`,
              description: `${ep.objectives[0] ?? ch.subtitle} Explore the live 3D simulation in Visual STEM Atlas.`,
              canonicalUrl: ep.canonicalUrl,
              jsonLd: [
                {
                  '@context': 'https://schema.org',
                  '@type': 'LearningResource',
                  name: `${ch.title} — Episode ${ep.number}: ${ep.label}`,
                  description: ep.objectives.join(' '),
                  url: ep.canonicalUrl,
                  learningResourceType: 'Interactive 3D Simulation',
                  interactivityType: 'active',
                  educationalLevel: ch.level,
                  about: subj.name,
                  timeRequired: `PT${ep.minutes}M`,
                  isAccessibleForFree: true,
                  keywords: ep.terms.join(', '),
                  isPartOf: { '@type': 'Course', name: ch.title, url: chapterUrl },
                },
                {
                  '@context': 'https://schema.org',
                  '@type': 'BreadcrumbList',
                  itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Visual STEM Atlas', item: homeUrl },
                    { '@type': 'ListItem', position: 2, name: ch.title, item: chapterUrl },
                    { '@type': 'ListItem', position: 3, name: ep.label, item: ep.canonicalUrl },
                  ],
                },
              ],
              bodyHtml: epBody,
            }),
          );
          htmlPagesCount++;
        }
      }

      // 3. Static Reference Pages (/glossary/, /learn/, /teach/, /subjects/, /about/, /spark/)
      const glossaryUrl = `${siteUrl}/glossary/`;
      sitemapUrls.push({ loc: glossaryUrl, priority: '0.85' });
      writeOut(
        path.join(distDir, 'glossary', 'index.html'),
        renderHtmlPage(baseTemplate, {
          title: `STEM Glossary (${ALL_GLOSSARY_TERMS.length} Terms) · Visual STEM Atlas`,
          description: `Plain-English definitions of ${ALL_GLOSSARY_TERMS.length} core concepts across Biology, Biotechnology, Chemistry, Physics, and Mathematics with direct 3D simulation links.`,
          canonicalUrl: glossaryUrl,
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'DefinedTermSet',
              name: 'Visual STEM Atlas Glossary',
              url: glossaryUrl,
              hasDefinedTerm: ALL_GLOSSARY_TERMS.map((g) => ({
                '@type': 'DefinedTerm',
                name: g.term,
                description: g.def,
                inDefinedTermSet: glossaryUrl,
                url: `${siteUrl}/chapters/${g.chapterId}/`,
              })),
            },
          ],
          bodyHtml: `
      <h1>Visual STEM Atlas Glossary (${ALL_GLOSSARY_TERMS.length} Terms)</h1>
      <dl>
        ${ALL_GLOSSARY_TERMS.map(
          (g) =>
            `<dt>${escHtml(g.term)} (${escHtml(g.subjectName)})</dt><dd>${escHtml(g.def)} — <a href="/chapters/${g.chapterId}/">${escHtml(g.chapterTitle)}</a></dd>`,
        ).join('\n        ')}
      </dl>`,
        }),
      );
      htmlPagesCount++;

      const learnUrl = `${siteUrl}/learn/`;
      sitemapUrls.push({ loc: learnUrl, priority: '0.8' });
      writeOut(
        path.join(distDir, 'learn', 'index.html'),
        renderHtmlPage(baseTemplate, {
          title: `Learning Objectives (${ALL_LEARNING_OBJECTIVES.length} Episodes) · Visual STEM Atlas`,
          description:
            'Complete measurable learning objectives across all 15 interactive 3D STEM chapters and 62 episodes.',
          canonicalUrl: learnUrl,
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'WebPage',
              name: 'Visual STEM Atlas Learning Objectives',
              url: learnUrl,
            },
          ],
          bodyHtml: `
      <h1>Learning Objectives Across All 5 STEM Disciplines</h1>
      ${ALL_LEARNING_OBJECTIVES.map(
        (item) => `<section>
        <h2><a href="/chapters/${item.chapterId}/${item.episodeId}/">${escHtml(item.chapterTitle)} · Ep ${item.episodeNumber} (${escHtml(titleFromSlug(item.episodeId))})</a></h2>
        <ul>${item.objectives.map((o) => `<li>${escHtml(o)}</li>`).join('')}</ul>
      </section>`,
      ).join('\n      ')}`,
        }),
      );
      htmlPagesCount++;

      const allMyths = liveChapters.flatMap((ch) =>
        (CHAPTER_GUIDES[ch.id]?.misconceptions ?? []).map((m) => ({
          chapterId: ch.id,
          chapterTitle: ch.title,
          ...m,
        })),
      );
      const teachUrl = `${siteUrl}/teach/`;
      sitemapUrls.push({ loc: teachUrl, priority: '0.8' });
      writeOut(
        path.join(distDir, 'teach', 'index.html'),
        renderHtmlPage(baseTemplate, {
          title: 'Educator Kit, Classroom Assignments & Misconceptions · Visual STEM Atlas',
          description:
            'Build distraction-free 3D STEM assignments with verifiable client-side Proof Cards, iframe embeds, and misconception guides.',
          canonicalUrl: teachUrl,
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: allMyths.map((m) => ({
                '@type': 'Question',
                name: `${m.chapterTitle} misconception: "${m.myth}"`,
                acceptedAnswer: { '@type': 'Answer', text: m.fact },
              })),
            },
          ],
          bodyHtml: `
      <h1>Educator Kit &amp; Common STEM Misconceptions</h1>
      <p>Create zero-login Classroom Focus Mode links (?assign=v1.&lt;payload&gt;) and verify student Completion Proof Cards offline.</p>
      <h2>Common Student Misconceptions Across 15 Chapters</h2>
      <dl>${allMyths
        .map(
          (m) =>
            `<dt>${escHtml(m.chapterTitle)}: ${escHtml(m.myth)}</dt><dd>${escHtml(m.fact)}</dd>`,
        )
        .join('')}</dl>`,
        }),
      );
      htmlPagesCount++;

      const subjectsUrl = `${siteUrl}/subjects/`;
      sitemapUrls.push({ loc: subjectsUrl, priority: '0.85' });
      writeOut(
        path.join(distDir, 'subjects', 'index.html'),
        renderHtmlPage(baseTemplate, {
          title: 'All 15 Interactive 3D STEM Courses & Pathways · Visual STEM Atlas',
          description:
            'Browse all 15 interactive 3D courses across Biology, Biotechnology, Chemistry, Physics, and Mathematics.',
          canonicalUrl: subjectsUrl,
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'CollectionPage',
              name: 'Visual STEM Atlas Courses & Pathways',
              url: subjectsUrl,
            },
          ],
          bodyHtml: `
      <h1>Courses &amp; Cross-Subject Learning Pathways</h1>
      <ul>${liveChapters
        .map((ch) => `<li><a href="/chapters/${ch.id}/">${escHtml(ch.title)}</a> — ${escHtml(ch.subtitle)}</li>`)
        .join('')}</ul>
      <h2>Cross-Subject Pathways</h2>
      ${CROSS_SUBJECT_PATHWAYS.map(
        (p) => `<section><h3>${escHtml(p.title)}</h3><p>${escHtml(p.summary)}</p><ol>${p.steps
          .map((s) => `<li><a href="/chapters/${s.chapterId}/">${escHtml(s.chapterId)}</a>: ${escHtml(s.note)}</li>`)
          .join('')}</ol></section>`,
      ).join('')}`,
        }),
      );
      htmlPagesCount++;

      const aboutUrl = `${siteUrl}/about/`;
      sitemapUrls.push({ loc: aboutUrl, priority: '0.6' });
      writeOut(
        path.join(distDir, 'about', 'index.html'),
        renderHtmlPage(baseTemplate, {
          title: 'About, Scope & Model Simplifications · Visual STEM Atlas',
          description:
            'Pedagogical scope, target audience, scientific accuracy, and explicit model simplifications in Visual STEM Atlas.',
          canonicalUrl: aboutUrl,
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'AboutPage',
              name: 'About Visual STEM Atlas',
              url: aboutUrl,
            },
          ],
          bodyHtml: `
      <h1>About Visual STEM Atlas (stem·3d)</h1>
      <p>Visual STEM Atlas is an open, 100% client-side interactive 3D science and mathematics learning platform built with Three.js and TypeScript. Zero sign-ups, zero tracking, offline-capable local mastery tracking.</p>
      <h2>Explicit Scientific Model Simplifications</h2>
      <ul>${liveChapters
        .flatMap((ch) =>
          (CHAPTER_GUIDES[ch.id]?.simplifications ?? []).map(
            (s) => `<li><strong>${escHtml(ch.title)}:</strong> ${escHtml(s)}</li>`,
          ),
        )
        .join('')}</ul>`,
        }),
      );
      htmlPagesCount++;

      const sparkUrl = `${siteUrl}/spark/`;
      sitemapUrls.push({ loc: sparkUrl, priority: '0.7' });
      writeOut(
        path.join(distDir, 'spark', 'index.html'),
        renderHtmlPage(baseTemplate, {
          title: 'Daily 60-Second 3D Science Spark · Visual STEM Atlas',
          description:
            `A daily 60-second interactive 3D STEM tuning puzzle rotating across all ${liveChapters.length} chapters.`,
          canonicalUrl: sparkUrl,
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'LearningResource',
              name: 'Daily 60-Second 3D Science Spark',
              url: sparkUrl,
              interactivityType: 'active',
            },
          ],
          bodyHtml: `<h1>Daily 60-Second 3D Science Spark</h1><p>Tune a live 3D simulation each day to hit a real-world scientific target across Biology, Biotechnology, Chemistry, Physics, and Mathematics.</p>`,
        }),
      );
      htmlPagesCount++;

      const debugAiUrl = `${siteUrl}/debug-ai/`;
      sitemapUrls.push({ loc: debugAiUrl, priority: '0.8' });
      writeOut(
        path.join(distDir, 'debug-ai', 'index.html'),
        renderHtmlPage(baseTemplate, {
          title: 'Debug the AI Tutor · Anti-Sycophancy 3D STEM Labs',
          description:
            `Expose ${DEBUG_AI_CASES.length} confident-sounding AI physics, chemistry, biology, biotech, and math hallucinations using live interactive 3D simulations.`,
          canonicalUrl: debugAiUrl,
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'LearningResource',
              name: 'Debug the AI Tutor — Anti-Sycophancy & AI Literacy STEM Challenges',
              url: debugAiUrl,
              interactivityType: 'active',
              educationalUse: 'Critical thinking, AI literacy, misconception repair',
            },
          ],
          bodyHtml: `
      <h1>Debug the AI Tutor — ${DEBUG_AI_CASES.length} Anti-Sycophancy 3D Labs</h1>
      <p>Challenge realistic, confident-sounding AI tutor hallucinations and sycophancy traps across Mathematics, Physics, Chemistry, Biology, and Biotechnology using live 3D evidence.</p>
      <ul>
        ${DEBUG_AI_CASES.map(
          (c) => `<li><strong>${escHtml(c.title)}</strong> (${escHtml(SUBJECT_MAP[c.subject].name)} · ${escHtml(c.trapType)}) — Student: ${escHtml(c.studentPrompt)} | Suspicious AI Claim: ${escHtml(c.aiClaim)} | Governing Law: <code>${escHtml(c.equation)}</code> | <a href="/chapters/${c.chapterId}/">Open 3D Lab</a></li>`,
        ).join('\n        ')}
      </ul>`,
        }),
      );
      htmlPagesCount++;

      // 4. Static JSON API (/api/catalog.json & /api/glossary.json)
      writeOut(
        path.join(distDir, 'api', 'catalog.json'),
        JSON.stringify(
          {
            name: 'Visual STEM Atlas (stem·3d)',
            version: '2.1.0',
            generatedAt: buildDate,
            siteUrl,
            debugAiUrl,
            stats: {
              subjects: SUBJECTS.length,
              chapters: liveChapters.length,
              episodes: TOTAL_EPISODES_COUNT,
              glossaryTerms: ALL_GLOSSARY_TERMS.length,
              debugAiCases: DEBUG_AI_CASES.length,
            },
            deepLinkSpec: {
              chapterPage: `${siteUrl}/chapters/{chapterId}/`,
              episodePage: `${siteUrl}/chapters/{chapterId}/{episodeId}/`,
              interactiveDirect: `${siteUrl}/?model={chapterId}&ep={1..N}`,
              formulaSandbox: `${siteUrl}/?sandbox=1&model={chapterId}`,
              debugAiLab: `${siteUrl}/debug-ai/`,
              dailySpark: `${siteUrl}/spark/`,
              iframeEmbed: `${siteUrl}/?embed=1&model={chapterId}`,
              classroomFocus: `${siteUrl}/?assign=v1.{base64urlJsonPayload}`,
            },
            subjects: SUBJECTS,
            pathways: CROSS_SUBJECT_PATHWAYS,
            chapters: liveChapters.map((ch) => ({
              id: ch.id,
              subject: ch.subject,
              title: ch.title,
              subtitle: ch.subtitle,
              level: ch.level,
              minutes: ch.minutes,
              episodeCount: ch.episodeCount,
              canonicalUrl: `${siteUrl}/chapters/${ch.id}/`,
              apiUrl: `${siteUrl}/api/chapters/${ch.id}.json`,
              interactiveUrl: `${siteUrl}/?model=${encodeURIComponent(ch.id)}&ep=1`,
              sandboxUrl: `${siteUrl}/?sandbox=1&model=${encodeURIComponent(ch.id)}`,
              embedUrl: `${siteUrl}/?embed=1&model=${encodeURIComponent(ch.id)}`,
              episodeIds: (CHAPTER_GUIDES[ch.id]?.episodes ?? []).map((e) => e.episodeId),
            })),
          },
          null,
          2,
        ),
      );

      writeOut(
        path.join(distDir, 'api', 'glossary.json'),
        JSON.stringify(
          {
            name: 'Visual STEM Atlas Glossary',
            generatedAt: buildDate,
            count: ALL_GLOSSARY_TERMS.length,
            terms: ALL_GLOSSARY_TERMS.map((g) => ({
              ...g,
              chapterUrl: `${siteUrl}/chapters/${g.chapterId}/`,
            })),
          },
          null,
          2,
        ),
      );

      // 5. llms.txt & llms-full.txt (AI Agent Discovery Standard)
      const llmsTxt = [
        '# Visual STEM Atlas (stem·3d)',
        '',
        `> Free, 100% client-side interactive 3D STEM learning atlas covering ${liveChapters.length} chapters, ${TOTAL_EPISODES_COUNT} hands-on failure-state simulations, ${ALL_GLOSSARY_TERMS.length} plain-English glossary definitions, ${DEBUG_AI_CASES.length} anti-sycophancy Debug-the-AI labs, and stateless classroom assignments across Biology, Biotechnology, Chemistry, Physics, and Mathematics.`,
        '',
        '## Machine-Readable Endpoints',
        `- [Full Curriculum Compendium (Markdown)](${siteUrl}/llms-full.txt): Complete text of all ${liveChapters.length} chapters, ${TOTAL_EPISODES_COUNT} episode objectives, equations, ${ALL_GLOSSARY_TERMS.length} glossary terms, misconceptions, and ${DEBUG_AI_CASES.length} Debug-the-AI cases.`,
        `- [Catalog JSON API](${siteUrl}/api/catalog.json): Structured index of all subjects, chapters, episode IDs, and deep-link templates.`,
        `- [Glossary JSON API](${siteUrl}/api/glossary.json): All ${ALL_GLOSSARY_TERMS.length} STEM glossary terms with chapter links.`,
        '',
        '## Deep-Link Protocol for AI Tutors & Search Citations',
        `- Guided 3D Episode: \`${siteUrl}/chapters/{chapterId}/{episodeId}/\` or \`${siteUrl}/?model={chapterId}&ep={1..N}\``,
        `- Instant 3D Formula Sandbox (homework sanity-checker): \`${siteUrl}/?sandbox=1&model={chapterId}\``,
        `- Anti-Sycophancy Debug-the-AI Lab: \`${siteUrl}/debug-ai/\``,
        `- Daily 60-Second 3D Spark: \`${siteUrl}/spark/\``,
        `- Clean Iframe Embed: \`${siteUrl}/?embed=1&model={chapterId}\``,
        `- Stateless Classroom Assignment: \`${siteUrl}/?assign=v1.{base64urlPayload}\``,
        '',
        `## Interactive 3D Chapters (${liveChapters.length} Live)`,
        ...liveChapters.map(
          (ch) =>
            `- [${ch.title}](${siteUrl}/chapters/${ch.id}/) (${SUBJECT_MAP[ch.subject].name} · ${ch.level} · ${ch.episodeCount} episodes): ${ch.subtitle} [Sandbox](${siteUrl}/?sandbox=1&model=${ch.id})`,
        ),
        '',
        '## Reference Pages',
        `- [All Courses & Cross-Subject Pathways](${siteUrl}/subjects/)`,
        `- [STEM Glossary (${ALL_GLOSSARY_TERMS.length} Terms)](${siteUrl}/glossary/)`,
        `- [Learning Objectives (${ALL_LEARNING_OBJECTIVES.length} Episodes)](${siteUrl}/learn/)`,
        `- [Educator Kit & Misconceptions](${siteUrl}/teach/)`,
        `- [Debug the AI Tutor (${DEBUG_AI_CASES.length} Cases)](${siteUrl}/debug-ai/)`,
        `- [Daily 60-Second 3D Spark](${siteUrl}/spark/)`,
        `- [About & Model Simplifications](${siteUrl}/about/)`,
        '',
      ].join('\n');
      writeOut(path.join(distDir, 'llms.txt'), llmsTxt);

      const llmsFullLines: string[] = [
        '# Visual STEM Atlas (stem·3d) — Full Curriculum Compendium',
        '',
        `Canonical Site: ${siteUrl}/`,
        `Generated: ${buildDate} | ${liveChapters.length} Chapters | ${TOTAL_EPISODES_COUNT} Episodes | ${ALL_GLOSSARY_TERMS.length} Glossary Terms`,
        '',
      ];

      for (const ch of liveChapters) {
        const subj = SUBJECT_MAP[ch.subject];
        const guide = CHAPTER_GUIDES[ch.id];
        llmsFullLines.push(`## ${ch.title} (${subj.name} · ${ch.level})`);
        llmsFullLines.push(`URL: ${siteUrl}/chapters/${ch.id}/ | Direct 3D: ${siteUrl}/?model=${ch.id}&ep=1`);
        llmsFullLines.push(`Summary: ${ch.subtitle}`);
        if (guide) {
          llmsFullLines.push(`Audience: ${guide.audience} | Standards: ${guide.standards}`);
          llmsFullLines.push('');
          llmsFullLines.push('### Episodes');
          for (let i = 0; i < guide.episodes.length; i++) {
            const ep = guide.episodes[i];
            const eq = EPISODE_EQUATIONS[`${ch.id}/${ep.episodeId}`];
            llmsFullLines.push(
              `- **Ep ${i + 1}: ${titleFromSlug(ep.episodeId)}** (${siteUrl}/chapters/${ch.id}/${ep.episodeId}/)`,
            );
            if (eq?.formula) llmsFullLines.push(`  - Equation: \`${eq.formula}\``);
            for (const obj of ep.objectives) llmsFullLines.push(`  - Objective: ${obj}`);
          }
          if (guide.misconceptions.length) {
            llmsFullLines.push('');
            llmsFullLines.push('### Common Misconceptions');
            for (const m of guide.misconceptions) {
              llmsFullLines.push(`- **Myth:** ${m.myth} → **Fact:** ${m.fact}`);
            }
          }
        }
        llmsFullLines.push('');
      }

      llmsFullLines.push(`## Debug the AI (${DEBUG_AI_CASES.length} Anti-Sycophancy Cases)`);
      for (const c of DEBUG_AI_CASES) {
        llmsFullLines.push(
          `- **${c.title}** (${SUBJECT_MAP[c.subject].name} · ${c.trapType}): Student asked ${c.studentPrompt} | Suspicious AI Claim: ${c.aiClaim} | Equation: \`${c.equation}\` | Sandbox: ${siteUrl}/?sandbox=1&model=${c.chapterId}`,
        );
      }
      llmsFullLines.push('');

      llmsFullLines.push('## Complete STEM Glossary');
      for (const g of ALL_GLOSSARY_TERMS) {
        llmsFullLines.push(`- **${g.term}** (${g.subjectName}, ${g.chapterTitle}): ${g.def}`);
      }
      llmsFullLines.push('');
      writeOut(path.join(distDir, 'llms-full.txt'), llmsFullLines.join('\n'));

      // 6. robots.txt & sitemap.xml
      const robotsTxt = [
        'User-agent: *',
        'Allow: /',
        '',
        '# Explicitly welcome AI search & citation crawlers',
        'User-agent: OAI-SearchBot',
        'Allow: /',
        '',
        'User-agent: ChatGPT-User',
        'Allow: /',
        '',
        'User-agent: PerplexityBot',
        'Allow: /',
        '',
        'User-agent: Claude-SearchBot',
        'Allow: /',
        '',
        'User-agent: Claude-User',
        'Allow: /',
        '',
        `Sitemap: ${siteUrl}/sitemap.xml`,
        `# LLM Discovery Index: ${siteUrl}/llms.txt`,
        '',
      ].join('\n');
      writeOut(path.join(distDir, 'robots.txt'), robotsTxt);

      const sitemapXml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...sitemapUrls.map(
          (u) =>
            `  <url>\n    <loc>${escHtml(u.loc)}</loc>\n    <lastmod>${buildDate}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`,
        ),
        '</urlset>',
        '',
      ].join('\n');
      writeOut(path.join(distDir, 'sitemap.xml'), sitemapXml);

      console.log(
        `[geo] Generated ${htmlPagesCount} static HTML pages, ${liveChapters.length + 2} JSON API files, llms.txt, llms-full.txt, sitemap.xml (${sitemapUrls.length} URLs), robots.txt`,
      );
    },
  };
}
