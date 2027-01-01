const STORAGE_KEY = 'syllabusflow_data_v1';

const SAMPLES = {
  cse: `Subject: Data Structures & Algorithms
- Arrays, Strings & Two Pointers
- Linked Lists (Singly, Doubly, Circular)
- Stacks, Queues & Monotonic Stack
- Binary Trees, BST & Traversals
- Graphs (BFS, DFS, Dijkstra, Topological Sort)
- Dynamic Programming (0/1 Knapsack, LIS, LCS)

Subject: Operating Systems
- Process Management & CPU Scheduling
- Threads & Concurrency
- Deadlocks & Banker's Algorithm
- Memory Management, Paging & Virtual Memory

Subject: Database Management Systems
- ER Model & Normalization (1NF to BCNF)
- SQL Queries, Joins & Indexing
- Transactions & ACID Properties`,

  upsc: `Subject: Indian Polity
- Historical Background & Making of Constitution
- Fundamental Rights, DPSP & Fundamental Duties
- Parliament, State Legislature & Judiciary
- Constitutional & Non-Constitutional Bodies

Subject: Modern Indian History
- Advent of Europeans & Revolt of 1857
- Indian National Movement (1885 - 1947)
- Post-Independence Consolidation`,

  science: `Subject: Physics
- Electrostatics & Capacitance
- Current Electricity & Kirchhoff's Laws
- Magnetic Effects of Current
- Ray Optics & Wave Optics

Subject: Chemistry
- Solutions & Electrochemistry
- Chemical Kinetics
- Coordination Compounds
- Aldehydes, Ketones & Carboxylic Acids`
};

let state = {
  subjects: [],
  selectedSubjectId: 'all',
  activeView: 'dashboard',
  searchQuery: '',
  statusFilter: 'all',
  doubtFilter: 'all'
};

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.subjects)) {
        state.subjects = parsed.subjects;
      }
    }
  } catch (e) {
    console.error('Failed to load state', e);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ subjects: state.subjects }));
}

function parseSyllabusText(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const subjects = [];
  let currentSubject = null;

  for (const line of lines) {
    const isSubjectHeader =
      /^(subject|unit|module|paper|section)\s*[:\-]/i.test(line) ||
      /^#{1,3}\s+/.test(line) ||
      (/^\d+[\.\)]\s+/.test(line) && !currentSubject);

    if (isSubjectHeader) {
      const cleanTitle = line
        .replace(/^(subject|unit|module|paper|section)\s*[:\-]\s*/i, '')
        .replace(/^#{1,3}\s+/, '')
        .replace(/^\d+[\.\)]\s+/, '')
        .trim();
      if (cleanTitle) {
        currentSubject = { id: uid(), name: cleanTitle, topics: [] };
        subjects.push(currentSubject);
      }
    } else {
      const cleanTopic = line
        .replace(/^[-*•]\s+/, '')
        .replace(/^\d+[\.\)]\s+/, '')
        .trim();
      if (!cleanTopic) continue;
      if (!currentSubject) {
        currentSubject = { id: uid(), name: 'General', topics: [] };
        subjects.push(currentSubject);
      }
      currentSubject.topics.push({
        id: uid(),
        title: cleanTopic,
        status: 'not_started',
        youtubeLinks: [],
        doubts: [],
        questions: []
      });
    }
  }
  return subjects;
}

function getAllTopics() {
  return state.subjects.flatMap(s => s.topics.map(t => ({ ...t, subjectId: s.id, subjectName: s.name })));
}

function renderStats() {
  const topics = getAllTopics();
  const total = topics.length;
  const completed = topics.filter(t => t.status === 'completed').length;
  const pct = total ? Math.round((completed / total) * 100) : 0;

  let videos = 0;
  let openDoubts = 0;
  let totalDoubts = 0;
  let bookmarks = 0;

  for (const t of topics) {
    videos += t.youtubeLinks.length;
    totalDoubts += t.doubts.length;
    openDoubts += t.doubts.filter(d => !d.resolved).length;
    bookmarks += t.questions.filter(q => q.bookmarked).length;
  }

  document.getElementById('stat-progress').textContent = `${pct}%`;
  document.getElementById('stat-topics-fraction').textContent = `${completed} / ${total} topics`;
  document.getElementById('stat-progress-bar').style.width = `${pct}%`;
  document.getElementById('stat-videos').textContent = videos;
  document.getElementById('stat-open-doubts').textContent = openDoubts;
  document.getElementById('stat-bookmarks').textContent = bookmarks;
  document.getElementById('nav-doubts-count').textContent = totalDoubts;
  document.getElementById('nav-bookmarks-count').textContent = bookmarks;
}

