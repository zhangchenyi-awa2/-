<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  getKnowledge, findKnowledge, mergeKnowledge, dumpKnowledgeJson,
  getProblems, CATEGORIES, MASTERY_TEXT,
} from '../utils/store'
import { renderMarkdown, copyText } from '../utils/render'

const route = useRoute()
const router = useRouter()

const allItems = getKnowledge()
const allProblemIds = getProblems().map((p) => p.id)
const editing = computed(() => findKnowledge(route.params.kid))
const isEdit = computed(() => !!editing.value)

// ---------- 表单模型 ----------
const emptyForm = () => ({
  id: '',
  title: '',
  category: '数据结构',
  tags: [],
  summary: '',
  content: '',
  relatedProblems: [],
  mastery: 3,
  updatedAt: new Date().toISOString().slice(0, 10),
})

const form = ref(emptyForm())

// 编辑模式：回填已有数据
watch(
  () => route.params.kid,
  (kid) => {
    const k = findKnowledge(kid)
    if (k) form.value = JSON.parse(JSON.stringify(k))
    else if (!kid) form.value = emptyForm()
  },
  { immediate: true }
)

// 标签输入：支持逗号/空格分隔批量添加
const tagInput = ref('')
function addTags() {
  const parts = tagInput.value.split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean)
  for (const t of parts) if (!form.value.tags.includes(t)) form.value.tags.push(t)
  tagInput.value = ''
}
function removeTag(t) {
  form.value.tags = form.value.tags.filter((x) => x !== t)
}

// Markdown 实时预览
const previewContent = computed(() => renderMarkdown(form.value.content))

// ---------- 生成完整 JSON ----------
const generatedJson = ref('')
const showResult = ref(false)

const currentItem = computed(() => ({
  id: form.value.id.trim(),
  title: form.value.title.trim(),
  category: form.value.category,
  tags: form.value.tags,
  summary: form.value.summary.trim(),
  content: form.value.content,
  relatedProblems: form.value.relatedProblems,
  mastery: form.value.mastery,
  updatedAt: new Date().toISOString().slice(0, 10),
}))

function validate() {
  if (!currentItem.value.id) return '知识点 id 不能为空（英文短横线命名，如 seg-tree）'
  if (!currentItem.value.title) return '知识点名称不能为空'
  return null
}

async function saveAndGenerate() {
  const err = validate()
  if (err) return ElMessage.warning(err)
  const merged = mergeKnowledge(allItems, currentItem.value)
  generatedJson.value = dumpKnowledgeJson(merged)
  showResult.value = true

  const ok = await copyText(generatedJson.value)
  ok
    ? ElMessage.success('已生成完整 JSON 并复制到剪贴板！去覆盖 src/data/knowledge.json 即可')
    : ElMessage.warning('JSON 已生成，但自动复制失败，请在弹窗中手动全选复制')
}

async function copySingle() {
  const err = validate()
  if (err) return ElMessage.warning(err)
  const single = JSON.stringify(currentItem.value, null, 2) + '\n'
  const ok = await copyText(single)
  ok ? ElMessage.success('单条 JSON 片段已复制') : ElMessage.error('复制失败，请手动复制')
}

async function copyGenerated() {
  const ok = await copyText(generatedJson.value)
  ok ? ElMessage.success('已复制 ✔') : ElMessage.error('复制失败')
}
</script>

