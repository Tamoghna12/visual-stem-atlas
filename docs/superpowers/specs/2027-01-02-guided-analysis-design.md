# Guided analysis: design

Status: waiting for approval.

## Why

Many students cannot afford GraphPad Prism and do not program. The person we are designing for does cancer biology research, has data from their own experiments, and wants to understand which test fits which situation, then use it in their work. The tool teaches and analyses in the same place.

## Goals

- A student who starts with a question about their experiment ends with the right test, a figure, and sentences for their thesis.
- They learn why that test fits, and why the obvious alternatives do not.
- The numbers are correct.
- Nothing to install, free, and the data never leaves the computer.

## Not goals

- Matching every feature of GraphPad Prism, or copying its look.
- Designs outside the ones listed below: repeated measures with three or more groups, mixed models, Cox regression, ANCOVA, genomics pipelines.
- Accounts, cloud storage, sharing between users.

## Failures to avoid, even if the code works

- A confident result for a design the tool does not cover. It must say it does not cover it.
- Several wells from one dish counted as several experiments.
- A p-value shown with no effect size, no interval and no plot of the raw points.
- A test chosen by fishing for significance.
- A quiz that has to be finished before any data can be entered.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Guided path (chosen)** | Teaches while the student works | Covers only the designs built |
| Tables first, help panel | Quick for people who know their test | Beginners can still pick the wrong one |
| Course first, tool separate | Teaches the most | Help comes too late for someone with data due |

The user chose the guided path.

## The path

1. **Your experiment.** A few plain questions: what did you measure, what are you comparing, how many groups, is the same mouse, patient or dish measured in every group, what counts as one independent experiment.
2. **Your data.** An editable table shaped by those answers. Paste from Excel or type. One value per independent experiment; technical replicates are entered under it and averaged.
3. **Look first.** Every point plotted, with a plain-words note on spread, skew and outliers. Outliers are pointed out, never removed.
4. **The test.** Which one and why, which ones it is not and why. The student can override, and is told what that assumes.
5. **Result.** What was found in one sentence, then effect size, 95% interval, p-value, and what the result does not show.
6. **Take it with you.** Figure as SVG and as PNG at 300 dpi, a results table, and a methods sentence.

Each step has a worked cancer biology example that can be loaded with one click. A student can go back and change an answer without losing the data. A "Which test when?" page shows the whole decision map and can be read without data.

## What is built, in stages

Each stage is usable on its own.

1. **Comparing groups.** Welch's t test, paired t test, Mann-Whitney, Wilcoxon signed-rank, one-way ANOVA with Tukey or Dunnett, Welch's ANOVA with Games-Howell, Kruskal-Wallis with Dunn.
2. **Two factors** (drug by time, drug by cell line): two-way ANOVA with follow-up comparisons.
3. **Dose-response:** four-parameter logistic curve and IC50 with its interval.
4. **Survival:** Kaplan-Meier and log-rank, reusing the existing calculator.

## Teaching rules

- Plain words first, the statistical term after it.
- Normality checks are shown as information. With very few values they cannot decide anything, and the tool says so.
- When the group sizes make significance impossible (Mann-Whitney with 3 and 3 cannot go below p = 0.1), say so before the test is run.
- Skewed measurements such as tumour volume: explain the log transform, and report it in the methods sentence if used.

## Constraints

- No new dependencies. TypeScript, written into the existing site.
- Calculation code has no DOM access, so it can be tested on its own.
- Data stays in the browser. It is not sent to the MCP server or anywhere else.
- Lives inside the existing Tools page; the current calculators stay.
- Works on a phone, by keyboard, and with a screen reader.

## How we know the numbers are right

Each test is checked against reference values produced with SciPy and statsmodels, including small samples, unequal sizes and ties. The reference values and the script that made them are committed. Where neither library has a test (Dunn), the reference is worked from the published formula. R is not installed on this machine.

Before students are told to rely on it, someone who teaches biostatistics should review the decision map and the wording.

## Calls I made

- The tool sits in the Tools page, not a new address.
- Stage 1 is the comparisons; survival comes last because a working version already exists.
- Data is remembered in this browser between visits, with a "Clear my data" button.
- Outliers are never removed by the tool.

## Left to the builder

File layout, screen design within the site's current style, and the numerical methods for the Tukey, Dunnett and Games-Howell distributions.
