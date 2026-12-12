import { readFile } from 'node:fs/promises'
import Ajv2020 from 'ajv/dist/2020.js'

const ajv = new Ajv2020({ allErrors: true, strict: true })

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'))
}

function validateEntries({ entries, schema, label }) {
  if (!Array.isArray(entries)) {
    throw new Error(`${label} must contain a JSON array`)
  }

  const validate = ajv.compile(schema)
  const ids = new Set()
  const errors = []

  entries.forEach((entry, index) => {
    const location = `${label}[${index}]`
    if (!validate(entry)) {
      for (const error of validate.errors ?? []) {
        errors.push(`${location}${error.instancePath} ${error.message}`)
      }
      return
    }

    const normalizedId = entry.id.toLowerCase()
    if (ids.has(normalizedId)) {
      errors.push(`${location}.id duplicates "${entry.id}"`)
    }
    ids.add(normalizedId)
  })

  return { errors, ids }
}

try {
  const [problems, problemSchema, knowledge, knowledgeSchema] = await Promise.all([
    readJson('../src/data/problems.json'),
    readJson('../src/data/schema/problem.schema.json'),
    readJson('../src/data/knowledge.json'),
    readJson('../src/data/schema/knowledge.schema.json'),
  ])
  const problemResult = validateEntries({
    entries: problems,
    schema: problemSchema,
    label: 'problems.json',
  })
  const knowledgeResult = validateEntries({
    entries: knowledge,
    schema: knowledgeSchema,
    label: 'knowledge.json',
  })
  const errors = [...problemResult.errors, ...knowledgeResult.errors]

  if (Array.isArray(knowledge)) {
    knowledge.forEach((entry, index) => {
      if (!Array.isArray(entry?.relatedProblems)) return
      for (const problemId of entry.relatedProblems) {
        if (!problemResult.ids.has(String(problemId).toLowerCase())) {
          errors.push(`knowledge.json[${index}].relatedProblems references unknown problem "${problemId}"`)
        }
      }
    })
  }

  if (errors.length) {
    console.error(`Data validation failed:\n- ${errors.join('\n- ')}`)
    process.exitCode = 1
  } else {
    console.log(`Validated ${problems.length} problems and ${knowledge.length} knowledge entries.`)
  }
} catch (error) {
  console.error(`Data validation failed: ${error.message}`)
  process.exitCode = 1
}
