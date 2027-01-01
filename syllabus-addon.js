(function () {
  const YT_STORAGE_KEY = 'custom_topic_yt_v1';
  const SYLLABUS_STORAGE_KEY = 'custom_uploaded_syllabus_v1';

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  // 1. Floating Upload Syllabus Button + Modal
  const btn = document.createElement('button');
  btn.id = 'addon-upload-syllabus-btn';
  btn.innerHTML = '📤 Upload Syllabus';
  Object.assign(btn.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    zIndex: '9999',
    background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
    color: '#fff',
    border: 'none',
    borderRadius: '999px',
    padding: '12px 20px',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
    boxShadow: '0 8px 24px rgba(79, 70, 229, 0.4)'
  });
  document.body.appendChild(btn);

  const modal = document.createElement('div');
  modal.id = 'addon-syllabus-modal';
  Object.assign(modal.style, {
    display: 'none',
    position: 'fixed',
    inset: '0',
    background: 'rgba(0,0,0,0.7)',
    zIndex: '10000',
    placeItems: 'center',
    padding: '16px'
  });

  modal.innerHTML = `
    <div style="background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:14px;max-width:640px;width:100%;padding:24px;max-height:90vh;overflow-y:auto;font-family:inherit;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h3 style="margin:0;font-size:1.15rem;">📤 Upload / Paste Syllabus</h3>
        <button id="addon-close-modal" style="background:transparent;border:1px solid #475569;color:#cbd5e1;border-radius:6px;padding:4px 10px;cursor:pointer;">✕</button>
      </div>
      <p style="font-size:0.85rem;color:#94a3b8;margin-bottom:12px;">
        PDF (.pdf), Word (.docx), ya Text (.txt, .md, .csv) file upload karein ya neeche paste karein.
      </p>
      <div style="border:2px dashed #475569;border-radius:10px;padding:14px;text-align:center;margin-bottom:12px;background:#0f172a;">
        <label for="addon-file-input" style="display:inline-block;background:#6366f1;color:#fff;padding:8px 16px;border-radius:8px;cursor:pointer;font-size:0.85rem;font-weight:600;">
          📄 Choose File (.pdf, .docx, .txt, .md, .csv)
        </label>
        <input type="file" id="addon-file-input" accept=".pdf,.docx,.txt,.md,.csv,.text" hidden />
        <div id="addon-file-status" style="margin-top:8px;font-size:0.8rem;color:#94a3b8;">No file chosen</div>
      </div>
      <textarea id="addon-syllabus-text" rows="8" placeholder="Subject: Data Structures&#10;- Arrays & Linked Lists&#10;- Stacks & Queues" style="width:100%;background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:8px;padding:10px;font-size:0.85rem;margin-bottom:12px;"></textarea>
      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button id="addon-parse-btn" style="background:#10b981;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:600;cursor:pointer;">Save &amp; List Topics</button>
      </div>
      <div id="addon-uploaded-list" style="margin-top:18px;border-top:1px solid #334155;padding-top:14px;"></div>
    </div>
  `;
  document.body.appendChild(modal);

  btn.onclick = () => {
    modal.style.display = 'grid';
    renderUploadedSyllabus();
  };
  document.getElementById('addon-close-modal').onclick = () => {
    modal.style.display = 'none';
  };

  document.getElementById('addon-file-input').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    const statusEl = document.getElementById('addon-file-status');
    const textarea = document.getElementById('addon-syllabus-text');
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
        statusEl.textContent = `Loaded PDF: ${file.name} (${pdf.numPages} pages)`;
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

  function parseSyllabus(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const subjects = [];
    let current = null;
    for (const line of lines) {
      const isSub = /^(subject|unit|module|paper)\s*[:\-]/i.test(line) || /^#{1,3}\s+/.test(line);
      if (isSub) {
        const name = line.replace(/^(subject|unit|module|paper)\s*[:\-]\s*/i, '').replace(/^#{1,3}\s+/, '').trim();
        if (name) {
          current = { name, topics: [] };
          subjects.push(current);
        }
      } else {
        const topic = line.replace(/^[-*•]\s+/, '').replace(/^\d+[\.\)]\s+/, '').trim();
        if (!topic) continue;
        if (!current) {
          current = { name: 'Uploaded Syllabus', topics: [] };
          subjects.push(current);
        }
        current.topics.push({ title: topic, done: false, yt: [] });
      }
    }
    return subjects;
  }

  document.getElementById('addon-parse-btn').onclick = () => {
    const text = document.getElementById('addon-syllabus-text').value.trim();
    if (!text) return;
    const existing = loadJson(SYLLABUS_STORAGE_KEY, []);
    const parsed = parseSyllabus(text);
    saveJson(SYLLABUS_STORAGE_KEY, [...existing, ...parsed]);
    document.getElementById('addon-syllabus-text').value = '';
    renderUploadedSyllabus();
  };

  function renderUploadedSyllabus() {
    const container = document.getElementById('addon-uploaded-list');
    const data = loadJson(SYLLABUS_STORAGE_KEY, []);
    if (!data.length) {
      container.innerHTML = '<p style="font-size:0.82rem;color:#94a3b8;">Abhi koi custom syllabus upload nahi hua hai.</p>';
      return;
    }
    container.innerHTML = '<h4 style="margin:0 0 10px;font-size:0.95rem;">Uploaded Subjects &amp; Topics</h4>' +
      data.map((sub, si) => `
        <div style="margin-bottom:12px;background:#0f172a;padding:10px;border-radius:8px;border:1px solid #334155;">
          <div style="font-weight:600;margin-bottom:6px;color:#a5b4fc;">${sub.name}</div>
          ${sub.topics.map((t, ti) => `
            <div style="padding:6px 0;border-top:1px solid #1e293b;font-size:0.82rem;">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                <input type="checkbox" ${t.done ? 'checked' : ''} onchange="window.__toggleUploadedTopic(${si}, ${ti}, this.checked)" />
                <span style="${t.done ? 'text-decoration:line-through;color:#64748b;' : ''}">${t.title}</span>
              </label>
              <div style="margin-top:4px;padding-left:22px;">
                ${(t.yt || []).map(u => `<div><a href="${u}" target="_blank" style="color:#60a5fa;font-size:0.78rem;">📺 ${u}</a></div>`).join('')}
                <form onsubmit="window.__addUploadedYt(event, ${si}, ${ti})" style="display:flex;gap:6px;margin-top:4px;">
                  <input type="url" placeholder="Paste YouTube link..." required style="flex:1;background:#1e293b;border:1px solid #334155;color:#fff;padding:4px 8px;border-radius:6px;font-size:0.78rem;" />
                  <button type="submit" style="background:#334155;color:#fff;border:none;padding:4px 10px;border-radius:6px;font-size:0.75rem;cursor:pointer;">+ YT</button>
                </form>
              </div>
            </div>
          `).join('')}
        </div>
      `).join('');
  }

  window.__toggleUploadedTopic = (si, ti, checked) => {
    const data = loadJson(SYLLABUS_STORAGE_KEY, []);
    if (data[si] && data[si].topics[ti]) {
      data[si].topics[ti].done = checked;
      saveJson(SYLLABUS_STORAGE_KEY, data);
      renderUploadedSyllabus();
    }
  };

  window.__addUploadedYt = (e, si, ti) => {
    e.preventDefault();
    const url = e.target.querySelector('input').value.trim();
    if (!url) return;
    const data = loadJson(SYLLABUS_STORAGE_KEY, []);
    if (data[si] && data[si].topics[ti]) {
      data[si].topics[ti].yt = data[si].topics[ti].yt || [];
      data[si].topics[ti].yt.push(url);
      saveJson(SYLLABUS_STORAGE_KEY, data);
      renderUploadedSyllabus();
    }
  };

  // 2. Frontend YouTube Link Adder on Existing Topic Cards
  function enhanceTopicCards() {
    const ytStore = loadJson(YT_STORAGE_KEY, {});
    const cards = document.querySelectorAll('[data-topic-id], .topic-card, .topic-item');
    cards.forEach((card, idx) => {
      if (card.dataset.ytEnhanced) return;
      card.dataset.ytEnhanced = '1';
      const topicKey = card.dataset.topicId || card.textContent.trim().slice(0, 40) || `topic-${idx}`;

      const box = document.createElement('div');
      box.style.marginTop = '8px';
      box.style.paddingTop = '6px';
      box.style.borderTop = '1px dashed rgba(148,163,184,0.25)';

      const listDiv = document.createElement('div');
      const renderLinks = () => {
        const links = ytStore[topicKey] || [];
        listDiv.innerHTML = links.map(u => `<div style="margin-bottom:3px;"><a href="${u}" target="_blank" rel="noopener" style="color:#60a5fa;font-size:12px;">📺 ${u}</a></div>`).join('');
      };
      renderLinks();

      const form = document.createElement('form');
      form.style.display = 'flex';
      form.style.gap = '6px';
      form.style.marginTop = '4px';
      form.innerHTML = `
        <input type="url" placeholder="Paste YouTube link..." required style="flex:1;padding:4px 8px;border-radius:6px;border:1px solid rgba(148,163,184,0.3);background:rgba(15,23,42,0.6);color:inherit;font-size:12px;" />
        <button type="submit" style="padding:4px 10px;border-radius:6px;border:none;background:#6366f1;color:#fff;font-size:12px;cursor:pointer;">+ YT</button>
      `;
      form.onsubmit = e => {
        e.preventDefault();
        const input = form.querySelector('input');
        const url = input.value.trim();
        if (!url) return;
        ytStore[topicKey] = ytStore[topicKey] || [];
        ytStore[topicKey].push(url);
        saveJson(YT_STORAGE_KEY, ytStore);
        input.value = '';
        renderLinks();
      };

      box.appendChild(listDiv);
      box.appendChild(form);
      card.appendChild(box);
    });
  }

  const observer = new MutationObserver(() => enhanceTopicCards());
  observer.observe(document.body, { childList: true, subtree: true });
  enhanceTopicCards();
})();
