<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { findProblem, getKnowledge, STATUS_TYPE } from '../utils/store'
import { highlightCpp, renderMarkdown, copyText } from '../utils/render'

const route = useRoute()
const router = useRouter()

const problem = computed(() => findProblem(route.params.id))
const highlightedCode = computed(() => (problem.value ? highlightCpp(problem.value.code) : ''))
const noteHtml = computed(() => (problem.value ? renderMarkdown(problem.value.notes) : ''))
const lineCount = computed(() => (problem.value?.code ? problem.value.code.split('\n').length : 0))

// 题目标签 → 关联知识点（点击可跳转知识详情页）
const tagToKnowledge = computed(() => {
  const map = {}
  for (const k of getKnowledge()) for (const t of k.tags || []) if (!map[t]) map[t] = k.id
  return map
})

function goKnowledgeByTag(tag) {
  const kid = tagToKnowledge.value[tag]
  if (kid) router.push(`/knowledge/${kid}`)
}

async function copyCode() {
  const ok = await copyText(problem.value.code)
  ok ? ElMessage.success('代码已复制到剪贴板 ✔') : ElMessage.error('复制失败，请手动选择复制')
}
</script>

<template>
  <div v-if="problem" class="detail">
    <!-- 头部信息卡 -->
    <el-card shadow="never" class="head-card">
      <div class="head-top">
        <el-button text @click="router.back()">
          <el-icon><ArrowLeft /></el-icon>返回
        </el-button>
        <div class="spacer" />
        <el-button type="primary" plain @click="router.push(`/edit/${problem.id}`)">
          <el-icon><EditPen /></el-icon>编辑本题
        </el-button>
      </div>

      <h1 class="title">
        <span class="pid">{{ problem.id }}</span>
        {{ problem.title }}
      </h1>

      <div class="meta-row">
        <el-tag :type="problem.source === '洛谷' ? 'primary' : 'warning'" effect="dark">
          {{ problem.source }}
        </el-tag>
        <el-tag :type="STATUS_TYPE[problem.status] || 'info'" effect="dark">
          {{ problem.status }}
        </el-tag>
        <el-tag type="info">难度：{{ problem.difficulty }}</el-tag>
        <el-tag
          v-for="t in problem.tags"
          :key="t"
          round
          :class="{ 'tag-link': tagToKnowledge[t] }"
          @click="goKnowledgeByTag(t)"
        >{{ t }}</el-tag>
      </div>
    </el-card>

    <el-row :gutter="16" class="body-row">
      <!-- 代码高亮 -->
      <el-col :xs="24" :md="14">
        <el-card shadow="never" class="code-card">
          <template #header>
            <div class="card-head">
              <span><el-icon><Cpu /></el-icon> C++ 代码（{{ lineCount }} 行）</span>
              <el-button size="small" type="primary" @click="copyCode">
                <el-icon><DocumentCopy /></el-icon>复制代码
              </el-button>
            </div>
          </template>
          <pre class="code-block"><code class="hljs language-cpp" v-html="highlightedCode"></code></pre>
        </el-card>
      </el-col>

      <!-- Markdown 笔记 -->
      <el-col :xs="24" :md="10">
        <el-card shadow="never" class="note-card">
          <template #header>
            <div class="card-head"><span><el-icon><Notebook /></el-icon> 题解笔记</span></div>
          </template>
          <div v-if="noteHtml" class="markdown-body" v-html="noteHtml"></div>
          <el-empty v-else :image-size="60" description="暂无笔记" />
        </el-card>
      </el-col>
    </el-row>
  </div>

  <el-result v-else icon="warning" title="题目不存在" :sub-title="`未找到题号为 ${route.params.id} 的题目`">
    <template #extra>
      <el-button type="primary" @click="router.push('/')">回到首页</el-button>
      <el-button @click="router.push(`/edit/${route.params.id}`)">新增这道题</el-button>
    </template>
  </el-result>
</template>

<style scoped>
.head-card { margin-bottom: 16px; }
.head-top { display: flex; align-items: center; }
.spacer { flex: 1; }
.title { font-size: 24px; margin: 10px 0 14px; line-height: 1.35; }
.pid {
  font-family: 'JetBrains Mono', Consolas, monospace;
  color: var(--el-color-primary);
  margin-right: 10px;
}
.meta-row { display: flex; flex-wrap: wrap; gap: 8px; }
.tag-link { cursor: pointer; }
.tag-link:hover { opacity: 0.8; text-decoration: underline; }

.card-head { display: flex; justify-content: space-between; align-items: center; font-weight: 600; }
.card-head .el-icon { vertical-align: -2px; margin-right: 4px; }

.code-card :deep(.el-card__body) { padding: 0; }
.code-block {
  margin: 0;
  max-height: 640px;
  overflow: auto;
  border-radius: 0 0 4px 4px;
}
.code-block code {
  display: block;
  padding: 16px;
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
  font-size: 13px;
  line-height: 1.6;
  background: #282c34;
}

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
.body-row .el-col { margin-bottom: 16px; }
</style>