<template>
  <div class="edit-page">
    <el-card shadow="never">
      <template #header>
        <div class="head">
          <span class="head-title">{{ isEdit ? `✏️ 编辑知识点：${editing.title}` : '➕ 新增知识点' }}</span>
          <el-button v-if="isEdit" text @click="router.push(`/knowledge/${editing.id}`)">
            查看详情页 →
          </el-button>
        </div>
      </template>

      <el-form label-width="100px" label-position="left">
        <el-row :gutter="16">
          <el-col :xs="24" :sm="8">
            <el-form-item label="知识点 id *" required>
              <el-input v-model="form.id" placeholder="seg-tree / dijkstra" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="16">
            <el-form-item label="名称 *" required>
              <el-input v-model="form.title" placeholder="线段树" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :xs="24" :sm="8">
            <el-form-item label="分类">
              <el-select v-model="form.category" style="width: 100%">
                <el-option v-for="c in CATEGORIES" :key="c" :label="c" :value="c" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="8">
            <el-form-item label="掌握度">
              <el-select v-model="form.mastery" style="width: 100%">
                <el-option
                  v-for="m in [1, 2, 3, 4, 5]"
                  :key="m"
                  :label="`${m} · ${MASTERY_TEXT[m]}`"
                  :value="m"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="8">
            <el-form-item label="关联题目">
              <el-select
                v-model="form.relatedProblems"
                multiple
                filterable
                collapse-tags
                placeholder="从题库选择"
                style="width: 100%"
              >
                <el-option v-for="pid in allProblemIds" :key="pid" :label="pid" :value="pid" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="标签">
          <div class="tag-area">
            <el-tag
              v-for="t in form.tags"
              :key="t"
              closable
              type="primary"
              effect="plain"
              @close="removeTag(t)"
            >{{ t }}</el-tag>
            <el-input
              v-model="tagInput"
              placeholder="输入标签后回车，支持逗号批量添加"
              style="width: 260px"
              size="small"
              @keyup.enter="addTags"
              @blur="addTags"
            />
          </div>
        </el-form-item>

        <el-form-item label="一句话简介">
          <el-input
            v-model="form.summary"
            type="textarea"
            :rows="2"
            placeholder="用于列表卡片展示，如：支持区间修改/查询，懒标记降至 O(log n)"
          />
        </el-form-item>

        <el-row :gutter="16">
          <el-col :xs="24" :md="12">
            <el-form-item label="详解内容">
              <el-input
                v-model="form.content"
                type="textarea"
                :rows="16"
                placeholder="支持 Markdown：## 核心思想、- 模板要点、> 常见坑点 ..."
                class="code-editor"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :md="12">
            <el-form-item label="实时预览">
              <div class="preview-box markdown-body" v-html="previewContent || '<p style=&quot;color:#909399&quot;>预览区</p>'"></div>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item>
          <el-button type="success" size="large" @click="saveAndGenerate">
            <el-icon><Check /></el-icon>&nbsp;保存并生成完整 JSON（自动复制）
          </el-button>
          <el-button size="large" @click="copySingle">
            <el-icon><DocumentCopy /></el-icon>&nbsp;仅复制本条 JSON 片段
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 生成结果弹窗 -->
    <el-dialog v-model="showResult" title="📦 更新后的完整 knowledge.json" width="72%" top="6vh">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="使用方法：全选下方内容（或点右下角复制），覆盖项目中的 src/data/knowledge.json，保存后刷新页面即生效。"
        class="mb-3"
      />
      <pre class="json-preview">{{ generatedJson }}</pre>
      <template #footer>
        <el-button @click="showResult = false">关闭</el-button>
        <el-button type="primary" @click="copyGenerated">
          <el-icon><DocumentCopy /></el-icon>&nbsp;一键复制全部 JSON
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; }
.head-title { font-weight: 700; font-size: 16px; }
.tag-area { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.code-editor :deep(textarea) {
  font-family: 'JetBrains Mono', Consolas, monospace !important;
  font-size: 13px;
  line-height: 1.6;
  background: #fafafa;
}
.preview-box {
  width: 100%;
  min-height: 320px;
  max-height: 480px;
  overflow: auto;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  padding: 12px 16px;
  font-size: 14px;
  line-height: 1.7;
  background: var(--el-fill-color-lighter);
}
.preview-box :deep(h2) { font-size: 17px; margin: 12px 0 8px; }
.preview-box :deep(h3) { font-size: 15px; margin: 10px 0 6px; }
.preview-box :deep(code) {
  background: var(--el-fill-color); padding: 2px 5px; border-radius: 4px; font-size: 12.5px;
}
.preview-box :deep(pre) { background: #282c34; color: #abb2bf; padding: 10px; border-radius: 6px; overflow: auto; }
.preview-box :deep(blockquote) {
  margin: 8px 0; padding: 4px 10px; border-left: 4px solid var(--el-color-primary);
  background: var(--el-color-primary-light-9); color: var(--el-text-color-secondary);
}
.preview-box :deep(table) { border-collapse: collapse; width: 100%; }
.preview-box :deep(th), .preview-box :deep(td) { border: 1px solid var(--el-border-color); padding: 4px 8px; }
.json-preview {
  max-height: 56vh;
  overflow: auto;
  background: #282c34;
  color: #abb2bf;
  padding: 14px;
  border-radius: 6px;
  font-size: 12.5px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-all;
}
.mb-3 { margin-bottom: 12px; }
</style>
