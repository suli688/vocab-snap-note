/* VocabSnap · 词影笔记 - Core App Logic */

const STORAGE_KEYS = {
  SETTINGS: 'vocabsnap_settings_v1',
  NOTES: 'vocabsnap_notes_v1',
};

const PROVIDERS = {
  deepseek: {
    name: 'DeepSeek 官方 API',
    type: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-flash',
    tip: '推荐 deepseek-flash（官方多模态视觉模型，直接支持识图）',
  },
  zhipu: {
    name: '智谱清言 BigModel',
    type: 'openai',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-4v-flash',
    tip: '推荐 glm-4v-flash（免费额度友好）或 glm-4v-plus',
  },
  siliconflow: {
    name: '硅基流动 SiliconFlow',
    type: 'openai',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-VL-72B-Instruct',
    tip: '推荐 Qwen/Qwen2.5-VL-72B-Instruct 或 Qwen/Qwen2.5-VL-7B-Instruct',
  },
  dashscope: {
    name: '阿里云百炼 / 通义千问',
    type: 'openai',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-vl-plus',
    tip: '推荐 qwen-vl-plus 或 qwen-vl-max',
  },
  ark: {
    name: '火山方舟 / 豆包视觉',
    type: 'openai',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    defaultModel: 'doubao-1-5-vision-pro-32k-250115',
    tip: '也可填写你在火山方舟创建的推理接入点 ID（ep-xxxx）',
  },
  gemini: {
    name: 'Google Gemini',
    type: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    tip: '推荐 gemini-2.5-flash（识图准且免费额度高）',
  },
  openai: {
    name: 'OpenAI',
    type: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    tip: '推荐 gpt-4o-mini（性价比高）或 gpt-4o',
  },
  custom: {
    name: '自定义 OpenAI 兼容接口',
    type: 'openai',
    baseUrl: '',
    defaultModel: '',
    tip: '填写任意支持 OpenAI Vision 格式的 Base URL 和模型名',
  },
};

const DEMO_NOTE = {
  id: 'demo_flush_group',
  createdAt: Date.now(),
  starred: true,
  targetWord: 'flush',
  groupSummary: '这一组词都是以 fl-/g- 开头、结尾为 -sh 的高频形近词，重点区分中间元音：a(闪光) / u(冲洗脸红) / e(肉) / g+u(涌出)。',
  words: [
    {
      word: 'flush',
      phonetic: '/flʌʃ/',
      pos: 'vi. vt.',
      meaning: '(使) 脸红；冲洗（马桶）',
      isTarget: true,
      memoryTip: '中间是 u，像水流冲进马桶/下水道；也指血液涌上脸颊（脸红）。',
      example: 'She flushed with embarrassment. / Don\'t forget to flush the toilet.',
    },
    {
      word: 'flash',
      phonetic: '/flæʃ/',
      pos: 'vi. vt.',
      meaning: '(使) 闪光；用光发出信号；闪现',
      isTarget: false,
      memoryTip: '中间是 a，像闪电/闪光灯的光束（Flash 闪电侠）。',
      example: 'Lightning flashed across the dark sky.',
    },
    {
      word: 'flesh',
      phonetic: '/fleʃ/',
      pos: 'n.',
      meaning: '肉；（人体的）皮肤；果肉；肉体',
      isTarget: false,
      memoryTip: '中间是 e，联想 eat（吃肉），指果肉或人体的肉。',
      example: 'The fruit has sweet yellow flesh.',
    },
    {
      word: 'gush',
      phonetic: '/ɡʌʃ/',
      pos: 'vi.',
      meaning: '喷出，涌出',
      isTarget: false,
      memoryTip: '与 flush 同押 -ush，g 像喷涌而出的水流管道。',
      example: 'Water gushed out of the broken pipe.',
    },
  ],
};

