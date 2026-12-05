// 代码高亮 & Markdown 渲染统一封装（供详情页 / 编辑页复用）
import hljs from 'highlight.js/lib/core'
import cpp from 'highlight.js/lib/languages/cpp'
import MarkdownIt from 'markdown-it'
import texMathPluginModule from '@vscode/markdown-it-katex'
import 'katex/dist/katex.min.css'

// 兼容 CJS/ESM 默认导出差异（Node ESM 下拿到的是 { default: fn }）
const texMathPlugin = texMathPluginModule?.default ?? texMathPluginModule

hljs.registerLanguage('cpp', cpp)

/**
 * 将 C++ 源码渲染为高亮 HTML
 */
export function highlightCpp(code) {
  if (!code) return ''
  const res = hljs.highlight(code, { language: 'cpp', ignoreIllegals: true })
  return res.value
}

// markdown-it：开启表格、换行识别；默认不开 html 标签（更安全）
// 挂载 KaTeX 插件，支持笔记里的 $...$ 行内公式与 $$...$$ 块级公式渲染
const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
}).use(texMathPlugin)

/**
 * 将 Markdown 笔记渲染为 HTML
 */
export function renderMarkdown(text) {
  if (!text) return ''
  return md.render(text)
}

/**
 * 复制到剪贴板：优先 Clipboard API，非安全上下文（file://）降级 execCommand
 */
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch (e) {
    /* 继续走降级方案 */
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch (e) {
    ok = false
  }
  document.body.removeChild(ta)
  return ok
}
