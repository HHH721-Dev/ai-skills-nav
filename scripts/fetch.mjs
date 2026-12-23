// 每日更新 data.json：GitHub 搜索 API 拉 topic:agent-skills / claude-skills / claude-code-skills 的高星仓库
import fs from 'node:fs';

const TOKENS = ['agent-skills', 'claude-skills', 'claude-code-skills'];
const HDR = { 'Accept': 'application/vnd.github+json', 'User-Agent': 'skills-nav' };
if (process.env.GITHUB_TOKEN) HDR.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;

const seen = new Map();
for (const t of TOKENS) {
  const url = `https://api.github.com/search/repositories?q=stars:>50+topic:${t}&sort=stars&order=desc&per_page=100`;
  const r = await fetch(url, { headers: HDR });
  if (!r.ok) { console.error(t, r.status, await r.text()); continue; }
  const d = await r.json();
  for (const it of d.items || []) {
    const key = it.full_name.toLowerCase();
    const rec = {
      full_name: it.full_name, description: it.description || '', stargazers_count: it.stargazers_count,
      forks_count: it.forks_count, pushed_at: it.pushed_at, html_url: it.html_url,
      language: it.language || '', license: it.license?.spdx_id || '', owner: it.owner.login,
      topics: (it.topics || []).filter(x => !TOKENS.includes(x)).slice(0, 8),
    };
    if (seen.has(key)) { rec.topics = [...new Set([...seen.get(key).topics, ...rec.topics])].slice(0, 8); }
    seen.set(key, rec);
  }
  await new Promise(r => setTimeout(r, 800));
}
const repos = [...seen.values()].sort((a, b) => b.stargazers_count - a.stargazers_count);
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(new URL('../data.json', import.meta.url), JSON.stringify({ updated: today, count: repos.length, repos },
  null, 0));
console.log('repos:', repos.length);