function renderSidebarSubjects() {
  const container = document.getElementById('subject-list');
  container.innerHTML = '';

  const allItem = document.createElement('div');
  allItem.className = `subject-item ${state.selectedSubjectId === 'all' ? 'active' : ''}`;
  allItem.innerHTML = `<span>All Subjects</span><span class="subject-progress-pill">${getAllTopics().length}</span>`;
  allItem.onclick = () => {
    state.selectedSubjectId = 'all';
    switchView('dashboard');
    renderAll();
  };
  container.appendChild(allItem);

  for (const sub of state.subjects) {
    const done = sub.topics.filter(t => t.status === 'completed').length;
    const item = document.createElement('div');
    item.className = `subject-item ${state.selectedSubjectId === sub.id ? 'active' : ''}`;
    item.innerHTML = `
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(sub.name)}</span>
      <span class="subject-progress-pill">${done}/${sub.topics.length}</span>
    `;
    item.onclick = () => {
      state.selectedSubjectId = sub.id;
      switchView('dashboard');
      renderAll();
    };
    container.appendChild(item);
  }
}

function renderTopics() {
  const container = document.getElementById('topics-container');
  container.innerHTML = '';

  if (state.subjects.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No syllabus added yet</h3>
        <p style="margin: 8px 0 16px;">Paste your syllabus to automatically generate subject-wise topics, YouTube links, doubts &amp; bookmarks.</p>
        <button class="btn-primary" onclick="switchView('import')">Send / Paste Syllabus</button>
      </div>
    `;
    return;
  }

  const subjectsToShow = state.selectedSubjectId === 'all'
    ? state.subjects
    : state.subjects.filter(s => s.id === state.selectedSubjectId);

  const q = state.searchQuery.toLowerCase();

  for (const sub of subjectsToShow) {
    const filteredTopics = sub.topics.filter(t => {
      if (state.statusFilter !== 'all' && t.status !== state.statusFilter) return false;
      if (!q) return true;
      const inTitle = t.title.toLowerCase().includes(q);
      const inDoubts = t.doubts.some(d => d.text.toLowerCase().includes(q));
      const inQs = t.questions.some(qu => qu.text.toLowerCase().includes(q));
      return inTitle || inDoubts || inQs;
    });

    if (filteredTopics.length === 0 && (q || state.statusFilter !== 'all')) continue;

    const group = document.createElement('div');
    group.className = 'subject-group';

    const doneCount = sub.topics.filter(t => t.status === 'completed').length;
    group.innerHTML = `
      <div class="subject-group-header">
        <h3>${escapeHtml(sub.name)} <span class="stat-sub">(${doneCount}/${sub.topics.length} completed)</span></h3>
        <button class="btn-secondary btn-sm" onclick="openAddTopicModal('${sub.id}')">+ Topic</button>
      </div>
    `;

    const grid = document.createElement('div');
    grid.className = 'topics-grid';

    for (const topic of filteredTopics) {
      grid.appendChild(createTopicCard(sub.id, topic));
    }

    group.appendChild(grid);
    container.appendChild(group);
  }
}

function createTopicCard(subjectId, topic) {
  const card = document.createElement('div');
  card.className = `topic-card ${topic.status}`;

  card.innerHTML = `
    <div class="topic-header">
      <div class="topic-title-row">
        <input type="checkbox" ${topic.status === 'completed' ? 'checked' : ''} onchange="toggleTopicComplete('${subjectId}', '${topic.id}', this.checked)" />
        <span>${escapeHtml(topic.title)}</span>
      </div>
      <div class="topic-actions">
        <select onchange="updateTopicStatus('${subjectId}', '${topic.id}', this.value)">
          <option value="not_started" ${topic.status === 'not_started' ? 'selected' : ''}>Not Started</option>
          <option value="in_progress" ${topic.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
          <option value="completed" ${topic.status === 'completed' ? 'selected' : ''}>Completed</option>
        </select>
        <button class="icon-btn" title="Delete Topic" onclick="deleteTopic('${subjectId}', '${topic.id}')">🗑</button>
      </div>
    </div>

    <div class="topic-details">
      <!-- YouTube Links -->
      <div class="detail-box">
        <div class="detail-box-header">
          <span>📺 YouTube Links (${topic.youtubeLinks.length})</span>
        </div>
        <div class="item-list">
          ${topic.youtubeLinks.map(v => `
            <div class="list-chip">
              <a href="${escapeHtml(v.url)}" target="_blank" rel="noopener">${escapeHtml(v.label || v.url)}</a>
              <button class="icon-btn" onclick="removeYoutube('${subjectId}', '${topic.id}', '${v.id}')">✕</button>
            </div>
          `).join('')}
        </div>
        <form class="inline-form" onsubmit="addYoutube(event, '${subjectId}', '${topic.id}')">
          <input type="url" name="url" placeholder="Paste YouTube link..." required />
          <button type="submit" class="btn-secondary btn-sm">Add</button>
        </form>
      </div>

      <!-- Doubts -->
      <div class="detail-box">
        <div class="detail-box-header">
          <span>❓ Doubts (${topic.doubts.length})</span>
        </div>
        <div class="item-list">
          ${topic.doubts.map(d => `
            <div class="list-chip">
              <span style="${d.resolved ? 'text-decoration:line-through;color:var(--text-muted);' : ''}">${escapeHtml(d.text)}</span>
              <div class="chip-actions">
                <span class="status-pill ${d.resolved ? 'resolved' : 'open'}" onclick="toggleDoubt('${subjectId}', '${topic.id}', '${d.id}')">
                  ${d.resolved ? 'Resolved' : 'Open'}
                </span>
                <button class="icon-btn" onclick="removeDoubt('${subjectId}', '${topic.id}', '${d.id}')">✕</button>
              </div>
            </div>
          `).join('')}
        </div>
        <form class="inline-form" onsubmit="addDoubt(event, '${subjectId}', '${topic.id}')">
          <input type="text" name="doubt" placeholder="Mention a doubt..." required />
          <button type="submit" class="btn-secondary btn-sm">Add</button>
        </form>
      </div>

      <!-- Important Questions -->
      <div class="detail-box">
        <div class="detail-box-header">
          <span>⭐ Important Questions (${topic.questions.length})</span>
        </div>
        <div class="item-list">
          ${topic.questions.map(q => `
            <div class="list-chip">
              <span>${escapeHtml(q.text)}</span>
              <div class="chip-actions">
                <button class="icon-btn" title="Bookmark" onclick="toggleBookmark('${subjectId}', '${topic.id}', '${q.id}')" style="color:${q.bookmarked ? '#f59e0b' : 'var(--text-muted)'}">
                  ${q.bookmarked ? '★' : '☆'}
                </button>
                <button class="icon-btn" onclick="removeQuestion('${subjectId}', '${topic.id}', '${q.id}')">✕</button>
              </div>
            </div>
          `).join('')}
        </div>
        <form class="inline-form" onsubmit="addQuestion(event, '${subjectId}', '${topic.id}')">
          <input type="text" name="question" placeholder="Add important question..." required />
          <button type="submit" class="btn-secondary btn-sm">Bookmark</button>
        </form>
      </div>
    </div>
  `;

  return card;
}

function renderAllDoubts() {
  const container = document.getElementById('all-doubts-container');
  container.innerHTML = '';
  const topics = getAllTopics();
  const items = [];

  for (const t of topics) {
    for (const d of t.doubts) {
      if (state.doubtFilter === 'open' && d.resolved) continue;
      if (state.doubtFilter === 'resolved' && !d.resolved) continue;
      items.push({ ...d, topicTitle: t.title, subjectName: t.subjectName, subjectId: t.subjectId, topicId: t.id });
    }
  }

  if (items.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>No doubts found for this filter.</p></div>`;
    return;
  }

  for (const item of items) {
    const el = document.createElement('div');
    el.className = 'topic-card';
    el.innerHTML = `
      <div class="topic-header">
        <div>
          <div class="stat-sub">${escapeHtml(item.subjectName)} &bull; ${escapeHtml(item.topicTitle)}</div>
          <div style="margin-top:4px;font-weight:500;">${escapeHtml(item.text)}</div>
        </div>
        <span class="status-pill ${item.resolved ? 'resolved' : 'open'}" onclick="toggleDoubt('${item.subjectId}', '${item.topicId}', '${item.id}')">
          ${item.resolved ? 'Resolved' : 'Open'}
        </span>
      </div>
    `;
    container.appendChild(el);
  }
}

function renderAllBookmarks() {
  const container = document.getElementById('all-bookmarks-container');
  container.innerHTML = '';
  const topics = getAllTopics();
  const items = [];

  for (const t of topics) {
    for (const q of t.questions) {
      if (q.bookmarked) {
        items.push({ ...q, topicTitle: t.title, subjectName: t.subjectName, subjectId: t.subjectId, topicId: t.id });
      }
    }
  }

  if (items.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>No bookmarked questions yet. Add important questions under any topic!</p></div>`;
    return;
  }

  for (const item of items) {
    const el = document.createElement('div');
    el.className = 'topic-card';
    el.innerHTML = `
      <div class="topic-header">
        <div>
          <div class="stat-sub">${escapeHtml(item.subjectName)} &bull; ${escapeHtml(item.topicTitle)}</div>
          <div style="margin-top:4px;font-weight:500;">★ ${escapeHtml(item.text)}</div>
        </div>
        <button class="btn-secondary btn-sm" onclick="toggleBookmark('${item.subjectId}', '${item.topicId}', '${item.id}')">Remove Bookmark</button>
      </div>
    `;
    container.appendChild(el);
  }
}

// Actions
function findTopic(subjectId, topicId) {
  const sub = state.subjects.find(s => s.id === subjectId);
  if (!sub) return null;
  return sub.topics.find(t => t.id === topicId);
}

window.toggleTopicComplete = (subjectId, topicId, checked) => {
  const t = findTopic(subjectId, topicId);
  if (t) {
    t.status = checked ? 'completed' : 'not_started';
    saveState();
    renderAll();
  }
};

window.updateTopicStatus = (subjectId, topicId, status) => {
  const t = findTopic(subjectId, topicId);
  if (t) {
    t.status = status;
    saveState();
    renderAll();
  }
};

window.deleteTopic = (subjectId, topicId) => {
  const sub = state.subjects.find(s => s.id === subjectId);
  if (sub) {
    sub.topics = sub.topics.filter(t => t.id !== topicId);
    saveState();
    renderAll();
  }
};

window.addYoutube = (e, subjectId, topicId) => {
  e.preventDefault();
  const url = e.target.url.value.trim();
  if (!url) return;
  const t = findTopic(subjectId, topicId);
  if (t) {
    t.youtubeLinks.push({ id: uid(), url, label: url });
    saveState();
    renderAll();
  }
};

window.removeYoutube = (subjectId, topicId, videoId) => {
  const t = findTopic(subjectId, topicId);
  if (t) {
    t.youtubeLinks = t.youtubeLinks.filter(v => v.id !== videoId);
    saveState();
    renderAll();
  }
};

window.addDoubt = (e, subjectId, topicId) => {
  e.preventDefault();
  const text = e.target.doubt.value.trim();
  if (!text) return;
  const t = findTopic(subjectId, topicId);
  if (t) {
    t.doubts.push({ id: uid(), text, resolved: false });
    saveState();
    renderAll();
  }
};

window.toggleDoubt = (subjectId, topicId, doubtId) => {
  const t = findTopic(subjectId, topicId);
  if (t) {
    const d = t.doubts.find(x => x.id === doubtId);
    if (d) d.resolved = !d.resolved;
    saveState();
    renderAll();
  }
};

window.removeDoubt = (subjectId, topicId, doubtId) => {
  const t = findTopic(subjectId, topicId);
  if (t) {
    t.doubts = t.doubts.filter(x => x.id !== doubtId);
    saveState();
    renderAll();
  }
};

window.addQuestion = (e, subjectId, topicId) => {
  e.preventDefault();
  const text = e.target.question.value.trim();
  if (!text) return;
  const t = findTopic(subjectId, topicId);
  if (t) {
    t.questions.push({ id: uid(), text, bookmarked: true });
    saveState();
    renderAll();
  }
};

window.toggleBookmark = (subjectId, topicId, qId) => {
  const t = findTopic(subjectId, topicId);
  if (t) {
    const q = t.questions.find(x => x.id === qId);
    if (q) q.bookmarked = !q.bookmarked;
    saveState();
    renderAll();
  }
};

window.removeQuestion = (subjectId, topicId, qId) => {
  const t = findTopic(subjectId, topicId);
  if (t) {
    t.questions = t.questions.filter(x => x.id !== qId);
    saveState();
    renderAll();
  }
};

// Navigation & Modals
window.switchView = (viewName) => {
  state.activeView = viewName;
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  document.querySelectorAll('.view').forEach(v => {
    v.classList.toggle('active', v.id === `view-${viewName}`);
  });
};

window.openAddTopicModal = (defaultSubjectId = '') => {
  const overlay = document.getElementById('modal-overlay');
  const title = document.getElementById('modal-title');
  const body = document.getElementById('modal-body');

  if (state.subjects.length === 0) {
    openAddSubjectModal();
    return;
  }

  title.textContent = 'Add New Topic';
  body.innerHTML = `
    <select id="modal-subject-select">
      ${state.subjects.map(s => `<option value="${s.id}" ${s.id === defaultSubjectId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
    </select>
    <input type="text" id="modal-topic-input" placeholder="Topic name..." />
    <button class="btn-primary" id="modal-save-topic">Add Topic</button>
  `;
  overlay.classList.remove('hidden');

  document.getElementById('modal-save-topic').onclick = () => {
    const subId = document.getElementById('modal-subject-select').value;
    const topicName = document.getElementById('modal-topic-input').value.trim();
    if (!topicName) return;
    const sub = state.subjects.find(s => s.id === subId);
    if (sub) {
      sub.topics.push({
        id: uid(),
        title: topicName,
        status: 'not_started',
        youtubeLinks: [],
        doubts: [],
        questions: []
      });
      saveState();
      renderAll();
    }
    overlay.classList.add('hidden');
  };
};

function openAddSubjectModal() {
  const overlay = document.getElementById('modal-overlay');
  document.getElementById('modal-title').textContent = 'Add New Subject';
  document.getElementById('modal-body').innerHTML = `
    <input type="text" id="modal-subject-input" placeholder="Subject name (e.g. Computer Networks)" />
    <button class="btn-primary" id="modal-save-subject">Add Subject</button>
  `;
  overlay.classList.remove('hidden');

  document.getElementById('modal-save-subject').onclick = () => {
    const name = document.getElementById('modal-subject-input').value.trim();
    if (!name) return;
    state.subjects.push({ id: uid(), name, topics: [] });
    saveState();
    renderAll();
    overlay.classList.add('hidden');
  };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderAll() {
  renderStats();
  renderSidebarSubjects();
  renderTopics();
  renderAllDoubts();
  renderAllBookmarks();
}

// Event Listeners
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

document.getElementById('search-input').addEventListener('input', e => {
  state.searchQuery = e.target.value;
  renderTopics();
});

document.getElementById('status-filter').addEventListener('change', e => {
  state.statusFilter = e.target.value;
  renderTopics();
});

document.getElementById('doubt-status-filter').addEventListener('change', e => {
  state.doubtFilter = e.target.value;
  renderAllDoubts();
});

document.getElementById('add-subject-btn').addEventListener('click', openAddSubjectModal);
document.getElementById('quick-add-topic-btn').addEventListener('click', () => openAddTopicModal(state.selectedSubjectId === 'all' ? '' : state.selectedSubjectId));
document.getElementById('modal-close-btn').addEventListener('click', () => {
  document.getElementById('modal-overlay').classList.add('hidden');
});

document.querySelectorAll('[data-sample]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById('syllabus-textarea').value = SAMPLES[btn.dataset.sample];
  });
});

document.getElementById('syllabus-file-input').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById('upload-file-name');
  const textarea = document.getElementById('syllabus-textarea');
  const ext = file.name.split('.').pop().toLowerCase();

  statusEl.textContent = `Reading ${file.name}...`;

  try {
    if (ext === 'pdf') {
      if (typeof pdfjsLib === 'undefined') {
        throw new Error('PDF library failed to load. Check internet connection.');
      }
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        fullText += content.items.map(item => item.str).join(' ') + '\n';
      }
      textarea.value = fullText.trim();
      statusEl.textContent = `Uploaded PDF: ${file.name} (${pdf.numPages} pages)`;
    } else if (ext === 'docx') {
      if (typeof mammoth === 'undefined') {
        throw new Error('Word (.docx) library failed to load. Check internet connection.');
      }
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      textarea.value = (result.value || '').trim();
      statusEl.textContent = `Uploaded Word: ${file.name}`;
    } else {
      const text = await file.text();
      textarea.value = text;
      statusEl.textContent = `Uploaded: ${file.name}`;
    }
  } catch (err) {
    statusEl.textContent = `Error: ${err.message}`;
  }
});

document.getElementById('parse-syllabus-btn').addEventListener('click', () => {
  const text = document.getElementById('syllabus-textarea').value.trim();
  if (!text) return;
  const parsed = parseSyllabusText(text);
  const replace = document.getElementById('replace-existing-checkbox').checked;
  if (replace) {
    state.subjects = parsed;
  } else {
    state.subjects.push(...parsed);
  }
  state.selectedSubjectId = 'all';
  saveState();
  renderAll();
  switchView('dashboard');
});

document.getElementById('export-btn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ subjects: state.subjects }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'syllabusflow-backup.json';
  a.click();
});

document.getElementById('import-file').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      if (Array.isArray(data.subjects)) {
        state.subjects = data.subjects;
        saveState();
        renderAll();
        switchView('dashboard');
      }
    } catch {
      alert('Invalid JSON file');
    }
  };
  reader.readAsText(file);
});

loadState();
renderAll();
