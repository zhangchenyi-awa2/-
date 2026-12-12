<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getProblems, getKnowledge, STATUS_TYPE } from '../utils/store'

const router = useRouter()
const problems = getProblems()

// 标签 → 关联知识点（点击卡片标签可直达知识点详情）
const tagToKnowledge = computed(() => {
  const map = {}
  for (const k of getKnowledge()) for (const t of k.tags || []) if (!map[t]) map[t] = k.id
  return map
})

function goKnowledgeByTag(tag) {
  const kid = tagToKnowledge.value[tag]
  if (kid) router.push(`/knowledge/${kid}`)
}

// ---------- 搜索 & 筛选 ----------
const keyword = ref('')          // 题号 / 名称模糊搜索
const activeTags = ref([])       // 标签筛选（多选，OR 逻辑）
const statusFilter = ref('')     // 状态筛选
const sourceFilter = ref('')     // 来源筛选

// 全部标签（按出现频次降序），用于筛选面板
const allTags = computed(() => {
  const cnt = {}
  for (const p of problems) for (const t of p.tags) cnt[t] = (cnt[t] || 0) + 1
  return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])
})

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return problems.filter((p) => {
    if (kw && !p.id.toLowerCase().includes(kw) && !p.title.toLowerCase().includes(kw)) return false
    if (statusFilter.value && p.status !== statusFilter.value) return false
    if (sourceFilter.value && p.source !== sourceFilter.value) return false
    if (activeTags.value.length && !activeTags.value.some((t) => p.tags.includes(t))) return false
    return true
  })
})

// 简单统计
const stats = computed(() => {
  const total = problems.length
  const ac = problems.filter((p) => p.status === 'AC').length
  return { total, ac, pending: total - ac }
})

function toggleTag(tag) {
  const i = activeTags.value.indexOf(tag)
  if (i >= 0) activeTags.value.splice(i, 1)
  else activeTags.value.push(tag)
}

function goDetail(id) {
  router.push({ name: 'detail', params: { id } })
}
</script>

<template>
  <div class="home">
    <!-- 顶部统计条 -->
    <el-row :gutter="16" class="stat-row">
      <el-col :span="8">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-num">{{ stats.total }}</div>
          <div class="stat-label">总题数</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-num green">{{ stats.ac }}</div>
          <div class="stat-label">已 AC</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-num orange">{{ stats.pending }}</div>
          <div class="stat-label">待解决 / 未做</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 搜索与筛选区 -->
    <el-card shadow="never" class="filter-card">
      <div class="filter-line">
        <el-input
          v-model="keyword"
          placeholder="🔍 输入题号或题目名称搜索，如 P3372 / 线段树"
          clearable
          size="large"
          class="search-input"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>

        <el-select v-model="sourceFilter" placeholder="来源" clearable style="width: 140px">
          <el-option label="洛谷" value="洛谷" />
          <el-option label="Codeforces" value="Codeforces" />
        </el-select>

        <el-select v-model="statusFilter" placeholder="状态" clearable style="width: 130px">
          <el-option v-for="s in ['AC', 'WA', 'TLE', '未做']" :key="s" :label="s" :value="s" />
        </el-select>

        <el-button type="primary" size="large" @click="router.push('/edit')">
          <el-icon class="mr-1"><Plus /></el-icon>新增题目
        </el-button>
      </div>

      <div class="tag-line">
        <span class="tag-title">标签：</span>
        <el-tag
          v-for="tag in allTags"
          :key="tag"
          :effect="activeTags.includes(tag) ? 'dark' : 'plain'"
          :type="activeTags.includes(tag) ? 'primary' : 'info'"
          class="filter-tag"
          @click="toggleTag(tag)"
        >
          {{ tag }}
        </el-tag>
        <el-button v-if="activeTags.length" text type="primary" size="small" @click="activeTags = []">
          清空标签
        </el-button>
      </div>
    </el-card>

    <!-- 卡片列表 -->
    <div v-if="filtered.length" class="card-grid">
      <el-card
        v-for="p in filtered"
        :key="p.id"
        shadow="hover"
        class="problem-card"
        @click="goDetail(p.id)"
      >
        <div class="card-head">
          <span class="pid">{{ p.id }}</span>
          <el-tag size="small" :type="STATUS_TYPE[p.status] || 'info'" effect="dark">
            {{ p.status }}
          </el-tag>
        </div>
        <div class="ptitle">{{ p.title }}</div>
        <div class="card-meta">
          <el-tag size="small" effect="plain" :type="p.source === '洛谷' ? 'primary' : 'warning'">
            {{ p.source }}
          </el-tag>
          <el-tag size="small" effect="plain" type="info">难度 {{ p.difficulty }}</el-tag>
        </div>
        <div class="card-tags">
          <el-tag
            v-for="t in p.tags"
            :key="t"
            size="small"
            class="mini-tag"
            round
            :class="{ 'tag-link': tagToKnowledge[t] }"
            @click.stop="goKnowledgeByTag(t)"
          >{{ t }}</el-tag>
        </div>
        <div class="card-code-hint">
          <el-icon><Cpu /></el-icon>
          {{ p.code ? p.code.split('\n').length + ' 行代码' : '暂无代码' }}
        </div>
      </el-card>
    </div>

    <el-empty v-else description="没有找到匹配的题目，换个关键词或去新增一道吧～" />
  </div>
</template>

<style scoped>
.stat-row { margin-bottom: 16px; }
.stat-card { text-align: center; }
.stat-num { font-size: 30px; font-weight: 800; color: var(--el-color-primary); }
.stat-num.green { color: var(--el-color-success); }
.stat-num.orange { color: var(--el-color-warning); }
.stat-label { font-size: 13px; color: var(--el-text-color-secondary); margin-top: 2px; }

.filter-card { margin-bottom: 20px; }
.filter-line { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
.search-input { flex: 1; min-width: 260px; }
.tag-line { margin-top: 14px; display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.tag-title { font-size: 13px; color: var(--el-text-color-secondary); }
.filter-tag { cursor: pointer; user-select: none; }

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}
.problem-card { cursor: pointer; transition: transform 0.15s ease; }
.problem-card:hover { transform: translateY(-3px); }
.card-head { display: flex; justify-content: space-between; align-items: center; }
.pid { font-family: 'JetBrains Mono', Consolas, monospace; font-weight: 700; color: var(--el-color-primary); }
.ptitle { font-size: 17px; font-weight: 600; margin: 8px 0; line-height: 1.4; }
.card-meta { display: flex; gap: 8px; margin-bottom: 8px; }
.card-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.mini-tag { font-size: 11px; }
.tag-link { cursor: pointer; }
.tag-link:hover { opacity: 0.8; text-decoration: underline; }
.card-code-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  display: flex; align-items: center; gap: 4px;
  border-top: 1px dashed var(--el-border-color-lighter);
  padding-top: 8px;
}
.mr-1 { margin-right: 4px; }
</style>
