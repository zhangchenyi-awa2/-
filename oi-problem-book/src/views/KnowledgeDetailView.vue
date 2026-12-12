<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { findKnowledge, findProblem, STATUS_TYPE, MASTERY_TEXT } from '../utils/store'
import { renderMarkdown } from '../utils/render'

const route = useRoute()
const router = useRouter()

const item = computed(() => findKnowledge(route.params.kid))
const contentHtml = computed(() => (item.value ? renderMarkdown(item.value.content) : ''))

// 关联题目：从题库中查出详情用于展示跳转
const relatedProblems = computed(() => {
  if (!item.value) return []
  return (item.value.relatedProblems || []).map((pid) => findProblem(pid)).filter(Boolean)
})
</script>

<template>
  <div v-if="item" class="kn-detail">
    <el-card shadow="never" class="head-card">
      <div class="head-top">
        <el-button text @click="router.push('/knowledge')">
          <el-icon><ArrowLeft /></el-icon>返回知识点集合
        </el-button>
        <div class="spacer" />
        <el-button type="primary" plain @click="router.push(`/knowledge-edit/${item.id}`)">
          <el-icon><EditPen /></el-icon>编辑本条
        </el-button>
      </div>

      <h1 class="title">{{ item.title }}</h1>

      <div class="meta-row">
        <el-tag effect="dark">{{ item.category }}</el-tag>
        <el-tag type="success" effect="plain">
          掌握度 {{ item.mastery }}/5 · {{ MASTERY_TEXT[item.mastery] || '-' }}
        </el-tag>
        <el-rate :model-value="item.mastery" disabled size="small" />
        <el-tag v-for="t in item.tags" :key="t" round type="info">{{ t }}</el-tag>
        <span class="updated">更新于 {{ item.updatedAt }}</span>
      </div>

      <p v-if="item.summary" class="summary">{{ item.summary }}</p>
    </el-card>

    <el-row :gutter="16">
      <el-col :xs="24" :md="16">
        <el-card shadow="never" class="content-card">
          <template #header>
            <div class="card-head"><span><el-icon><Notebook /></el-icon> 知识详解</span></div>
          </template>
          <div v-if="contentHtml" class="markdown-body" v-html="contentHtml"></div>
          <el-empty v-else :image-size="60" description="暂无内容，去编辑补充吧" />
        </el-card>
      </el-col>

      <el-col :xs="24" :md="8">
        <el-card shadow="never" class="side-card">
          <template #header>
            <div class="card-head"><span><el-icon><Link /></el-icon> 关联题目</span></div>
          </template>
          <div v-if="relatedProblems.length" class="rel-list">
            <div
              v-for="p in relatedProblems"
              :key="p.id"
              class="rel-item"
              @click="router.push(`/problem/${p.id}`)"
            >
              <span class="pid">{{ p.id }}</span>
              <span class="ptitle">{{ p.title }}</span>
              <el-tag size="small" :type="STATUS_TYPE[p.status] || 'info'">{{ p.status }}</el-tag>
            </div>
          </div>
          <el-empty v-else :image-size="50" description="暂未关联题目" />
        </el-card>
      </el-col>
    </el-row>
  </div>

  <el-result v-else icon="warning" title="知识点不存在" :sub-title="`未找到 id 为 ${route.params.kid} 的知识点`">
    <template #extra>
      <el-button type="primary" @click="router.push('/knowledge')">回到知识点集合</el-button>
      <el-button @click="router.push('/knowledge-edit')">新增知识点</el-button>
    </template>
  </el-result>
</template>

<style scoped>
.head-card { margin-bottom: 16px; }
.head-top { display: flex; align-items: center; }
.spacer { flex: 1; }
.title { font-size: 24px; margin: 10px 0 14px; line-height: 1.35; }
.meta-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.updated { font-size: 12px; color: var(--el-text-color-secondary); }
.summary { margin: 14px 0 0; color: var(--el-text-color-regular); line-height: 1.7; font-size: 14px; }

.card-head { display: flex; justify-content: space-between; align-items: center; font-weight: 600; }
.card-head .el-icon { vertical-align: -2px; margin-right: 4px; }

.rel-list { display: flex; flex-direction: column; gap: 8px; }
.rel-item {
  display: flex; align-items: center; gap: 8px; cursor: pointer;
  padding: 8px 10px; border-radius: 6px; background: var(--el-fill-color-lighter);
}
.rel-item:hover { background: var(--el-color-primary-light-9); }
.pid { font-family: Consolas, monospace; font-weight: 700; color: var(--el-color-primary); }
.ptitle { flex: 1; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.markdown-body { line-height: 1.75; font-size: 14px; }
.markdown-body :deep(h2) {
  font-size: 18px; border-bottom: 1px solid var(--el-border-color-lighter);
  padding-bottom: 6px; margin: 18px 0 10px;
}
.markdown-body :deep(h2:first-child) { margin-top: 0; }
.markdown-body :deep(h3) { font-size: 15px; margin: 14px 0 8px; }
.markdown-body :deep(code) {
  background: var(--el-fill-color-light);
  padding: 2px 5px; border-radius: 4px; font-size: 12.5px;
  font-family: Consolas, monospace;
}
.markdown-body :deep(pre) {
  background: #282c34; color: #abb2bf;
  padding: 12px; border-radius: 6px; overflow: auto;
}
.markdown-body :deep(pre code) { background: none; padding: 0; color: inherit; }
.markdown-body :deep(blockquote) {
  margin: 8px 0; padding: 6px 12px;
  border-left: 4px solid var(--el-color-primary);
  background: var(--el-color-primary-light-9);
  color: var(--el-text-color-secondary);
}
.markdown-body :deep(ul), .markdown-body :deep(ol) { padding-left: 22px; }
.markdown-body :deep(table) { border-collapse: collapse; width: 100%; }
.markdown-body :deep(th), .markdown-body :deep(td) {
  border: 1px solid var(--el-border-color); padding: 5px 8px;
}
.el-col { margin-bottom: 16px; }
</style>
