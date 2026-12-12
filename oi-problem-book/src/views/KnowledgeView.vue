<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getKnowledge, CATEGORIES, MASTERY_TEXT } from '../utils/store'

const router = useRouter()
const items = getKnowledge()

// ---------- 搜索 & 筛选 ----------
const keyword = ref('')
const categoryFilter = ref('')
const tagFilter = ref([])
const masteryFilter = ref(null)

const allTags = computed(() => {
  const cnt = {}
  for (const k of items) for (const t of k.tags || []) cnt[t] = (cnt[t] || 0) + 1
  return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])
})

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return items.filter((k) => {
    if (kw && !k.title.toLowerCase().includes(kw) && !(k.summary || '').toLowerCase().includes(kw)) return false
    if (categoryFilter.value && k.category !== categoryFilter.value) return false
    if (masteryFilter.value && k.mastery !== masteryFilter.value) return false
    if (tagFilter.value.length && !tagFilter.value.some((t) => (k.tags || []).includes(t))) return false
    return true
  })
})

// 按分类分组展示
const grouped = computed(() => {
  const map = {}
  for (const k of filtered.value) {
    const c = k.category || '未分类'
    ;(map[c] = map[c] || []).push(k)
  }
  return Object.entries(map).sort((a, b) => b[1].length - a[1].length)
})

const stats = computed(() => {
  const total = items.length
  const avg = total ? (items.reduce((s, k) => s + (k.mastery || 0), 0) / total).toFixed(1) : '-'
  return { total, categories: new Set(items.map((k) => k.category)).size, avg }
})

function toggleTag(tag) {
  const i = tagFilter.value.indexOf(tag)
  if (i >= 0) tagFilter.value.splice(i, 1)
  else tagFilter.value.push(tag)
}

function masteryColor(m) {
  return ['#c0c4cc', '#909399', '#67c23a', '#409eff', '#e6a23c', '#f56c6c'][m] || '#c0c4cc'
}
</script>

<template>
  <div class="knowledge">
    <!-- 统计条 -->
    <el-row :gutter="16" class="stat-row">
      <el-col :span="8">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-num">{{ stats.total }}</div>
          <div class="stat-label">知识点总数</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-num blue">{{ stats.categories }}</div>
          <div class="stat-label">覆盖分类</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-num green">{{ stats.avg }}</div>
          <div class="stat-label">平均掌握度（/5）</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 搜索与筛选 -->
    <el-card shadow="never" class="filter-card">
      <div class="filter-line">
        <el-input
          v-model="keyword"
          placeholder="🔍 搜索知识点名称或简介，如 线段树 / 最短路"
          clearable
          size="large"
          class="search-input"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>

        <el-select v-model="categoryFilter" placeholder="分类" clearable style="width: 140px">
          <el-option v-for="c in CATEGORIES" :key="c" :label="c" :value="c" />
        </el-select>

        <el-select v-model="masteryFilter" placeholder="掌握度" clearable style="width: 130px">
          <el-option v-for="m in [1, 2, 3, 4, 5]" :key="m" :label="`${m} · ${MASTERY_TEXT[m]}`" :value="m" />
        </el-select>

        <el-button type="primary" size="large" @click="router.push('/knowledge-edit')">
          <el-icon class="mr-1"><Plus /></el-icon>新增知识点
        </el-button>
      </div>

      <div class="tag-line">
        <span class="tag-title">标签：</span>
        <el-tag
          v-for="tag in allTags"
          :key="tag"
          :effect="tagFilter.includes(tag) ? 'dark' : 'plain'"
          :type="tagFilter.includes(tag) ? 'primary' : 'info'"
          class="filter-tag"
          @click="toggleTag(tag)"
        >
          {{ tag }}
        </el-tag>
        <el-button v-if="tagFilter.length" text type="primary" size="small" @click="tagFilter = []">
          清空标签
        </el-button>
      </div>
    </el-card>

    <!-- 按分类分组列表 -->
    <template v-if="filtered.length">
      <div v-for="[cat, list] in grouped" :key="cat" class="cat-block">
        <div class="cat-title">
          <el-icon><Collection /></el-icon>{{ cat }}
          <el-tag size="small" type="info" round>{{ list.length }}</el-tag>
        </div>
        <div class="card-grid">
          <el-card
            v-for="k in list"
            :key="k.id"
            shadow="hover"
            class="kn-card"
            @click="router.push(`/knowledge/${k.id}`)"
          >
            <div class="card-head">
              <span class="ktitle">{{ k.title }}</span>
              <el-tooltip :content="`掌握度 ${k.mastery}/5（${MASTERY_TEXT[k.mastery] || '-'}）`" placement="top">
                <span class="dot" :style="{ background: masteryColor(k.mastery) }" />
              </el-tooltip>
            </div>
            <div class="ksummary">{{ k.summary }}</div>
            <div class="card-tags">
              <el-tag v-for="t in k.tags" :key="t" size="small" class="mini-tag" round>{{ t }}</el-tag>
            </div>
            <div class="card-foot">
              <span>
                <el-icon><Link /></el-icon>
                关联题目 {{ (k.relatedProblems || []).length }}
              </span>
              <span class="updated">{{ k.updatedAt }}</span>
            </div>
          </el-card>
        </div>
      </div>
    </template>

    <el-empty v-else description="没有找到匹配的知识点，换个关键词或去新增一个吧～">
      <el-button type="primary" @click="router.push('/knowledge-edit')">新增知识点</el-button>
    </el-empty>
  </div>
</template>

<style scoped>
.stat-row { margin-bottom: 16px; }
.stat-card { text-align: center; }
.stat-num { font-size: 30px; font-weight: 800; color: var(--el-color-primary); }
.stat-num.green { color: var(--el-color-success); }
.stat-num.blue { color: var(--el-color-warning); }
.stat-label { font-size: 13px; color: var(--el-text-color-secondary); margin-top: 2px; }

.filter-card { margin-bottom: 20px; }
.filter-line { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
.search-input { flex: 1; min-width: 260px; }
.tag-line { margin-top: 14px; display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.tag-title { font-size: 13px; color: var(--el-text-color-secondary); }
.filter-tag { cursor: pointer; user-select: none; }

.cat-block { margin-bottom: 24px; }
.cat-title {
  display: flex; align-items: center; gap: 6px;
  font-size: 17px; font-weight: 700; margin-bottom: 12px;
}
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}
.kn-card { cursor: pointer; transition: transform 0.15s ease; }
.kn-card:hover { transform: translateY(-3px); }
.card-head { display: flex; justify-content: space-between; align-items: center; }
.ktitle { font-size: 17px; font-weight: 600; line-height: 1.4; }
.dot { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; }
.ksummary {
  font-size: 13px; color: var(--el-text-color-secondary);
  margin: 8px 0; line-height: 1.6; min-height: 40px;
}
.card-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.mini-tag { font-size: 11px; }
.card-foot {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 12px; color: var(--el-text-color-secondary);
  border-top: 1px dashed var(--el-border-color-lighter); padding-top: 8px;
}
.card-foot .el-icon { vertical-align: -2px; margin-right: 3px; }
.updated { font-family: Consolas, monospace; }
.mr-1 { margin-right: 4px; }
</style>