// State
let state = {
  settings: loadSettings(),
  notes: loadNotes(),
  activeTab: 'snap',
  filter: 'all',
  searchQuery: '',
  quizMode: false,
  queue: [],
  latestNoteId: null,
  editingRef: null, // { noteId, wordIdx }
};

// DOM refs
const $ = (id) => document.getElementById(id);

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    provider: 'deepseek',
    baseUrl: PROVIDERS.deepseek.baseUrl,
    model: PROVIDERS.deepseek.defaultModel,
    apiKey: '',
    includeExamples: true,
  };
}

function saveSettingsToStorage() {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
}

function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTES);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

function saveNotesToStorage() {
  localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(state.notes));
}

// Toast
let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

// Tab switching
function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  $(`view-${tab}`).classList.add('active');
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  if (tab === 'notes') renderNotesList();
  if (tab === 'snap') updateApiBanner();
}

function updateApiBanner() {
  $('apiBanner').hidden = Boolean(state.settings.apiKey && state.settings.apiKey.trim());
}

function updateBadges() {
  const total = state.notes.length;
  const starred = state.notes.filter((n) => n.starred).length;
  const todayStr = new Date().toDateString();
  const today = state.notes.filter((n) => new Date(n.createdAt).toDateString() === todayStr).length;

  $('countAll').textContent = total;
  $('countStarred').textContent = starred;
  $('countToday').textContent = today;

  const navBadge = $('navNotesBadge');
  navBadge.textContent = total > 99 ? '99+' : total;
  navBadge.hidden = total === 0;
}

// Image compression (saves tokens & bandwidth significantly)
function compressImageToBase64(file, maxWidth = 960, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片格式不支持'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Build strict JSON prompt for confusable vocab screenshot
function buildVisionPrompt(includeExamples) {
  const exampleField = includeExamples
    ? `"example": "一句简短自然的英文例句（附简短中文翻译）"`
    : `"example": ""`;

  return `你是一位精通英语词汇教学与形近词辨析的助手。
用户上传了一张背单词 App（如墨墨/扇贝/不背单词/百词斩）的选择题截图。
图中顶部有一个主英文单词（及音标），下方有若干个（通常是 4 个）中文释义选项。

请你完成以下任务：
1. 识别顶部的主英文单词（targetWord）。
2. 逐条读取下方的每一个中文释义选项（保留其词性和核心释义）。
3. 精准推导出**每一个选项**对应的英文单词：
   - 其中 1 个选项是主单词本身的释义，标记 "isTarget": true。
   - 其余干扰项通常是背单词软件按**形近词/音近词/同根易混词**挑选的（例如主词是 flush，干扰项往往是 flash / flesh / gush，而不是毫不相干的近义词）。请优先结合拼写相似度与准确释义反推最贴切的英文单词！
4. 为每个单词补充标准美式音标、简洁好记的**对比记忆/区分技巧**（指出拼写差异或联想），${includeExamples ? '以及一句简短实用例句' : '不需要例句（example留空字符串）'}。
5. 给出一句整体辨析总结（groupSummary），点明这组词的拼写或记忆规律。

请严格只输出一个合法的 JSON 对象，不要包含任何多余文字或解释，结构如下：
{
  "targetWord": "主单词",
  "groupSummary": "一句话总结这组形近词的辨析规律",
  "words": [
    {
      "word": "英文单词",
      "phonetic": "/音标/",
      "pos": "词性如 vi. vt.",
      "meaning": "截图中的中文释义",
      "isTarget": true,
      "memoryTip": "简明对比记忆技巧",
      ${exampleField}
    }
  ]
}`;
}

function extractJsonFromText(text) {
  let cleaned = (text || '').trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) cleaned = fenceMatch[1].trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  return JSON.parse(cleaned);
}

