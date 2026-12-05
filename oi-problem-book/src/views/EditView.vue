<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  getProblems, findProblem, mergeProblem, dumpJson,
  SOURCES, STATUSES,
} from '../utils/store'
import { highlightCpp, renderMarkdown, copyText } from '../utils/render'

const route = useRoute()
const router = useRouter()

const allProblems = getProblems()
const editing = computed(() => findProblem(route.params.id))
const isEdit = computed(() => !!editing.value)

// ---------- 表单模型 ----------
const form = ref({
  id: '',
  title: '',
  source: '洛谷',
  difficulty: '',
  tags: [],
  status: '未做',
  code: '',
  notes: '',
})

// 编辑模式：回填已有数据
watch(
  () => route.params.id,
  (id) => {
    const p = findProblem(id)
    if (p) form.value = JSON.parse(JSON.stringify(p))
    else if (!id) form.value = { id: '', title: '', source: '洛谷', difficulty: '', tags: [], status: '未做', code: '', notes: '' }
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

// ---------- 实时预览（高亮 & Markdown） ----------
const previewCode = computed(() => highlightCpp(form.value.code))
const previewNotes = computed(() => renderMarkdown(form.value.notes))

// ---------- 生成完整 JSON ----------
const generatedJson = ref('')
const showResult = ref(false)

const currentProblem = computed(() => ({
  id: form.value.id.trim(),
  title: form.value.title.trim(),
  source: form.value.source,
  difficulty: form.value.difficulty.trim(),
  tags: form.value.tags,
  status: form.value.status,
  code: form.value.code,
  notes: form.value.notes,
}))

function validate() {
  if (!currentProblem.value.id) return '题号不能为空（如 P3372 / 1A）'
  if (!currentProblem.value.title) return '题目名称不能为空'
  return null
}

async function saveAndGenerate() {
  const err = validate()
  if (err) return ElMessage.warning(err)

  // 合并进全量题库 → 生成完整 problems.json 文本
  const merged = mergeProblem(allProblems, currentProblem.value)
  generatedJson.value = dumpJson(merged)
  showResult.value = true

  const ok = await copyText(generatedJson.value)
  ok
    ? ElMessage.success('已生成完整 JSON 并复制到剪贴板！去覆盖 src/data/problems.json 即可')
    : ElMessage.warning('JSON 已生成，但自动复制失败，请在弹窗中手动全选复制')
}

async function copySingle() {
  const err = validate()
  if (err) return ElMessage.warning(err)
  const single = JSON.stringify(currentProblem.value, null, 2) + '\n'
  const ok = await copyText(single)
  ok ? ElMessage.success('单题 JSON 片段已复制') : ElMessage.error('复制失败，请手动复制')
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
          <span class="head-title">{{ isEdit ? `✏️ 编辑题目：${editing.id}` : '➕ 新增题目' }}</span>
          <el-button v-if="isEdit" text @click="router.push(`/problem/${editing.id}`)">
            查看详情页 →
          </el-button>
        </div>
      </template>

      <el-form label-width="90px" label-position="left">
        <el-row :gutter="16">
          <el-col :xs="24" :sm="8">
            <el-form-item label="题号 *" required>
              <el-input v-model="form.id" placeholder="P3372 / 1A" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="16">
            <el-form-item label="题目名称 *" required>
              <el-input v-model="form.title" placeholder="【模板】线段树 1" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :xs="24" :sm="8">
            <el-form-item label="来源">
              <el-select v-model="form.source" style="width: 100%">
                <el-option v-for="s in SOURCES" :key="s" :label="s" :value="s" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="8">
            <el-form-item label="难度">
              <el-input v-model="form.difficulty" placeholder="普及+/提高 或 CF rating 1300" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="8">
            <el-form-item label="状态">
              <el-select v-model="form.status" style="width: 100%">
                <el-option v-for="s in STATUSES" :key="s" :label="s" :value="s" />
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

        <el-form-item label="C++ 代码">
          <el-input
            v-model="form.code"
            type="textarea"
            :rows="14"
            placeholder="粘贴 C++ 源码（保存后可在详情页查看高亮效果）"
            class="code-editor"
          />
        </el-form-item>

        <el-form-item label="笔记">
          <el-input
            v-model="form.notes"
            type="textarea"
            :rows="10"
            placeholder="支持 Markdown：## 思路、- 踩坑点、> 对拍情况 ..."
          />
        </el-form-item>

        <el-form-item>
          <el-button type="success" size="large" @click="saveAndGenerate">
            <el-icon><Check /></el-icon>&nbsp;保存并生成完整 JSON（自动复制）
          </el-button>
          <el-button size="large" @click="copySingle">
            <el-icon><DocumentCopy /></el-icon>&nbsp;仅复制本题 JSON 片段
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 生成结果弹窗 -->
    <el-dialog v-model="showResult" title="📦 更新后的完整 problems.json" width="72%" top="6vh">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="使用方法：全选下方内容（或点右下角复制），覆盖项目中的 src/data/problems.json，保存后刷新页面即生效。"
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
