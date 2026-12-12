// 题库 & 知识点数据统一入口：所有页面都从这里读写，方便后续扩展 localStorage 草稿缓存
import raw from '../data/problems.json'
import rawKnowledge from '../data/knowledge.json'

/**
 * 获取全部题目（返回深拷贝，避免调用方误改原始模块数据）
 */
export function getProblems() {
  return JSON.parse(JSON.stringify(raw))
}

/**
 * 按题号查找一道题（id 不区分大小写）
 */
export function findProblem(id) {
  if (!id) return undefined
  const key = decodeURIComponent(String(id)).toLowerCase()
  return getProblems().find((p) => p.id.toLowerCase() === key)
}

/**
 * 生成完整的 problems.json 文本（2 空格缩进，UTF-8 中文不转义）
 * 供编辑页 / 油猴脚本产出后手动覆盖本地文件
 */
export function dumpJson(problems) {
  return JSON.stringify(problems, null, 2) + '\n'
}

/**
 * 将新/改的题目合并进全量题库：
 * - id 已存在 → 替换
 * - id 不存在 → 追加到头部
 */
export function mergeProblem(problems, problem) {
  const list = JSON.parse(JSON.stringify(problems))
  const idx = list.findIndex((p) => p.id.toLowerCase() === problem.id.toLowerCase())
  if (idx >= 0) list[idx] = problem
  else list.unshift(problem)
  return list
}

// ---------- 知识点集合 ----------

/**
 * 获取全部知识点（深拷贝）
 */
export function getKnowledge() {
  return JSON.parse(JSON.stringify(rawKnowledge))
}

/**
 * 按 id 查找一个知识点（不区分大小写）
 */
export function findKnowledge(id) {
  if (!id) return undefined
  const key = decodeURIComponent(String(id)).toLowerCase()
  return getKnowledge().find((k) => k.id.toLowerCase() === key)
}

/**
 * 生成完整的 knowledge.json 文本
 */
export function dumpKnowledgeJson(items) {
  return JSON.stringify(items, null, 2) + '\n'
}

/**
 * 将新/改的知识点合并进全量集合：id 存在则替换，否则追加到头部
 */
export function mergeKnowledge(items, item) {
  const list = JSON.parse(JSON.stringify(items))
  const idx = list.findIndex((k) => k.id.toLowerCase() === item.id.toLowerCase())
  if (idx >= 0) list[idx] = item
  else list.unshift(item)
  return list
}

// 知识点常用枚举
export const CATEGORIES = ['数据结构', '图论', '动态规划', '数学', '字符串', '搜索', '贪心', '其他']

// 掌握程度（1~5），用于列表徽章与筛选
export const MASTERY_TEXT = {
  1: '初学',
  2: '理解',
  3: '熟练',
  4: '掌握',
  5: '精通',
}

// 常用枚举，表单与展示共用
export const SOURCES = ['洛谷', 'Codeforces']
export const STATUSES = ['AC', 'WA', 'TLE', '未做']

export const STATUS_TYPE = {
  AC: 'success',
  WA: 'danger',
  TLE: 'warning',
  未做: 'info',
}
