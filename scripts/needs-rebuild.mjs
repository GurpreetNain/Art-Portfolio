// Used by the daily GitHub check. Compares the essays on Substack with the ones
// the live site already shows, and writes changed=true|false for the workflow.
// If anything can't be reached it says "true", so the site never goes stale.
import fs from 'node:fs';
import site from '../site.config.mjs';

const say = (changed, why) => {
  console.log(`${changed ? 'Rebuild' : 'No rebuild'}: ${why}`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
};

const links = (xml) =>
  [...xml.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map((m) => m[1].trim()).slice(0, 12);

try {
  const feed = await fetch(`${site.substack.replace(/\/$/, '')}/feed`, {
    signal: AbortSignal.timeout(20000),
    headers: { 'user-agent': 'portfolio-site-check' },
  });
  if (!feed.ok) throw new Error(`feed answered ${feed.status}`);
  const onSubstack = links(await feed.text());

  const base = (process.env.SITE_URL || site.url).replace(/\/$/, '');
  const live = await fetch(`${base}/reading-room.txt`, { signal: AbortSignal.timeout(20000) });
  if (!live.ok) throw new Error(`live site answered ${live.status}`);
  const onSite = new Set((await live.text()).split('\n').map((s) => s.trim()).filter(Boolean));

  const fresh = onSubstack.filter((l) => !onSite.has(l));
  if (fresh.length) say(true, `${fresh.length} new essay(s): ${fresh.join(', ')}`);
  else say(false, 'the Reading Room is already up to date.');
} catch (err) {
  say(true, `couldn't compare (${err.message}), rebuilding to be safe.`);
}
