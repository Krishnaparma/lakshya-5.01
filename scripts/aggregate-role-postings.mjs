#!/usr/bin/env node
/**
 * Offline, deterministic job-posting frequency pipeline for data/roles.json.
 *
 * 1) Collect 10–15 public job-posting snapshots manually (respecting site terms).
 * 2) Use an AI tool to extract the skill list from each snapshot, then human-review it.
 * 3) Store records in data/postings/postings.json and run:
 *      node scripts/aggregate-role-postings.mjs data/postings/postings.json --date 2026-12
 *
 * Must-have = observed in >=60%; good-to-have = observed in >=20% and <60%.
 * The app consumes only the resulting static JSON; it never calls an LLM live.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const inputPath = path.resolve(process.argv[2] || path.join(root, 'data/postings/postings.json'))
const dateArg = process.argv.find((arg) => /^\d{4}-\d{2}$/.test(arg))
const month = dateArg || new Date().toISOString().slice(0, 7)
const rolesPath = path.join(root, 'data/roles.json')

if (!fs.existsSync(inputPath)) {
  console.error(`Posting archive not found: ${inputPath}`)
  process.exit(1)
}

const rolesData = JSON.parse(fs.readFileSync(rolesPath, 'utf8'))
const archive = JSON.parse(fs.readFileSync(inputPath, 'utf8'))
const postingGroups = archive.roles || archive
let updated = 0

for (const [roleKey, role] of Object.entries(rolesData)) {
  if (roleKey === 'meta') continue
  const postings = postingGroups[roleKey]
  if (!Array.isArray(postings) || postings.length < 10 || postings.length > 15) {
    throw new Error(`${roleKey}: expected 10–15 postings, got ${Array.isArray(postings) ? postings.length : 'none'}`)
  }

  const counts = new Map()
  const displayNames = new Map()
  for (const [index, posting] of postings.entries()) {
    if (!posting.company || !posting.title || !posting.url || !Array.isArray(posting.skills) || !posting.skills.length) {
      throw new Error(`${roleKey} posting ${index + 1}: company, title, url and a non-empty skills array are required`)
    }
    const seenInPosting = new Map()
    for (const rawSkill of posting.skills) {
      const skill = String(rawSkill).trim().replace(/\s+/g, ' ')
      if (!skill) continue
      const normalized = skill.toLowerCase()
      if (!seenInPosting.has(normalized)) seenInPosting.set(normalized, skill)
      if (!displayNames.has(normalized)) displayNames.set(normalized, skill)
    }
    for (const normalized of seenInPosting.keys()) counts.set(normalized, (counts.get(normalized) || 0) + 1)
  }

  const sorted = [...counts.entries()]
    .map(([normalized, count]) => [displayNames.get(normalized), count])
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  role.must_have = sorted.filter(([, count]) => count / postings.length >= 0.6).map(([skill]) => skill)
  role.good_to_have = sorted.filter(([, count]) => count / postings.length >= 0.2 && count / postings.length < 0.6).map(([skill]) => skill)
  role.skill_frequencies = Object.fromEntries(
    sorted.map(([skill, count]) => [skill, { count, percentage: Math.round((count / postings.length) * 100) }])
  )
  role.sources = postings.length
  role.source_list = postings.map(({ company, title, url, posted_at, board }) => ({ company, title, url, posted_at: posted_at || '', board: board || '' }))
  role.last_updated = month
  updated += 1
}

rolesData.meta = {
  ...(rolesData.meta || {}),
  refresh_every_months: '2-3',
  thresholds: { must_have: '>=60%', good_to_have: '>=20% and <60%' },
  generated_at: new Date().toISOString(),
  archive: path.relative(root, inputPath),
  method: 'Offline public job-posting collection -> AI skill extraction with human review -> deterministic frequency count. The client chatbot reads this static JSON only.',
}

fs.writeFileSync(rolesPath, `${JSON.stringify(rolesData, null, 2)}\n`)
console.log(`Updated ${updated} roles from ${inputPath}; last_updated=${month}.`)
