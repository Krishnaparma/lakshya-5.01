// GitHub public API: profile + repos -> skill detection -> match score.
const API = 'https://api.github.com'
const token = import.meta.env.VITE_GITHUB_TOKEN

async function gh(path) {
  const headers = { Accept: 'application/vnd.github+json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${API}${path}`, { headers })
  if (!res.ok) {
    if (res.status === 404) throw new Error('GitHub user not found')
    if (res.status === 403) throw new Error('GitHub rate limit hit — try again in a minute')
    throw new Error(`GitHub error ${res.status}`)
  }
  return res.json()
}

/* Skill detection dictionary: canonical skill -> evidence rules */
const MATCHERS = {
  Python: { langs: ['Python'], topics: ['python'], words: ['python', 'pandas', 'numpy', 'scikit', 'jupyter', 'ipynb'] },
  'Jupyter Notebook': { topics: ['jupyter-notebook', 'jupyter'], words: ['jupyter', 'ipynb', 'notebook'] },
  'Data Analysis': { topics: ['data-science', 'data-analysis'], words: ['data analysis', 'pandas', 'numpy', 'jupyter', 'ipynb'] },
  SQL: { topics: ['sql', 'postgres', 'mysql', 'sqlite', 'database'], words: ['sql', 'postgres', 'mysql', 'database schema'] },
  'REST APIs': { topics: ['rest-api', 'api'], words: ['rest api', 'restful', 'fastapi', 'express', 'endpoint'] },
  Git: { minRepos: 3, words: ['git'] },
  'Data Structures': { words: ['data structure', 'leetcode', 'algorithm', 'dsa', 'system design'] },
  'Problem Solving': { words: ['competitive programming', 'problem solving', 'leetcode'] },
  React: { topics: ['react', 'reactjs', 'nextjs'], words: ['react', 'next.js'] },
  Docker: { topics: ['docker', 'containerization'], words: ['dockerfile', 'docker compose', 'docker-compose'] },
  AWS: { topics: ['aws', 'cloud'], words: ['aws', 'ec2', 's3', 'lambda'] },
  'CI/CD': { topics: ['ci-cd', 'github-actions', 'devops'], words: ['github actions', 'jenkins', 'pipeline', 'ci/cd'] },
  Testing: { topics: ['testing', 'jest', 'pytest'], words: ['jest', 'pytest', 'unit test', 'testing'] },
  'One language (Java/Python/JS)': {
    langs: ['Java', 'JavaScript', 'TypeScript', 'Python', 'C++'],
    words: ['java', 'javascript', 'typescript'],
  },
  PyTorch: { topics: ['pytorch', 'deep-learning'], words: ['pytorch', 'torch'] },
  TensorFlow: { topics: ['tensorflow'], words: ['tensorflow'] },
  Statistics: { topics: ['statistics'], words: ['statistics', 'regression', 'probability'] },
  Pandas: { words: ['pandas', 'dataframe'] },
  'Data Visualization': { topics: ['visualization', 'matplotlib', 'plotly'], words: ['matplotlib', 'plotly', 'seaborn', 'dashboard'] },
  Excel: { words: ['excel', 'spreadsheet'] },
  'C#': { langs: ['C#'], topics: ['unity'], words: ['unity', 'c#'] },
  'Unity or Unreal': { topics: ['unity', 'unreal-engine', 'game-dev'], words: ['unity', 'unreal'] },
  '3D Math': { words: ['vector3', 'quaternion', 'linear algebra', '3d math'] },
  'Gameplay Programming': { topics: ['game', 'game-development'], words: ['gameplay', 'game engine'] },
  'C++': { langs: ['C++'], words: ['c++'] },
  'LLM APIs / RAG': { topics: ['llm', 'rag', 'generative-ai'], words: ['llm', 'rag', 'langchain', 'openai', 'embedding'] },
  'Vector databases': { topics: ['vector-database', 'qdrant', 'pinecone'], words: ['pinecone', 'qdrant', 'weaviate', 'chromadb'] },
  MLflow: { topics: ['mlflow', 'mlops'], words: ['mlflow', 'mlops'] },
  'AWS/GCP': { topics: ['gcp', 'google-cloud'], words: ['gcp', 'google cloud'] },
  Kafka: { topics: ['kafka'], words: ['kafka'] },
  Redis: { topics: ['redis'], words: ['redis'] },
  'Spring Boot': { topics: ['spring-boot', 'java'], words: ['spring boot', 'springboot'] },
  'Payment gateways': { words: ['payment', 'razorpay', 'stripe', 'upi'] },
  'Power BI': { topics: ['power-bi'], words: ['power bi', 'powerbi'] },
  Tableau: { topics: ['tableau'], words: ['tableau'] },
  Blender: { topics: ['blender'], words: ['blender'] },
  'System Design': { words: ['system design', 'scalable', 'microservices'] },
  'Kubernetes': { topics: ['kubernetes', 'k8s'], words: ['kubernetes', 'k8s'] },
}

function detectFromEvidence(evidence) {
  const text = evidence.text.toLowerCase()
  const langs = new Set(evidence.langs.map((l) => l.toLowerCase()))
  const topics = new Set(evidence.topics.map((t) => t.toLowerCase()))
  const found = new Set()

  for (const [skill, rule] of Object.entries(MATCHERS)) {
    let hit = false
    if (rule.langs && rule.langs.some((l) => langs.has(l.toLowerCase()))) hit = true
    if (!hit && rule.topics && rule.topics.some((t) => topics.has(t.toLowerCase()))) hit = true
    if (!hit && rule.words && rule.words.some((w) => text.includes(w))) hit = true
    if (!hit && rule.minRepos && evidence.repoCount >= rule.minRepos && skill === 'Git') hit = true
    if (hit) found.add(skill)
  }
  return [...found]
}

/** Fetch a GitHub user's public data and derive likely skills. */
export async function detectGithubSkills(username) {
  const raw = String(username || '').trim()
  const name = raw
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^@/, '')
    .split(/[/?#]/)[0]
  if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(name)) {
    throw new Error('Enter a valid GitHub username or profile URL.')
  }
  const user = await gh(`/users/${name}`)
  const repos = await gh(`/users/${name}/repos?per_page=100&sort=updated`)

  // language + topic frequency
  const langCount = {}
  const topics = new Set()
  for (const r of repos) {
    if (r.language) langCount[r.language] = (langCount[r.language] || 0) + 1
    ;(r.topics || []).forEach((t) => topics.add(t))
  }

  // README keywords from the most recent repos (capped for rate limits)
  const top = repos.filter((r) => !r.fork).slice(0, 6)
  const readmes = await Promise.all(
    top.map((r) =>
      fetch(`${API}/repos/${r.full_name}/readme`, {
        headers: {
          Accept: 'application/vnd.github.raw+json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      })
        .then((res) => (res.ok ? res.text() : ''))
        .catch(() => '')
    )
  )

  const evidence = {
    text: [
      ...repos.map((r) => `${r.name} ${r.description || ''} ${(r.topics || []).join(' ')}`),
      ...readmes,
    ].join(' '),
    langs: Object.keys(langCount),
    topics: [...topics],
    repoCount: repos.length,
  }

  const detected = detectFromEvidence(evidence)

  // Conservative project signal: non-fork repos with a demo URL, or a described repo with project-like topics.
  const projectRepos = repos.filter((r) => {
    if (r.fork) return false
    const topics = (r.topics || []).join(' ').toLowerCase()
    return Boolean(r.homepage || (r.description && /project|portfolio|app|dashboard|notebook|website|api/.test(topics)))
  }).length
  const recent90d = repos.filter((r) => Date.now() - new Date(r.pushed_at) < 90 * 864e5).length

  return {
    username: name,
    avatar: user.avatar_url,
    name: user.name || name,
    bio: user.bio || '',
    publicRepos: user.public_repos,
    followers: user.followers,
    topLanguages: Object.entries(langCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([l, c]) => ({ language: l, repos: c })),
    topics: [...topics].slice(0, 12),
    detected,
    stats: { projectRepos, recent90d, repoCount: repos.length },
    repos: repos.slice(0, 12).map((r) => ({
      name: r.name,
      desc: r.description || '',
      url: r.html_url,
      stars: r.stargazers_count,
      lang: r.language,
      topics: (r.topics || []).slice(0, 5),
      updated: r.pushed_at,
    })),
  }
}

/**
 * Match score = (must matched / total must) * 70 + (good matched / total good) * 30
 * + one point per project, capped at +5. Compound role skills accept evidence for
 * either alternative (for example PyTorch OR TensorFlow).
 */
export function computeMatch(roleData, skills, projectCount = 0) {
  const owned = new Set((skills || []).map((s) => String(s).trim().toLowerCase()))
  const compactOwned = new Set([...owned].map((s) => s.replace(/[^a-z0-9+#]/g, '')))
  const alternatives = (required) => {
    const key = String(required).trim().toLowerCase()
    if (key.startsWith('one language')) return ['java', 'python', 'javascript', 'typescript', 'js', 'c++', 'c#']
    if (key.includes(' or ')) return key.split(' or ').map((s) => s.trim())
    if (key.includes('/')) return key.split('/').map((s) => s.trim())
    if (key === 'data structures') return ['data structures', 'data structure', 'dsa']
    return [key]
  }
  const covers = (required) => {
    const key = String(required).trim().toLowerCase()
    if (owned.has(key) || compactOwned.has(key.replace(/[^a-z0-9+#]/g, ''))) return true
    return alternatives(required).some((v) => owned.has(v) || compactOwned.has(v.replace(/[^a-z0-9+#]/g, '')))
  }
  const has = (list) => list.filter(covers)

  const mustHit = has(roleData.must_have || [])
  const goodHit = has(roleData.good_to_have || [])
  const mustTotal = roleData.must_have?.length || 1
  const goodTotal = roleData.good_to_have?.length || 1
  const baseScore = (mustHit.length / mustTotal) * 70 + (goodHit.length / goodTotal) * 30
  const projectBonus = Math.min(5, Math.max(0, Math.floor(Number(projectCount) || 0)))
  const score = Math.min(100, Math.round(baseScore + projectBonus))

  return {
    score,
    baseScore: Math.round(baseScore),
    projectBonus,
    mustTotal: roleData.must_have?.length || 0,
    mustHit: mustHit.length,
    goodTotal: roleData.good_to_have?.length || 0,
    goodHit: goodHit.length,
    missingMust: (roleData.must_have || []).filter((s) => !covers(s)),
    missingGood: (roleData.good_to_have || []).filter((s) => !covers(s)),
    matched: [...mustHit, ...goodHit],
  }
}