// Call Vision AI (Single-turn stateless request: never accumulates history tokens!)
async function recognizeScreenshot(base64, mimeType) {
  const { provider, baseUrl, model, apiKey, includeExamples } = state.settings;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('请先在「设置」页填写 API Key');
  }

  const prompt = buildVisionPrompt(includeExamples);
  const providerMeta = PROVIDERS[provider] || PROVIDERS.custom;

  let rawText = '';

  if (providerMeta.type === 'gemini') {
    const cleanBase = (baseUrl || PROVIDERS.gemini.baseUrl).replace(/\/+$/, '');
    const url = `${cleanBase}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64 } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Gemini 接口错误 (${res.status}): ${errBody.slice(0, 160)}`);
    }
    const data = await res.json();
    rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else {
    // OpenAI-compatible Vision API (智谱 / 硅基流动 / 通义千问 / 豆包 / OpenAI / 自定义)
    const cleanBase = (baseUrl || providerMeta.baseUrl).replace(/\/+$/, '');
    const url = cleanBase.endsWith('/chat/completions')
      ? cleanBase
      : `${cleanBase}/chat/completions`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: model.trim(),
        temperature: 0.2,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64}`,
                },
              },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`接口错误 (${res.status}): ${errBody.slice(0, 180)}`);
    }
    const data = await res.json();
    rawText = data?.choices?.[0]?.message?.content || '';
  }

  const parsed = extractJsonFromText(rawText);
  if (!parsed || !Array.isArray(parsed.words) || parsed.words.length === 0) {
    throw new Error('模型返回格式异常，请重试或更换视觉模型');
  }

  return {
    id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
    starred: false,
    targetWord: parsed.targetWord || parsed.words[0].word || 'Unknown',
    groupSummary: parsed.groupSummary || '',
    words: parsed.words.map((w) => ({
      word: String(w.word || '').trim(),
      phonetic: String(w.phonetic || '').trim(),
      pos: String(w.pos || '').trim(),
      meaning: String(w.meaning || '').trim(),
      isTarget: Boolean(w.isTarget),
      memoryTip: String(w.memoryTip || '').trim(),
      example: String(w.example || '').trim(),
    })),
  };
}

// Queue handling for single or batch images
async function handleFiles(files) {
  const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
  if (!imageFiles.length) {
    showToast('请选择图片文件');
    return;
  }

  if (!state.settings.apiKey || !state.settings.apiKey.trim()) {
    showToast('请先在「设置」页填入 API Key');
    switchTab('settings');
    return;
  }

  const newItems = imageFiles.map((file, idx) => ({
    id: `q_${Date.now()}_${idx}`,
    file,
    name: file.name || `截图_${idx + 1}.jpg`,
    thumb: '',
    status: 'pending', // pending | processing | done | error
    message: '等待处理...',
  }));

  state.queue = [...newItems, ...state.queue];
  renderQueue();

  for (const item of newItems) {
    item.status = 'processing';
    item.message = '正在压缩并识图...';
    renderQueue();

    try {
      const { dataUrl, base64, mimeType } = await compressImageToBase64(item.file);
      item.thumb = dataUrl;
      renderQueue();

      const note = await recognizeScreenshot(base64, mimeType);
      state.notes.unshift(note);
      state.latestNoteId = note.id;
      saveNotesToStorage();
      updateBadges();

      item.status = 'done';
      item.message = `识别完成：${note.words.map((w) => w.word).join(' / ')}`;
      renderQueue();
      renderLatestNote();
      showToast(`已生成「${note.targetWord}」辨析笔记`);
    } catch (err) {
      item.status = 'error';
      item.message = err.message || '识别失败';
      renderQueue();
    }
  }
}

function renderQueue() {
  const section = $('queueSection');
  const list = $('queueList');
  if (!state.queue.length) {
    section.hidden = true;
    return;
  }
  section.hidden = false;
  list.innerHTML = state.queue
    .map((item) => {
      const rightIcon =
        item.status === 'processing'
          ? '<div class="spinner"></div>'
          : item.status === 'done'
          ? '<span>✅</span>'
          : item.status === 'error'
          ? '<span>❌</span>'
          : '<span>⏳</span>';

      return `
        <div class="queue-item">
          ${item.thumb ? `<img class="queue-thumb" src="${item.thumb}" alt="缩略图" />` : '<div class="queue-thumb"></div>'}
          <div class="queue-info">
            <div class="queue-name">${escapeHtml(item.name)}</div>
            <div class="queue-status ${item.status}">${escapeHtml(item.message)}</div>
          </div>
          ${rightIcon}
        </div>
      `;
    })
    .join('');
}

function renderLatestNote() {
  const section = $('latestSection');
  const container = $('latestNoteContainer');
  const note = state.notes.find((n) => n.id === state.latestNoteId);
  if (!note) {
    section.hidden = true;
    return;
  }
  section.hidden = false;
  container.innerHTML = renderNoteCardHtml(note, false);
}

// Render Note Card HTML
function renderNoteCardHtml(note, allowQuizMask) {
  const dateStr = formatDate(note.createdAt);
  const wordsHtml = note.words
    .map((w, idx) => {
      const targetBadge = w.isTarget ? '<span class="target-tag">主词</span>' : '';
      return `
        <div class="word-row ${w.isTarget ? 'is-target' : ''}">
          <div class="word-row-top">
            <div class="word-left">
              <span class="word-en" data-action="reveal">${escapeHtml(w.word)}</span>
              ${w.phonetic ? `<span class="word-phonetic">${escapeHtml(w.phonetic)}</span>` : ''}
              ${targetBadge}
            </div>
            <div class="word-row-btns">
              <button class="speak-btn" data-action="speak" data-word="${escapeAttr(w.word)}" title="朗读发音">🔊</button>
              <button class="edit-word-btn" data-action="edit-word" data-note-id="${escapeAttr(note.id)}" data-word-idx="${idx}" title="编辑词条">✏️</button>
            </div>
          </div>
          <div class="word-meaning">
            ${w.pos ? `<span class="word-pos">${escapeHtml(w.pos)}</span>` : ''}${escapeHtml(w.meaning)}
          </div>
          ${w.memoryTip ? `<div class="word-tip">💡 ${escapeHtml(w.memoryTip)}</div>` : ''}
          ${w.example ? `<div class="word-example">📖 ${escapeHtml(w.example)}</div>` : ''}
        </div>
      `;
    })
    .join('');

  return `
    <article class="note-card ${allowQuizMask && state.quizMode ? 'quiz-mode' : ''}" data-note-id="${escapeAttr(note.id)}">
      <div class="note-card-head">
        <div>
          <div class="note-title-row">
            <span class="note-main-word">${escapeHtml(note.targetWord)}</span>
            <span class="note-meta">共 ${note.words.length} 个词</span>
          </div>
          <div class="note-meta">${dateStr}</div>
        </div>
        <div class="note-head-actions">
          <button class="mini-icon-btn ${note.starred ? 'starred' : ''}" data-action="star" data-note-id="${escapeAttr(note.id)}" title="收藏">
            ${note.starred ? '★' : '☆'}
          </button>
          <button class="mini-icon-btn" data-action="copy-md" data-note-id="${escapeAttr(note.id)}" title="复制 Markdown 笔记">📋</button>
          <button class="mini-icon-btn" data-action="delete" data-note-id="${escapeAttr(note.id)}" title="删除">🗑️</button>
        </div>
      </div>
      ${note.groupSummary ? `<div class="note-summary">${escapeHtml(note.groupSummary)}</div>` : ''}
      <div class="word-items">${wordsHtml}</div>
    </article>
  `;
}

function renderNotesList() {
  updateBadges();
  const listEl = $('notesList');
  const emptyEl = $('notesEmpty');
  const q = state.searchQuery.trim().toLowerCase();
  const todayStr = new Date().toDateString();

  const filtered = state.notes.filter((note) => {
    if (state.filter === 'starred' && !note.starred) return false;
    if (state.filter === 'today' && new Date(note.createdAt).toDateString() !== todayStr) return false;
    if (q) {
      const hay = [
        note.targetWord,
        note.groupSummary,
        ...note.words.flatMap((w) => [w.word, w.meaning, w.memoryTip]),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  if (!filtered.length) {
    listEl.innerHTML = '';
    emptyEl.hidden = false;
    return;
  }

  emptyEl.hidden = true;
  listEl.innerHTML = filtered.map((n) => renderNoteCardHtml(n, true)).join('');
}

// Markdown formatting
function noteToMarkdown(note) {
  const lines = [];
  lines.push(`## 形近词辨析：${note.targetWord}`);
  lines.push(`> 记录时间：${formatDate(note.createdAt)}`);
  if (note.groupSummary) lines.push(`> **辨析规律**：${note.groupSummary}`);
  lines.push('');
  lines.push('| 单词 | 音标 | 词性与释义 | 记忆技巧 |');
  lines.push('| :--- | :--- | :--- | :--- |');
  for (const w of note.words) {
    const tag = w.isTarget ? ' ⭐' : '';
    const posMeaning = `${w.pos ? `\`${w.pos}\` ` : ''}${w.meaning}`.replace(/\|/g, '\\|');
    const tip = (w.memoryTip || '-').replace(/\|/g, '\\|');
    lines.push(`| **${w.word}**${tag} | ${w.phonetic || '-'} | ${posMeaning} | ${tip} |`);
  }
  const examples = note.words.filter((w) => w.example);
  if (examples.length) {
    lines.push('');
    lines.push('**例句参考：**');
    for (const w of examples) {
      lines.push(`- **${w.word}**: ${w.example}`);
    }
  }
  return lines.join('\n');
}

// Speech synthesis
function speakWord(word) {
  if (!('speechSynthesis' in window)) {
    showToast('当前浏览器不支持语音朗读');
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(word);
  utter.lang = 'en-US';
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}

// Copy helper
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('已复制 Markdown 笔记');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast('已复制 Markdown 笔记');
  }
}

// Download helper
function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportAllMarkdown() {
  if (!state.notes.length) {
    showToast('还没有可导出的笔记');
    return;
  }
  const md = `# 词影笔记 · 形近词单词本\n\n共 ${state.notes.length} 组\n\n---\n\n` + state.notes.map(noteToMarkdown).join('\n\n---\n\n');
  downloadFile(`词影笔记_${new Date().toISOString().slice(0, 10)}.md`, md, 'text/markdown;charset=utf-8');
  showToast('已导出 Markdown 文件');
}

