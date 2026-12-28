// Saves the last year of GitHub contributions for the footer's graph (site.js
// draws it from assets/github-contributions.json). The daily workflow in
// .github/workflows/github-contributions.yml runs this; to run it by hand:
//
//   GITHUB_TOKEN=$(gh auth token) node tools/github-contributions.mjs
//
// It asks GitHub's GraphQL API for the same calendar the public profile shows
// and writes one count per day, Sunday-first weeks, oldest first.
import { writeFile, readFile } from 'node:fs/promises';

const LOGIN = process.env.GITHUB_LOGIN || 'jmchiang1';
const TOKEN = process.env.GITHUB_TOKEN;
const OUT = new URL('../assets/github-contributions.json', import.meta.url);
if (!TOKEN) { console.error('GITHUB_TOKEN is not set'); process.exit(1); }

const query = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;
const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'portfolio-contributions' },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
});
const body = await res.json();
const cal = body?.data?.user?.contributionsCollection?.contributionCalendar;
if (!res.ok || !cal) { console.error('GitHub said:', res.status, JSON.stringify(body.errors || body)); process.exit(1); }

const days = cal.weeks.flatMap(w => w.contributionDays);
const data = {
    login: LOGIN,
    total: cal.totalContributions,
    start: days[0].date,
    counts: days.map(d => d.contributionCount),
};
const json = JSON.stringify(data) + '\n';
const old = await readFile(OUT, 'utf8').catch(() => '');
if (old === json) { console.log('No change'); process.exit(0); }
await writeFile(OUT, json);
console.log(`${data.total} contributions, ${data.counts.length} days from ${data.start}`);
