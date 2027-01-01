(function () {
  const SYLLABUS_KEY = 'custom_uploaded_syllabus_v1';

  function loadData() {
    try {
      const raw = localStorage.getItem(SYLLABUS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveData(data) {
    localStorage.setItem(SYLLABUS_KEY, JSON.stringify(data));
  }

  // Hide default hardcoded app content so starting screen only shows Upload Syllabus (or Uploaded Syllabus)
  const rootApp = document.createElement('div');
  rootApp.id = 'sf-custom-root';
  Object.assign(rootApp.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '99999',
    background: '#0b0f19',
    color: '#f8fafc',
    overflowY: 'auto',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    padding: '24px 16px'
  });
  document.body.appendChild(rootApp);

  let activeSubjectIndex = null;

  function parseSyllabus(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const subjects = [];
    let currentSub = null;
    let currentUnit = null;

    for (const line of lines) {
      const isSub = /^(subject|course|paper)\s*[:\-]/i.test(line) || /^#\s+/.test(line);
      const isUnit = /^(unit|module|chapter)\s*[\dIVX]*\s*[:\-]?/i.test(line) || /^##\s+/.test(line);

      if (isSub) {
        const name = line.replace(/^(subject|course|paper)\s*[:\-]\s*/i, '').replace(/^#\s+/, '').trim();
        currentSub = { code: `SUB-${subjects.length + 1}`, name: name || 'Subject', units: [] };
        subjects.push(currentSub);
        currentUnit = null;
      } else if (isUnit) {
        if (!currentSub) {
          currentSub = { code: `SUB-${subjects.length + 1}`, name: 'My Syllabus', units: [] };
          subjects.push(currentSub);
        }
        const unitName = line.replace(/^##\s+/, '').trim();
        currentUnit = { title: unitName, topics: [], open: true };
        currentSub.units.push(currentUnit);
      } else {
        const topicTitle = line.replace(/^[-*•]\s+/, '').replace(/^\d+[\.\)]\s+/, '').trim();
        if (!topicTitle) continue;
        if (!currentSub) {
          currentSub = { code: `SUB-${subjects.length + 1}`, name: 'My Syllabus', units: [] };
          subjects.push(currentSub);
        }
        if (!currentUnit) {
          currentUnit = { title: 'Unit 1', topics: [], open: true };
          currentSub.units.push(currentUnit);
        }
        currentUnit.topics.push({
          title: topicTitle,
          done: false,
          yt: [],
          bookmarked: false,
          doubts: []
        });
      }
    }
    return subjects;
  }

  function render() {
    const data = loadData();
    if (!data.length) {
      renderUploadScreen(false);
    } else if (activeSubjectIndex !== null && data[activeSubjectIndex]) {
      renderSubjectDetail(data[activeSubjectIndex], activeSubjectIndex);
    } else {
      renderSubjectsGrid(data);
    }
  }

  function renderUploadScreen(showBack) {
    rootApp.innerHTML = `
      <div style="max-width:600px;margin:40px auto;background:#131826;border:1px solid #232a3b;border-radius:16px;padding:28px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h2 style="margin:0;font-size:1.35rem;">📤 Upload Your Syllabus</h2>
          ${showBack ? `<button id="sf-back-btn" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:8px;padding:6px 12px;cursor:pointer;">← Back</button>` : ''}
        </div>
        <p style="color:#94a3b8;font-size:0.9rem;margin-bottom:18px;">
          Apna syllabus upload karein (.pdf, .docx, .txt, .md, .csv) ya neeche paste karein.
        </p>
        <div style="border:2px dashed #334155;border-radius:12px;padding:20px;text-align:center;background:#0b0f19;margin-bottom:14px;">
          <label for="sf-file-input" style="display:inline-block;background:#6366f1;color:#fff;padding:10px 18px;border-radius:10px;cursor:pointer;font-weight:600;font-size:0.9rem;">
            📄 Choose Syllabus File
          </label>
          <input type="file" id="sf-file-input" accept=".pdf,.docx,.txt,.md,.csv,.text" hidden />
          <div id="sf-file-status" style="margin-top:8px;font-size:0.8rem;color:#94a3b8;">PDF, Word (.docx), TXT, MD, CSV supported</div>
        </div>
        <textarea id="sf-textarea" rows="8" placeholder="Subject: Probability & Statistics&#10;Unit 1: Random Variables&#10;- Introduction to Probability&#10;- Random variables (discrete and continuous)" style="width:100%;background:#0b0f19;color:#f8fafc;border:1px solid #232a3b;border-radius:10px;padding:12px;font-size:0.88rem;margin-bottom:14px;box-sizing:border-box;"></textarea>
        <button id="sf-generate-btn" style="width:100%;background:#10b981;color:#fff;border:none;padding:12px;border-radius:10px;font-weight:600;font-size:0.95rem;cursor:pointer;">
          Generate Subject-Wise Syllabus →
        </button>
      </div>
    `;

    if (showBack) {
      document.getElementById('sf-back-btn').onclick = () => {
        activeSubjectIndex = null;
        render();
      };
    }

    document.getElementById('sf-file-input').addEventListener('change', async e => {
      const file = e.target.files[0];
      if (!file) return;
      const statusEl = document.getElementById('sf-file-status');
      const textarea = document.getElementById('sf-textarea');
      const ext = file.name.split('.').pop().toLowerCase();
      statusEl.textContent = `Reading ${file.name}...`;
      try {
        if (ext === 'pdf') {
          pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
          let text = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            text += content.items.map(it => it.str).join(' ') + '\n';
          }
          textarea.value = text.trim();
          statusEl.textContent = `Loaded PDF: ${file.name}`;
        } else if (ext === 'docx') {
          const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
          textarea.value = (res.value || '').trim();
          statusEl.textContent = `Loaded Word: ${file.name}`;
        } else {
          textarea.value = await file.text();
          statusEl.textContent = `Loaded: ${file.name}`;
        }
      } catch (err) {
        statusEl.textContent = `Error: ${err.message}`;
      }
    });

    document.getElementById('sf-generate-btn').onclick = () => {
      const text = document.getElementById('sf-textarea').value.trim();
      if (!text) return;
      const existing = loadData();
      const parsed = parseSyllabus(text);
      saveData([...existing, ...parsed]);
      activeSubjectIndex = null;
      render();
    };
  }

  function renderSubjectsGrid(data) {
    rootApp.innerHTML = `
      <div style="max-width:520px;margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
          <h2 style="margin:0;font-size:1.25rem;">📚 Your Subjects</h2>
          <button id="sf-add-more-btn" style="background:#6366f1;color:#fff;border:none;border-radius:10px;padding:8px 14px;font-size:0.82rem;font-weight:600;cursor:pointer;">+ Upload More</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:16px;">
          ${data.map((sub, idx) => {
            const allTopics = sub.units.flatMap(u => u.topics);
            const done = allTopics.filter(t => t.done).length;
            const total = allTopics.length;
            const pct = total ? Math.round((done / total) * 100) : 0;
            const ytCount = allTopics.reduce((acc, t) => acc + (t.yt ? t.yt.length : 0), 0);
            const bmCount = allTopics.filter(t => t.bookmarked).length;
            return `
              <div style="background:#131826;border:1px solid #232a3b;border-radius:16px;padding:20px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                  <span style="background:#0b0f19;border:1px solid #232a3b;padding:4px 12px;border-radius:8px;font-size:0.8rem;font-weight:700;">${sub.code}</span>
                  <span style="background:#fef2f2;color:#ef4444;padding:3px 12px;border-radius:999px;font-size:0.8rem;font-weight:700;">${pct}%</span>
                </div>
                <h3 style="margin:0 0 8px;font-size:1.15rem;line-height:1.35;">${sub.name}</h3>
                <div style="font-size:0.85rem;color:#94a3b8;margin-bottom:14px;">
                  ${sub.units.length} Units &bull; ${done}/${total} Topics &bull; <span style="color:#ef4444;">${ytCount} Videos</span> &bull; <span style="color:#f59e0b;">${bmCount} Starred</span>
                </div>
                <div style="height:6px;background:#cbd5e1;border-radius:999px;overflow:hidden;margin-bottom:16px;">
                  <div style="height:100%;width:${pct}%;background:#10b981;"></div>
                </div>
                <button onclick="window.__sfOpenSubject(${idx})" style="width:100%;background:#05070c;color:#fff;border:1px solid #232a3b;padding:12px;border-radius:12px;font-weight:600;font-size:0.92rem;cursor:pointer;">
                  Open Syllabus →
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
    document.getElementById('sf-add-more-btn').onclick = () => renderUploadScreen(true);
  }

  function renderSubjectDetail(sub, subIdx) {
    rootApp.innerHTML = `
      <div style="max-width:540px;margin:0 auto;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px;">
          <button onclick="window.__sfBackToGrid()" style="background:#131826;color:#fff;border:1px solid #232a3b;border-radius:10px;padding:8px 14px;cursor:pointer;">← Back</button>
          <h2 style="margin:0;font-size:1.15rem;">${sub.name}</h2>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px;">
          ${sub.units.map((u, uIdx) => {
            const done = u.topics.filter(t => t.done).length;
            const total = u.topics.length;
            const pct = total ? Math.round((done / total) * 100) : 0;
            return `
              <div style="background:#131826;border:1px solid #232a3b;border-radius:16px;overflow:hidden;">
                <div style="padding:16px;display:flex;align-items:center;gap:14px;cursor:pointer;" onclick="window.__sfToggleUnit(${subIdx}, ${uIdx})">
                  <div style="background:#ef4444;color:#fff;width:38px;height:38px;border-radius:10px;display:grid;place-items:center;font-weight:700;flex-shrink:0;">${uIdx + 1}</div>
                  <div style="flex:1;min-width:0;">
                    <div style="font-size:0.78rem;color:#94a3b8;">Unit ${uIdx + 1}</div>
                    <div style="font-weight:700;font-size:1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${u.title}</div>
                    <div style="height:5px;background:#cbd5e1;border-radius:999px;overflow:hidden;margin-top:6px;">
                      <div style="height:100%;width:${pct}%;background:#10b981;"></div>
                    </div>
                  </div>
                  <span style="background:#1e293b;padding:4px 10px;border-radius:999px;font-size:0.78rem;">${done}/${total}</span>
                </div>
                ${u.open !== false ? `
                  <div style="border-top:1px solid #232a3b;">
                    ${u.topics.map((t, tIdx) => `
                      <div style="padding:14px 16px;border-bottom:1px solid #1e293b;">
                        <div style="display:flex;align-items:flex-start;gap:12px;">
                          <input type="checkbox" ${t.done ? 'checked' : ''} onchange="window.__sfToggleTopic(${subIdx}, ${uIdx}, ${tIdx}, this.checked)" style="width:18px;height:18px;margin-top:2px;cursor:pointer;" />
                          <div style="flex:1;">
                            <div style="font-size:0.95rem;${t.done ? 'text-decoration:line-through;color:#64748b;' : ''}">${t.title}</div>
                            <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
                              <button onclick="window.__sfPromptYt(${subIdx}, ${uIdx}, ${tIdx})" style="background:#2e161d;color:#fca5a5;border:1px solid #5c2432;padding:4px 10px;border-radius:8px;font-size:0.78rem;font-weight:600;cursor:pointer;">
                                YT (${(t.yt || []).length})
                              </button>
                              <button onclick="window.__sfToggleBookmark(${subIdx}, ${uIdx}, ${tIdx})" style="background:#1e293b;color:${t.bookmarked ? '#f59e0b' : '#94a3b8'};border:1px solid #334155;padding:4px 10px;border-radius:8px;font-size:0.82rem;cursor:pointer;">
                                ${t.bookmarked ? '★' : '☆'}
                              </button>
                              <button onclick="window.__sfPromptDoubt(${subIdx}, ${uIdx}, ${tIdx})" style="background:#1e293b;color:#94a3b8;border:1px solid #334155;padding:4px 10px;border-radius:8px;font-size:0.78rem;cursor:pointer;">
                                ? (${(t.doubts || []).length})
                              </button>
                            </div>
                            ${(t.yt || []).length ? `<div style="margin-top:8px;">${t.yt.map(u => `<div><a href="${u}" target="_blank" style="color:#60a5fa;font-size:0.78rem;">📺 ${u}</a></div>`).join('')}</div>` : ''}
                            ${(t.doubts || []).length ? `<div style="margin-top:6px;font-size:0.78rem;color:#fca5a5;">${t.doubts.map(d => `<div>❓ ${d}</div>`).join('')}</div>` : ''}
                          </div>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  window.__sfOpenSubject = idx => { activeSubjectIndex = idx; render(); };
  window.__sfBackToGrid = () => { activeSubjectIndex = null; render(); };
  window.__sfToggleUnit = (si, ui) => {
    const data = loadData();
    data[si].units[ui].open = data[si].units[ui].open === false;
    saveData(data);
    render();
  };
  window.__sfToggleTopic = (si, ui, ti, checked) => {
    const data = loadData();
    data[si].units[ui].topics[ti].done = checked;
    saveData(data);
    render();
  };
  window.__sfToggleBookmark = (si, ui, ti) => {
    const data = loadData();
    data[si].units[ui].topics[ti].bookmarked = !data[si].units[ui].topics[ti].bookmarked;
    saveData(data);
    render();
  };
  window.__sfPromptYt = (si, ui, ti) => {
    const url = prompt('Paste YouTube video or playlist link:');
    if (!url || !url.trim()) return;
    const data = loadData();
    data[si].units[ui].topics[ti].yt = data[si].units[ui].topics[ti].yt || [];
    data[si].units[ui].topics[ti].yt.push(url.trim());
    saveData(data);
    render();
  };
  window.__sfPromptDoubt = (si, ui, ti) => {
    const doubt = prompt('Apna doubt likhein:');
    if (!doubt || !doubt.trim()) return;
    const data = loadData();
    data[si].units[ui].topics[ti].doubts = data[si].units[ui].topics[ti].doubts || [];
    data[si].units[ui].topics[ti].doubts.push(doubt.trim());
    saveData(data);
    render();
  };

  render();
})();
