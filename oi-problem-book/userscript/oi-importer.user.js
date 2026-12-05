// ==UserScript==
// @name         OI 题库一键录入 (洛谷 / Codeforces)
// @namespace    https://github.com/oi-problem-book
// @version      1.0.0
// @description  在洛谷/Codeforces 题目页、提交记录页注入「🚀 存入我的题库」按钮，自动抓取题号、标题、来源、难度、标签与 C++ 代码，组装成与本地 Vue 刷题展示网站完全一致的 problems.json 格式，一键复制后手动覆盖即可。纯前端，无数据库、无后端。
// @author       OIer
// @match        https://www.luogu.com.cn/problem/*
// @match        https://www.luogu.com.cn/record/*
// @match        https://codeforces.com/problemset/problem/*
// @match        https://codeforces.com/contest/*/problem/*
// @match        https://codeforces.com/contest/*/submission*
// @match        https://codeforces.com/submissions/*
// @run-at       document-idle
// @grant        GM_setClipboard
// @grant        GM_registerMenuCommand
// @noframes
// @license      MIT
// ==/UserScript==

(function () {
  'use strict'

  /* ================================================================
   * 工具函数
   * ================================================================ */

  const $ = (sel, root) => (root || document).querySelector(sel)
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel))
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '')

  /** 优先走 Tampermonkey 的 GM_setClipboard，失败降级到 execCommand */
  function copyToClipboard(text) {
    return new Promise((resolve) => {
      try {
        if (typeof GM_setClipboard === 'function') {
          GM_setClipboard(text, { type: 'text', mimetype: 'text/plain' })
          resolve(true)
          return
        }
      } catch (e) { /* ignore, 继续降级 */ }
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;'
        document.body.appendChild(ta)
        ta.select()
        const ok = document.execCommand('copy')
        ta.remove()
        resolve(ok)
      } catch (e) {
        resolve(false)
      }
    })
  }

  /** 从 <pre> 里抠出 C++ 源码（去掉行号列） */
  function extractCpp(preEl) {
    if (!preEl) return ''
    let code = preEl.innerText || preEl.textContent || ''
    // 防御性清洗：某些站点会把 "1 " "2 " 行号拼进 innerText
    code = code.replace(/^\s*\d+\s(?=[#\/\} ])/gm, '')
    return code.trim()
  }

  /* ================================================================
   * 站点解析器：返回 { id, title, source, difficulty, tags, status, code, notes }
   * 字段顺序与 Vue 项目 src/data/problems.json 严格一致
   * ================================================================ */

  // ---------------- 洛谷 ----------------
  function parseLuogu() {
    const data = { source: '洛谷', difficulty: '', tags: [], status: '未做', code: '', notes: '' }
    const url = location.href

    // ---- 题目页 ----
    if (/\/problem\//.test(url)) {
      // 题号 + 标题：<h1 class="title"><span class="markup-title-pid">P3372</span>【模板】线段树 1</h1>
      const h1 = $('div.problem div.title h1, h1.title, .ui-content h1')
      const urlId = (url.match(/\/problem\/([A-Za-z0-9_-]+)/i) || [])[1] || ''
      if (h1) {
        const pidEl = $('.markup-title-pid', h1)
        const pid = pidEl ? txt(pidEl) : (txt(h1).match(/^[A-Za-z]*\d+/) || [''])[0]
        data.id = pid || urlId.toUpperCase()
        data.title = h1.textContent.replace(pid, '').trim() || document.title.split(' - ')[0].trim()
      } else {
        data.id = urlId.toUpperCase()
        data.title = document.title.split(' - ')[0].trim()
      }

      // 难度：官方评分徽章 / 文字难度（入门 / 普及+/提高 / 省选+/NOI）
      const diffNodes = $$('.ui-content .badge-difficulty, .score-card, .difficulty, .ui-content span')
      for (const n of diffNodes) {
        const dm = txt(n).match(/(入门|普及[-\s]?\/?[-\s]?提高\+?|省选[-\s]?\/?[-\s]?NOI\+?|NOI)/)
        if (dm) { data.difficulty = dm[1].replace(/\s+/g, ''); break }
      }

      // 标签：题目页「题目标签」区域 / 侧栏锚点
      const tagNodes = $$('.ui-content a[href*="/problem-tag"], .tags-container a, .problem-tags a')
      data.tags = [...new Set(tagNodes.map(txt).filter((t) => t && !/题目标签|更多/.test(t)))].slice(0, 8)

      // 状态：若页面出现"已通过/AC"类个人提示则标 AC，否则保持"未做"
      const mine = txt($('.luogu-badge-green')) + ' ' + txt($('[class*="pass"]'))
      if (/通过|Accepted/i.test(mine)) data.status = 'AC'
    }

    // ---- 提交记录页 ----
    if (/\/record/.test(url)) {
      const pidLink = $('a[href*="/problem/"]')
      if (pidLink) {
        const hm = (pidLink.getAttribute('href') || '').match(/\/problem\/([A-Za-z0-9_-]+)/i)
        data.id = hm ? hm[1].toUpperCase() : txt(pidLink).match(/[A-Za-z]+\d+/)?.[0] || ''
        const span = $$('span', pidLink).pop()
        data.title = span ? txt(span) : txt(pidLink)
      }
      // 状态徽章（通过 / 答案错误 / 超时 ...）
      const statusText = txt($('.ui-content .status')) + ' ' + txt($('table tbody td:first-child'))
      const smap = { 通过: 'AC', Accepted: 'AC', 答案错误: 'WA', Wrong: 'WA', 超时: 'TLE', TLE: 'TLE' }
      for (const k in smap) { if (new RegExp(k, 'i').test(statusText)) { data.status = smap[k]; break } }
      // 提交代码
      const codePre = $('#submit-code pre, .submit-code pre, pre.language-cpp, pre code')
      data.code = extractCpp(codePre || $$('pre').find((p) => /#include|int main/.test(p.textContent)))
    }

    // 通用兜底：任何洛谷页面若有可见的 C++ 代码块，一并抓来
    if (!data.code) {
      const cand = $$('pre').find((p) => /#include\s*<[^>]+>/.test(p.textContent))
      if (cand) data.code = extractCpp(cand)
    }
    if (!data.id) {
      const m = url.match(/\/problem\/([A-Za-z0-9_-]+)/i)
      if (m) data.id = m[1].toUpperCase()
    }
    data.notes = `> 来源链接：${url}\n\n`
    return data
  }

  // ---------------- Codeforces ----------------
  function parseCF() {
    const data = { source: 'Codeforces', difficulty: '', tags: [], status: '未做', code: '', notes: '' }
    const url = location.href

    // ---- 题目页 ----
    const pm = url.match(/\/(?:problemset\/problem|contest\/(\d+)\/problem)\/([A-Za-z0-9_]+)/)
    if (pm) {
      const legend = $('#legend')
      const nameEl = $('.title', legend) || $('#problem-name')
      data.title = txt(nameEl) || document.title.split(' - ')[0].trim()
      // 题号形如 "A. Theatre Square"
      const letter = data.title.match(/^([A-Z]\d?)\b/)
      const contest = pm[1] || (url.match(/problemset\/problem\/(\d+)/) || [])[1] || ''
      data.id = (letter ? letter[1] : pm[2]) + (contest ? ` (CF${contest})` : '')
      // 难度：star-rating / problem-metas 里的 rating
      const stars = $$('.star-rating', legend)
      const meta = txt($('.problem-metas', legend))
      const rm = meta.match(/(\d{3,4})/)
      if (stars.length) data.difficulty = `${stars.length}★`
      if (rm) data.difficulty = `Rating ${rm[1]}`
      // 标签：页脚 tagBox
      data.tags = [...new Set($$('#tagBox a, .problem-tags a').map(txt).filter(Boolean))].slice(0, 8)
    }

    // ---- 提交页 ----
    if (/submission/i.test(url)) {
      const table = $('.submit-table, table.submissions') || $('#pageContent table')
      const firstRow = table ? $('tbody tr', table) : null
      if (firstRow) {
        const probLink = $('a[href*="/problem"]', firstRow)
        if (probLink) {
          const href = probLink.getAttribute('href') || ''
          const hm = href.match(/problem\/(\d+)\/([A-Za-z0-9_]+)/)
          const label = txt(probLink).match(/^([A-Z]\d?)/)
          data.id = (label ? label[1] : (hm ? hm[2] : '')) + (hm ? ` (CF${hm[1]})` : '')
          const span = $$('span', probLink).pop()
          data.title = span ? txt(span) : txt(probLink)
        }
        const verdict = txt(firstRow)
        const vm = verdict.match(/Accepted|Wrong Answer|Time Limit Exceeded/)
        if (vm) data.status = { Accepted: 'AC', 'Wrong Answer': 'WA', 'Time Limit Exceeded': 'TLE' }[vm[0]]
      }
      // 单条提交详情里的源码：pre.programmatic-content
      const codePre = $('pre.programmatic-content') || $$('pre').find((p) => /#include/.test(p.textContent))
      data.code = extractCpp(codePre)
    }

    // 通用兜底
    if (!data.code) {
      const cand = $$('pre').find((p) => /#include\s*</.test(p.textContent))
      if (cand) data.code = extractCpp(cand)
    }
    if (!data.id) {
      const m = url.match(/\/([A-Za-z0-9_]+)\/?$/)
      data.id = m ? m[1].toUpperCase() : ''
    }
    data.notes = `> Source link: ${url}\n\n`
    return data
  }

  /* ================================================================
   * JSON 组装（字段顺序与 Vue 端 store.dumpJson 保持一致）
   * ================================================================ */
  function buildProblem(d) {
    return {
      id: d.id || '',
      title: d.title || '',
      source: d.source || '',
      difficulty: d.difficulty || '',
      tags: d.tags || [],
      status: d.status || '未做',
      code: d.code || '',
      notes: d.notes || '',
    }
  }

  function dumpSingle(p) {
    return JSON.stringify(p, null, 2)
  }

  /* ================================================================
   * UI：悬浮按钮 + 模态框（全部内联样式，避免污染/被污染站点样式）
   * ================================================================ */
  const STYLE_ID = 'oi-importer-style'

  function injectStyle() {
    if ($('#' + STYLE_ID)) return
    const css = document.createElement('style')
    css.id = STYLE_ID
    css.textContent = `
      #oi-fab{position:fixed;top:16px;right:16px;z-index:2147483646;padding:10px 18px;border:none;border-radius:999px;
        background:linear-gradient(135deg,#ff6a00,#ee0979);color:#fff;font-size:14px;font-weight:700;cursor:pointer;
        box-shadow:0 6px 20px rgba(238,9,121,.4);transition:transform .15s ease;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;}
      #oi-fab:hover{transform:translateY(-2px) scale(1.03);}
      #oi-mask{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:2147483646;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;}
      #oi-modal{width:min(860px,92vw);max-height:86vh;background:#fff;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.35);}
      #oi-modal header{padding:14px 20px;background:linear-gradient(135deg,#ff6a00,#ee0979);color:#fff;display:flex;justify-content:space-between;align-items:center;}
      #oi-modal header b{font-size:16px;}
      #oi-close{background:transparent;border:none;color:#fff;font-size:20px;cursor:pointer;line-height:1;}
      #oi-body{padding:16px 20px;overflow:auto;}
      #oi-body .row{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;}
      #oi-body label{font-size:12px;color:#64748b;display:block;margin-bottom:3px;}
      #oi-body input,#oi-body select,#oi-body textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:7px 10px;font-size:13px;color:#0f172a;background:#f8fafc;}
      #oi-body textarea{min-height:180px;font-family:ui-monospace,Consolas,Menlo,monospace;white-space:pre;}
      #oi-json{background:#0d1117;color:#c9d1d9;border-radius:10px;padding:14px;font:12px/1.6 ui-monospace,Consolas,Menlo,monospace;white-space:pre;overflow:auto;max-height:300px;margin-top:4px;}
      #oi-foot{padding:12px 20px;border-top:1px solid #e2e8f0;display:flex;gap:10px;justify-content:flex-end;background:#f8fafc;}
      #oi-foot button{border:none;border-radius:8px;padding:9px 18px;font-size:13px;font-weight:700;cursor:pointer;}
      .oi-primary{background:#ee0979;color:#fff;}
      .oi-ghost{background:#e2e8f0;color:#334155;}
      .oi-toast{position:fixed;bottom:30px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:10px 22px;border-radius:999px;font-size:13px;z-index:2147483647;opacity:0;transition:opacity .25s;}
      .oi-warn{color:#b45309;background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:8px 12px;font-size:12px;margin-bottom:10px;}
    `
    document.head.appendChild(css)
  }

  function toast(msg) {
    let t = $('#oi-toast')
    if (!t) {
      t = document.createElement('div')
      t.id = 'oi-toast'
      t.className = 'oi-toast'
      document.body.appendChild(t)
    }
    t.textContent = msg
    t.style.opacity = '1'
    setTimeout(() => (t.style.opacity = '0'), 1800)
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  }

  function field(label, inner) {
    return `<div style="flex:1;min-width:180px;"><label>${label}</label>${inner}</div>`
  }

  function openModal(problem) {
    const old = $('#oi-mask')
    if (old) old.remove()

    const mask = document.createElement('div')
    mask.id = 'oi-mask'
    const opt = (arr, cur) => arr.map((v) => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('')

    mask.innerHTML = `
      <div id="oi-modal">
        <header><b>🚀 存入我的题库 — JSON 预览</b><button id="oi-close" title="关闭">×</button></header>
        <div id="oi-body">
          ${!problem.code ? '<div class="oi-warn">⚠️ 未在本页解析到 C++ 代码，可在下方手动粘贴后再复制。</div>' : ''}
          ${!problem.difficulty ? '<div class="oi-warn">⚠️ 未解析到难度，请手动选择或填写。</div>' : ''}
          <div class="row">
            ${field('题号 id', `<input id="f-id" value="${esc(problem.id)}">`)}
            ${field('题目名称 title', `<input id="f-title" value="${esc(problem.title)}">`)}
          </div>
          <div class="row">
            ${field('来源 source', `<select id="f-source">${opt(['洛谷', 'Codeforces'], problem.source)}</select>`)}
            ${field('难度 difficulty', `<input id="f-diff" value="${esc(problem.difficulty || '')}" placeholder="如 普及+/提高 / Rating 1300">`)}
            ${field('状态 status', `<select id="f-status">${opt(['AC', 'WA', 'TLE', '未做'], problem.status)}</select>`)}
          </div>
          <div class="row">
            ${field('标签 tags（逗号分隔）', `<input id="f-tags" value="${esc((problem.tags || []).join(', '))}">`)}
          </div>
          <label>C++ 代码 code</label>
          <textarea id="f-code" spellcheck="false">${esc(problem.code)}</textarea>
          <div style="height:10px"></div>
          <label>笔记 notes（Markdown，可补充对拍/踩坑）</label>
          <textarea id="f-notes" spellcheck="false" style="min-height:100px">${esc(problem.notes)}</textarea>
          <div style="height:12px"></div>
          <label>生成的 JSON（与 Vue 项目 problems.json 单条格式一致）</label>
          <div id="oi-json"></div>
        </div>
        <div id="oi-foot">
          <button class="oi-ghost" id="oi-refresh">↻ 根据表单刷新 JSON</button>
          <button class="oi-primary" id="oi-copy">📋 一键复制 JSON</button>
        </div>
      </div>`
    document.body.appendChild(mask)

    function collect() {
      return buildProblem({
        id: $('#f-id').value.trim(),
        title: $('#f-title').value.trim(),
        source: $('#f-source').value,
        difficulty: $('#f-diff').value.trim(),
        tags: $('#f-tags').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
        status: $('#f-status').value,
        code: $('#f-code').value,
        notes: $('#f-notes').value,
      })
    }
    function refresh() { $('#oi-json').textContent = dumpSingle(collect()) }
    refresh()

    $('#oi-refresh').onclick = refresh
    $('#oi-copy').onclick = async () => {
      const json = dumpSingle(collect()) + '\n'
      const ok = await copyToClipboard(json)
      toast(ok ? '✅ JSON 已复制！去把它追加进 /src/data/problems.json 数组开头即可' : '❌ 复制失败，请手动全选上方 JSON 复制')
    }
    $('#oi-close').onclick = () => mask.remove()
    mask.addEventListener('click', (e) => { if (e.target === mask) mask.remove() })
    document.addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape') { mask.remove(); document.removeEventListener('keydown', onKey) }
    })
  }

  /* ================================================================
   * 入口
   * ================================================================ */
  function run() {
    injectStyle()
    const fab = document.createElement('button')
    fab.id = 'oi-fab'
    fab.textContent = '🚀 存入我的题库'
    fab.title = '自动抓取当前页面的题目信息与代码，生成 problems.json 片段'
    document.body.appendChild(fab)
    fab.onclick = () => {
      const raw = /luogu\.com\.cn/.test(location.hostname) ? parseLuogu() : parseCF()
      openModal(buildProblem(raw))
    }

    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand('🚀 立即抓取并弹出 JSON', fab.onclick)
    }
  }

  // 洛谷是 Vue SPA，路由切换/DOM 重建后按钮可能丢失，做个轻量守护
  run()
  setInterval(() => {
    if (!$('#oi-fab')) run()
  }, 2000)
})()