// Settings UI sync
function syncSettingsForm() {
  const s = state.settings;
  $('providerSelect').value = s.provider || 'deepseek';
  $('baseUrlInput').value = s.baseUrl || '';
  $('modelInput').value = s.model || '';
  $('apiKeyInput').value = s.apiKey || '';
  $('includeExamples').checked = s.includeExamples !== false;
  updateProviderTips(s.provider);
}

function updateProviderTips(providerKey) {
  const meta = PROVIDERS[providerKey] || PROVIDERS.custom;
  $('modelTip').textContent = meta.tip || '';
  $('baseUrlGroup').hidden = false;
}

async function testApiConnection() {
  const resultEl = $('testResult');
  resultEl.hidden = false;
  resultEl.className = 'test-result';
  resultEl.textContent = '正在测试接口连通性...';

  saveFormToState();
  const { provider, baseUrl, model, apiKey } = state.settings;
  if (!apiKey.trim()) {
    resultEl.className = 'test-result err';
    resultEl.textContent = '请先输入 API Key';
    return;
  }

  try {
    const meta = PROVIDERS[provider] || PROVIDERS.custom;
    if (meta.type === 'gemini') {
      const cleanBase = (baseUrl || PROVIDERS.gemini.baseUrl).replace(/\/+$/, '');
      const url = `${cleanBase}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Reply OK' }] }] }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 120)}`);
    } else {
      const cleanBase = (baseUrl || meta.baseUrl).replace(/\/+$/, '');
      const url = cleanBase.endsWith('/chat/completions') ? cleanBase : `${cleanBase}/chat/completions`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: model.trim(),
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Reply OK' }],
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 120)}`);
    }
    resultEl.className = 'test-result ok';
    resultEl.textContent = '✅ 连接成功！现在可以去「识图」页上传截图了。';
  } catch (err) {
    resultEl.className = 'test-result err';
    resultEl.textContent = `❌ 连接失败：${err.message}`;
  }
}

function saveFormToState() {
  state.settings = {
    provider: $('providerSelect').value,
    baseUrl: $('baseUrlInput').value.trim(),
    model: $('modelInput').value.trim(),
    apiKey: $('apiKeyInput').value.trim(),
    includeExamples: $('includeExamples').checked,
  };
  saveSettingsToStorage();
  updateApiBanner();
}

// Edit Word Modal
function openEditModal(noteId, wordIdx) {
  const note = state.notes.find((n) => n.id === noteId);
  if (!note || !note.words[wordIdx]) return;
  const w = note.words[wordIdx];
  state.editingRef = { noteId, wordIdx };
  $('editWord').value = w.word;
  $('editPhonetic').value = w.phonetic;
  $('editPos').value = w.pos;
  $('editMeaning').value = w.meaning;
  $('editTip').value = w.memoryTip;
  $('editExample').value = w.example;
  $('editModal').hidden = false;
}

function closeEditModal() {
  $('editModal').hidden = true;
  state.editingRef = null;
}

function saveWordEdit() {
  if (!state.editingRef) return;
  const { noteId, wordIdx } = state.editingRef;
  const note = state.notes.find((n) => n.id === noteId);
  if (!note || !note.words[wordIdx]) return;
  const w = note.words[wordIdx];
  w.word = $('editWord').value.trim();
  w.phonetic = $('editPhonetic').value.trim();
  w.pos = $('editPos').value.trim();
  w.meaning = $('editMeaning').value.trim();
  w.memoryTip = $('editTip').value.trim();
  w.example = $('editExample').value.trim();
  if (w.isTarget && w.word) note.targetWord = w.word;

  saveNotesToStorage();
  renderLatestNote();
  renderNotesList();
  closeEditModal();
  showToast('词条已更新');
}

// Utilities
function formatDate(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, '&#39;');
}

// Event Listeners
function bindEvents() {
  // Bottom Nav
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  $('btnGoSettings').addEventListener('click', () => switchTab('settings'));
  $('btnQuickExport').addEventListener('click', exportAllMarkdown);

  // Upload
  $('btnPickImages').addEventListener('click', () => $('fileInput').click());
  $('fileInput').addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length) {
      handleFiles(e.target.files);
      e.target.value = '';
    }
  });

  // Drag & Drop
  const dz = $('dropZone');
  dz.addEventListener('dragover', (e) => {
    e.preventDefault();
    dz.classList.add('drag-over');
  });
  dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    dz.classList.remove('drag-over');
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  });

  // Clipboard Paste (PC convenient)
  window.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files = [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length && state.activeTab === 'snap') {
      handleFiles(files);
    }
  });

  // Demo Note
  $('btnTryDemo').addEventListener('click', () => {
    const exists = state.notes.some((n) => n.id === DEMO_NOTE.id);
    if (!exists) {
      state.notes.unshift({ ...DEMO_NOTE, createdAt: Date.now() });
      saveNotesToStorage();
    }
    state.latestNoteId = DEMO_NOTE.id;
    updateBadges();
    renderLatestNote();
    showToast('已加载 flush 示例辨析笔记');
  });

  $('btnClearQueue').addEventListener('click', () => {
    state.queue = [];
    renderQueue();
  });

  // Delegated actions on note cards
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'speak') {
      speakWord(target.dataset.word);
    } else if (action === 'reveal') {
      target.classList.toggle('revealed');
    } else if (action === 'star') {
      const note = state.notes.find((n) => n.id === target.dataset.noteId);
      if (note) {
        note.starred = !note.starred;
        saveNotesToStorage();
        renderLatestNote();
        renderNotesList();
      }
    } else if (action === 'copy-md') {
      const note = state.notes.find((n) => n.id === target.dataset.noteId);
      if (note) copyText(noteToMarkdown(note));
    } else if (action === 'delete') {
      const id = target.dataset.noteId;
      if (confirm('确定删除这组单词笔记吗？')) {
        state.notes = state.notes.filter((n) => n.id !== id);
        if (state.latestNoteId === id) state.latestNoteId = null;
        saveNotesToStorage();
        updateBadges();
        renderLatestNote();
        renderNotesList();
        showToast('已删除');
      }
    } else if (action === 'edit-word') {
      openEditModal(target.dataset.noteId, Number(target.dataset.wordIdx));
    }
  });

  // Search & Filter
  $('searchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderNotesList();
  });

  document.querySelectorAll('.pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.filter = pill.dataset.filter;
      renderNotesList();
    });
  });

  $('toggleQuizMode').addEventListener('change', (e) => {
    state.quizMode = e.target.checked;
    renderNotesList();
  });

  // Settings
  $('providerSelect').addEventListener('change', (e) => {
    const key = e.target.value;
    const meta = PROVIDERS[key] || PROVIDERS.custom;
    $('baseUrlInput').value = meta.baseUrl;
    $('modelInput').value = meta.defaultModel;
    updateProviderTips(key);
  });

  $('btnToggleKey').addEventListener('click', () => {
    const input = $('apiKeyInput');
    const isPwd = input.type === 'password';
    input.type = isPwd ? 'text' : 'password';
    $('btnToggleKey').textContent = isPwd ? '隐藏' : '显示';
  });

  $('btnSaveSettings').addEventListener('click', () => {
    saveFormToState();
    showToast('配置已保存到本地');
  });

  $('btnTestApi').addEventListener('click', testApiConnection);

  // Backup / Restore
  $('btnExportMd').addEventListener('click', exportAllMarkdown);
  $('btnExportJson').addEventListener('click', () => {
    downloadFile(
      `vocabsnap_backup_${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(state.notes, null, 2),
      'application/json;charset=utf-8'
    );
    showToast('已导出 JSON 备份');
  });
  $('btnImportJson').addEventListener('click', () => $('importFileInput').click());
  $('importFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = JSON.parse(text);
      if (!Array.isArray(imported)) throw new Error('格式不正确');
      const existingIds = new Set(state.notes.map((n) => n.id));
      const merged = [...imported.filter((n) => n && n.id && !existingIds.has(n.id)), ...state.notes];
      state.notes = merged;
      saveNotesToStorage();
      updateBadges();
      renderNotesList();
      showToast(`已导入恢复，共 ${state.notes.length} 组笔记`);
    } catch {
      showToast('导入失败：JSON 文件格式无效');
    }
    e.target.value = '';
  });

  $('btnClearAllNotes').addEventListener('click', () => {
    if (!state.notes.length) return;
    if (confirm('确定清空全部本地笔记吗？建议先导出备份。')) {
      state.notes = [];
      state.latestNoteId = null;
      saveNotesToStorage();
      updateBadges();
      renderLatestNote();
      renderNotesList();
      showToast('已清空全部笔记');
    }
  });

  // Modal
  $('btnCloseModal').addEventListener('click', closeEditModal);
  $('btnCancelModal').addEventListener('click', closeEditModal);
  $('btnSaveWordEdit').addEventListener('click', saveWordEdit);
}

// Register Service Worker for PWA offline capability
function registerServiceWorker() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

// Init
function init() {
  syncSettingsForm();
  updateApiBanner();
  updateBadges();
  bindEvents();
  registerServiceWorker();
}

init();
