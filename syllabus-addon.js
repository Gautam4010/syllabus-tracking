(function () {
  const SYLLABUS_KEY = 'custom_uploaded_syllabus_v1';

  const SAMPLE_SYLLABUS = `MA-301 Probability, Statistics & Queuing Theory
Unit 1: Random Variables
- Introduction to Probability
- Random variables (discrete and continuous)
- Probability mass function and density function
- Expectation, variance and moments
- Binomial, Poisson and Normal distributions

Unit 2: Statistics & Correlation
- Curve fitting by method of least squares
- Correlation and Regression analysis
- Sampling distributions and Hypothesis testing

EC-302 Signals & Systems
Unit 1: Introduction to Signals
- Continuous-time and discrete-time signals
- Basic operations on signals
- Classification of systems (LTI, Causal, Stable)

Unit 2: Fourier & Laplace Transforms
- Fourier Series and Fourier Transform
- Properties of Laplace Transform and ROC`;

  function loadData() {
    try {
      const raw = localStorage.getItem(SYLLABUS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveData(data) {
    localStorage.setItem(SYLLABUS_KEY, JSON.stringify(data));
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getYouTubeEmbedUrl(url) {
    try {
      const u = new URL(url);
      if (u.hostname.includes('youtu.be')) {
        const id = u.pathname.replace('/', '').trim();
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      if (u.hostname.includes('youtube.com')) {
        const id = u.searchParams.get('v');
        if (id) return `https://www.youtube.com/embed/${id}`;
        const list = u.searchParams.get('list');
        if (list) return `https://www.youtube.com/embed/videoseries?list=${list}`;
      }
    } catch {}
    return null;
  }

  // Inject styles
  const style = document.createElement('style');
  style.textContent = `
    #sf-custom-root {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: #0c0f17;
      color: #f8fafc;
      overflow-y: auto;
      font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      padding: 20px 16px 48px;
      box-sizing: border-box;
    }
    #sf-custom-root * { box-sizing: border-box; }
    .sf-container { max-width: 560px; margin: 0 auto; }
    .sf-header {
      display: flex; justify-content: space-between; align-items: center;
      gap: 12px; margin-bottom: 20px; flex-wrap: wrap;
    }
    .sf-header h2 { margin: 0; font-size: 1.25rem; font-weight: 700; letter-spacing: -0.01em; }
    .sf-btn {
      border: 1px solid #283044; background: #141923; color: #f8fafc;
      border-radius: 10px; padding: 8px 14px; font-size: 0.84rem;
      font-weight: 600; cursor: pointer; transition: 0.15s ease;
    }
    .sf-btn:hover { background: #1c2333; border-color: #3a4561; }
    .sf-btn-primary { background: #6366f1; border-color: #6366f1; color: #fff; }
    .sf-btn-primary:hover { background: #4f46e5; border-color: #4f46e5; }
    .sf-btn-success { background: #10b981; border-color: #10b981; color: #fff; }
    .sf-btn-success:hover { background: #059669; border-color: #059669; }
    .sf-btn-danger { background: rgba(239,68,68,0.12); border-color: rgba(239,68,68,0.35); color: #fca5a5; }
    .sf-btn-danger:hover { background: rgba(239,68,68,0.22); }
    .sf-upload-card {
      max-width: 580px; margin: 48px auto 0; background: #141923;
      border: 1px solid #232938; border-radius: 20px; padding: 32px 26px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.45);
    }
    .sf-dropzone {
      border: 2px dashed #334155; border-radius: 14px; padding: 26px 16px;
      text-align: center; background: #0c0f17; margin-bottom: 16px;
      transition: 0.15s ease;
    }
    .sf-dropzone.dragover { border-color: #6366f1; background: rgba(99,102,241,0.08); }
    .sf-textarea {
      width: 100%; background: #0c0f17; color: #f8fafc;
      border: 1px solid #232938; border-radius: 12px; padding: 12px 14px;
      font-size: 0.88rem; font-family: inherit; line-height: 1.5;
      margin-bottom: 14px; resize: vertical; outline: none;
    }
    .sf-textarea:focus, .sf-input:focus { border-color: #6366f1; }
    .sf-input {
      width: 100%; background: #0c0f17; color: #f8fafc;
      border: 1px solid #232938; border-radius: 10px; padding: 10px 12px;
      font-size: 0.88rem; font-family: inherit; outline: none;
    }
    .sf-sub-card {
      background: #141923; border: 1px solid #232938; border-radius: 18px;
      padding: 20px; margin-bottom: 16px;
    }
    .sf-sub-top {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 12px;
    }
    .sf-code-badge {
      background: #0c0f17; border: 1px solid #232938; color: #f8fafc;
      padding: 5px 12px; border-radius: 8px; font-size: 0.82rem; font-weight: 700;
    }
    .sf-pct-pill {
      padding: 4px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 700;
    }
    .sf-pct-zero { background: #fff1f2; color: #e11d48; }
    .sf-pct-mid { background: #fffbeb; color: #d97706; }
    .sf-pct-done { background: #ecfdf5; color: #059669; }
    .sf-sub-title { margin: 0 0 10px; font-size: 1.2rem; font-weight: 700; line-height: 1.3; }
    .sf-meta { font-size: 0.84rem; color: #94a3b8; margin-bottom: 14px; line-height: 1.6; }
    .sf-meta .c-red { color: #f87171; font-weight: 600; }
    .sf-meta .c-amber { color: #fbbf24; font-weight: 600; }
    .sf-meta .c-purple { color: #a78bfa; font-weight: 600; }
    .sf-track {
      height: 7px; background: #d1d5db; border-radius: 999px;
      overflow: hidden; margin-bottom: 16px;
    }
    .sf-fill { height: 100%; background: #10b981; transition: width 0.25s ease; }
    .sf-open-btn {
      width: 100%; background: #05070c; color: #fff; border: 1px solid #1e2433;
      padding: 13px; border-radius: 12px; font-weight: 600; font-size: 0.94rem;
      cursor: pointer; transition: 0.15s ease;
    }
    .sf-open-btn:hover { background: #0a0e17; border-color: #334155; }
    .sf-unit-card {
      background: #141923; border: 1px solid #232938; border-radius: 18px;
      overflow: hidden; margin-bottom: 14px;
    }
    .sf-unit-head {
      padding: 16px; display: flex; align-items: center; gap: 14px; cursor: pointer;
    }
    .sf-unit-num {
      background: #e11d48; color: #fff; width: 40px; height: 40px;
      border-radius: 12px; display: grid; place-items: center;
      font-weight: 700; font-size: 1.05rem; flex-shrink: 0;
    }
    .sf-unit-info { flex: 1; min-width: 0; }
    .sf-unit-label { font-size: 0.78rem; color: #94a3b8; margin-bottom: 2px; }
    .sf-unit-title {
      font-weight: 700; font-size: 1.02rem;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .sf-unit-count {
      background: #1e2536; border: 1px solid #2c354b; padding: 4px 10px;
      border-radius: 999px; font-size: 0.8rem; font-weight: 600; color: #e2e8f0;
      flex-shrink: 0;
    }
    .sf-topic-row {
      padding: 14px 16px; border-top: 1px solid #1e2536;
      display: flex; align-items: flex-start; gap: 12px;
    }
    .sf-checkbox {
      width: 20px; height: 20px; margin-top: 2px; cursor: pointer;
      accent-color: #10b981; flex-shrink: 0;
    }
    .sf-topic-body { flex: 1; min-width: 0; }
    .sf-topic-title { font-size: 0.96rem; font-weight: 500; line-height: 1.45; }
    .sf-topic-title.done { text-decoration: line-through; color: #64748b; }
    .sf-pills { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; align-items: center; }
    .sf-pill-yt {
      background: #2e161d; color: #fca5a5; border: 1px solid #5c2432;
      padding: 5px 12px; border-radius: 8px; font-size: 0.78rem; font-weight: 700;
      cursor: pointer;
    }
    .sf-pill-icon {
      background: #1a2030; color: #94a3b8; border: 1px solid #2c354b;
      padding: 5px 11px; border-radius: 8px; font-size: 0.82rem; font-weight: 600;
      cursor: pointer;
    }
    .sf-pill-icon.active-star { color: #fbbf24; border-color: rgba(251,191,36,0.45); background: rgba(251,191,36,0.1); }
    .sf-pill-icon.active-doubt { color: #fca5a5; border-color: rgba(248,113,113,0.45); background: rgba(248,113,113,0.1); }
    .sf-modal-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.72);
      z-index: 100000; display: grid; place-items: center; padding: 16px;
    }
    .sf-modal {
      background: #141923; border: 1px solid #283044; border-radius: 16px;
      width: 100%; max-width: 480px; max-height: 85vh; overflow-y: auto;
      padding: 20px; color: #f8fafc;
    }
    .sf-modal-head {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 14px; gap: 10px;
    }
    .sf-modal-head h3 { margin: 0; font-size: 1.05rem; }
    .sf-list-item {
      background: #0c0f17; border: 1px solid #232938; border-radius: 10px;
      padding: 10px 12px; margin-bottom: 8px; font-size: 0.85rem;
    }
    .sf-list-row {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
    }
    .sf-list-item a { color: #60a5fa; text-decoration: none; word-break: break-all; }
    .sf-list-item a:hover { text-decoration: underline; }
    .sf-embed { width: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: 8px; margin-top: 8px; }
  `;
  document.head.appendChild(style);

  // Remove any previously created root
  const oldRoot = document.getElementById('sf-custom-root');
  if (oldRoot) oldRoot.remove();

  const rootApp = document.createElement('div');
  rootApp.id = 'sf-custom-root';
  document.body.appendChild(rootApp);

  let activeSubjectIndex = null;
  let modalState = null; // { type: 'yt'|'doubt'|'bm', si, ui, ti }

  // Smart PDF line extractor (preserves lines by Y-coordinate)
  async function extractPdfText(arrayBuffer) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const allLines = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const rows = [];
      for (const item of content.items) {
        const str = (item.str || '').trim();
        if (!str) continue;
        const y = Math.round(item.transform[5] / 4) * 4;
        let row = rows.find(r => Math.abs(r.y - y) <= 4);
        if (!row) {
          row = { y, items: [] };
          rows.push(row);
        }
        row.items.push({ x: item.transform[4], str });
      }
      rows.sort((a, b) => b.y - a.y);
      for (const r of rows) {
        r.items.sort((a, b) => a.x - b.x);
        const line = r.items.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
        if (line) allLines.push(line);
      }
    }
    return { text: allLines.join('\n'), pages: pdf.numPages };
  }

  function splitTopicsRespectingParens(str) {
    const parts = [];
    let current = '';
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
      if ((ch === ',' || ch === ';' || ch === '•') && depth === 0) {
        const piece = current.trim().replace(/^and\s+/i, '').replace(/\.$/, '').trim();
        if (piece.length > 2) parts.push(piece);
        current = '';
      } else {
        current += ch;
      }
    }
    const last = current.trim().replace(/^and\s+/i, '').replace(/\.$/, '').trim();
    if (last.length > 2) parts.push(last);
    return parts;
  }

  function isEndOfSyllabusSection(line) {
    return /^(text\s*books?|reference\s*books?|references|suggested\s+readings?|recommended\s+books?|bibliography|web\s+resources?|e[\-\s]?books?|online\s+resources?|course\s+outcomes?|program\s+outcomes?|co[\-\s]?po\s+mapping|evaluation\s+scheme|assessment\s+scheme|marking\s+scheme)\s*[:\-]?$/i.test(line);
  }

  function isNoiseLine(line) {
    return (
      /^(syllabus|contents|course\s+objectives?|prerequisites?|credits?|hours?|lectures?)\s*[:\-]?$/i.test(line) ||
      /^page\s+\d+(\s+of\s+\d+)?$/i.test(line) ||
      /^[\-_=*•\s:.,;]+$/.test(line)
    );
  }

  function isAllCapsHeading(line) {
    if (line.length < 4 || line.length > 80) return false;
    const letters = line.replace(/[^A-Za-z]/g, '');
    if (letters.length < 4) return false;
    return letters === letters.toUpperCase() && !/^(UNIT|MODULE|CHAPTER)\b/i.test(line);
  }

  function parseUnitHeader(line) {
    // Matches: "Unit 1", "Unit - I", "Module 2: Foo", "UNIT-1: Bar", "Module 1 - Baz", "## Foo"
    if (/^##\s+/.test(line)) {
      return { title: line.replace(/^##\s+/, '').trim() };
    }
    const m = line.match(/^(?:unit|module|chapter|section)\s*[-:.\s]*([0-9]{1,2}|[IVX]{1,4})?\s*[-:.–—]?\s*(.*)$/i);
    if (!m) return null;
    const rest = (m[2] || '').replace(/^[-:.–—\s]+/, '').trim();
    // Avoid treating just a bare number as a unit title
    if (/^\d+$/.test(rest)) return { title: '' };
    return { title: rest };
  }

  function shouldMergeLines(prev, next) {
    if (!prev || !next) return false;
    if (/[,;:\-–—]$/.test(prev)) return true;
    if (/\b(and|or|of|the|to|in|for|with|by|from|on|at|as|its|their|between|into|using)$/i.test(prev)) return true;
    if (/^[a-z(]/.test(next)) return true;
    // Unclosed parenthesis
    const opens = (prev.match(/\(/g) || []).length;
    const closes = (prev.match(/\)/g) || []).length;
    if (opens > closes) return true;
    return false;
  }

  function parseSyllabus(text) {
    const rawLines = text
      .split(/\r?\n/)
      .map(l => l.replace(/\s+/g, ' ').trim())
      .filter(l => l && !isNoiseLine(l));

    const subjects = [];
    let currentSub = null;
    let currentUnit = null;
    let pendingUnitTitle = false;
    let pendingCode = null;

    // Collect raw topic lines per unit so wrapped lines can be merged before splitting on commas
    const flushBuffer = (unit, buffer) => {
      if (!unit || !buffer.length) return;
      const merged = [];
      for (const line of buffer) {
        const clean = line.replace(/^[-*•●▪]\s+/, '').trim();
        if (!clean) continue;
        if (merged.length && shouldMergeLines(merged[merged.length - 1], clean)) {
          merged[merged.length - 1] = merged[merged.length - 1].replace(/\s+$/, '') + ' ' + clean;
        } else {
          merged.push(clean);
        }
      }
      for (const block of merged) {
        // Strip leading "Subheading:" inside a block only if it's very long after colon
        const colonIdx = block.indexOf(':');
        if (colonIdx > 0 && colonIdx < 50 && block.length - colonIdx > 25) {
          const head = block.slice(0, colonIdx).trim();
          const tail = block.slice(colonIdx + 1).trim();
          const subTopics = splitTopicsRespectingParens(tail);
          if (subTopics.length > 1) {
            unit.topics.push(...subTopics.map(makeTopic));
            continue;
          }
          if (head && tail) {
            unit.topics.push(makeTopic(`${head}: ${tail}`));
            continue;
          }
        }
        const split = splitTopicsRespectingParens(block);
        if (split.length > 1) {
          unit.topics.push(...split.map(makeTopic));
        } else if (block.length > 2) {
          unit.topics.push(makeTopic(block.replace(/\.$/, '').trim()));
        }
      }
      buffer.length = 0;
    };

    const makeTopic = title => ({
      title,
      done: false,
      yt: [],
      bookmarked: false,
      doubts: [],
      questions: []
    });

    let topicBuffer = [];
    let skippingTrailingSection = false;

    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i];

      // Stop adding topics when hitting Text Books / Reference Books / Course Outcomes etc.
      if (isEndOfSyllabusSection(line)) {
        flushBuffer(currentUnit, topicBuffer);
        skippingTrailingSection = true;
        pendingUnitTitle = false;
        continue;
      }

      // Check standalone course code like "MA-301"
      const soloCode = line.match(/^([A-Z]{2,5}[-\s]?\d{3}[A-Z]?)$/);
      if (soloCode) {
        skippingTrailingSection = false;
        pendingCode = soloCode[1].replace(/\s+/, '-');
        continue;
      }

      // Check course code + title on same line like "MA-301 Probability & Statistics"
      const codeMatch = line.match(/^([A-Z]{2,5}[-\s]?\d{3}[A-Z]?)\s*[:\-–—]?\s+(.+)$/);
      const isExplicitSub = /^(subject|course|paper)\s*[:\-]/i.test(line) || /^#\s+/.test(line);
      const isCapsSub = isAllCapsHeading(line) && (!currentSub || !currentUnit || pendingCode);

      if (isExplicitSub || (codeMatch && line.length < 95) || isCapsSub) {
        skippingTrailingSection = false;
        flushBuffer(currentUnit, topicBuffer);
        let code = pendingCode || `SUB-${subjects.length + 1}`;
        let name = line;
        if (codeMatch) {
          code = codeMatch[1].replace(/\s+/, '-');
          name = codeMatch[2].trim();
        } else if (isExplicitSub) {
          name = line.replace(/^(subject|course|paper)\s*[:\-]\s*/i, '').replace(/^#\s+/, '').trim();
        }
        pendingCode = null;
        pendingUnitTitle = false;
        currentSub = { code, name: name || 'Subject', units: [] };
        subjects.push(currentSub);
        currentUnit = null;
        continue;
      }

      // Skip all book references / trailing lines until a new subject starts
      if (skippingTrailingSection) continue;

      // Check Unit / Module header
      const unitInfo = parseUnitHeader(line);
      if (unitInfo) {
        flushBuffer(currentUnit, topicBuffer);
        if (!currentSub) {
          currentSub = { code: pendingCode || `SUB-${subjects.length + 1}`, name: 'My Syllabus', units: [] };
          subjects.push(currentSub);
          pendingCode = null;
        }
        if (unitInfo.title) {
          currentUnit = { title: unitInfo.title.replace(/:$/, '').trim(), topics: [], open: true };
          pendingUnitTitle = false;
        } else {
          // Wait for next line to become the unit title
          currentUnit = { title: `Unit ${currentSub.units.length + 1}`, topics: [], open: true };
          pendingUnitTitle = true;
        }
        currentSub.units.push(currentUnit);
        continue;
      }

      // If previous line was just "Module 1" / "Unit 1", use this line as its title!
      if (pendingUnitTitle && currentUnit) {
        currentUnit.title = line.replace(/^[-:.–—\s]+/, '').replace(/:$/, '').trim() || currentUnit.title;
        pendingUnitTitle = false;
        continue;
      }

      // Skip stray pure numbers or short header artifacts
      if (/^\d{1,2}$/.test(line)) continue;

      if (!currentSub) {
        currentSub = { code: pendingCode || `SUB-${subjects.length + 1}`, name: 'My Syllabus', units: [] };
        subjects.push(currentSub);
        pendingCode = null;
      }
      if (!currentUnit) {
        currentUnit = { title: 'Unit 1', topics: [], open: true };
        currentSub.units.push(currentUnit);
      }

      topicBuffer.push(line);
    }

    flushBuffer(currentUnit, topicBuffer);
    // Drop any empty units
    for (const sub of subjects) {
      sub.units = sub.units.filter(u => u.topics.length > 0);
    }
    return subjects.filter(s => s.units.length > 0);
  }

  function normalizeTopic(t) {
    t.yt = Array.isArray(t.yt)
      ? t.yt.map(v => (typeof v === 'string' ? { url: v, label: '' } : v))
      : [];
    t.doubts = Array.isArray(t.doubts)
      ? t.doubts.map(d => (typeof d === 'string' ? { text: d, resolved: false } : d))
      : [];
    t.questions = Array.isArray(t.questions) ? t.questions : [];
    return t;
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
    renderModal();
  }

  function renderUploadScreen(showBack) {
    rootApp.innerHTML = `
      <div class="sf-upload-card">
        <div class="sf-header" style="margin-bottom:8px;">
          <h2>📤 Upload Syllabus</h2>
          ${showBack ? `<button class="sf-btn" id="sf-back-btn">← Back</button>` : ''}
        </div>
        <p style="color:#94a3b8;font-size:0.9rem;margin:0 0 20px;line-height:1.5;">
          Apna syllabus upload karein (<b>.pdf</b>, <b>.docx</b>, <b>.txt</b>, <b>.md</b>, <b>.csv</b>) ya neeche paste karein. Subject-wise cards aur tracking automatically ban jayega.
        </p>
        <div class="sf-dropzone" id="sf-dropzone">
          <label for="sf-file-input" class="sf-btn sf-btn-primary" style="display:inline-block;padding:11px 22px;font-size:0.92rem;">
            📄 Choose Syllabus File
          </label>
          <input type="file" id="sf-file-input" accept=".pdf,.docx,.txt,.md,.csv,.text" hidden />
          <div id="sf-file-status" style="margin-top:10px;font-size:0.82rem;color:#94a3b8;">
            PDF, Word (.docx), TXT, MD, CSV — ya file yahan drag &amp; drop karein
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:0.8rem;color:#94a3b8;">Ya syllabus text paste karein:</span>
          <button class="sf-btn" id="sf-sample-btn" style="padding:5px 10px;font-size:0.76rem;">Load Sample</button>
        </div>
        <textarea id="sf-textarea" class="sf-textarea" rows="8" placeholder="MA-301 Probability, Statistics & Queuing Theory&#10;Unit 1: Random Variables&#10;- Introduction to Probability&#10;- Random variables (discrete and continuous)"></textarea>
        <button id="sf-generate-btn" class="sf-btn sf-btn-success" style="width:100%;padding:13px;font-size:0.96rem;">
          Generate Subject-Wise Syllabus →
        </button>

        <div style="margin-top:24px;padding-top:20px;border-top:1px solid #232938;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;font-size:1rem;">🧩 Manual Unit-Wise Paste</h3>
              <p style="margin:3px 0 0;font-size:0.78rem;color:#94a3b8;">Upar se copy karke niche Unit 1, Unit 2, Unit 3 mein paste karein — topics automatically split ho jayenge.</p>
            </div>
            <button type="button" class="sf-btn sf-btn-primary" id="sf-manual-add-unit" style="padding:6px 12px;font-size:0.8rem;">+ Add Unit</button>
          </div>
          <div style="display:flex;gap:8px;margin-bottom:12px;">
            <input type="text" id="sf-manual-code" class="sf-input" style="max-width:130px;font-weight:700;" placeholder="Code (e.g. MA-301)" />
            <input type="text" id="sf-manual-subject" class="sf-input" style="flex:1;" placeholder="Subject Name (e.g. Probability & Statistics)" />
          </div>
          <div id="sf-manual-units-container"></div>
          <button type="button" id="sf-manual-save-btn" class="sf-btn sf-btn-success" style="width:100%;padding:12px;font-size:0.94rem;margin-top:6px;">
            ✅ Save Unit-Wise Syllabus →
          </button>
        </div>
      </div>
    `;

    if (showBack) {
      document.getElementById('sf-back-btn').onclick = () => {
        activeSubjectIndex = null;
        render();
      };
    }

    document.getElementById('sf-sample-btn').onclick = () => {
      document.getElementById('sf-textarea').value = SAMPLE_SYLLABUS;
    };

    const handleFile = async file => {
      if (!file) return;
      const statusEl = document.getElementById('sf-file-status');
      const textarea = document.getElementById('sf-textarea');
      const ext = file.name.split('.').pop().toLowerCase();
      statusEl.textContent = `Reading ${file.name}...`;
      try {
        if (ext === 'pdf') {
          const { text, pages } = await extractPdfText(await file.arrayBuffer());
          textarea.value = text;
          statusEl.textContent = `✅ Loaded PDF: ${file.name} (${pages} pages)`;
        } else if (ext === 'docx') {
          const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
          textarea.value = (res.value || '').trim();
          statusEl.textContent = `✅ Loaded Word: ${file.name}`;
        } else {
          textarea.value = await file.text();
          statusEl.textContent = `✅ Loaded: ${file.name}`;
        }
      } catch (err) {
        statusEl.textContent = `❌ Error: ${err.message}`;
      }
    };

    document.getElementById('sf-file-input').addEventListener('change', e => handleFile(e.target.files[0]));

    const dz = document.getElementById('sf-dropzone');
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', e => {
      e.preventDefault();
      dz.classList.remove('dragover');
      handleFile(e.dataTransfer.files[0]);
    });

    document.getElementById('sf-generate-btn').onclick = () => {
      const text = document.getElementById('sf-textarea').value.trim();
      if (!text) return;
      const parsed = parseSyllabus(text);
      if (!parsed.length) {
        alert('Koi unit ya topic detect nahi hua. Text check karke dubara try karein.');
        return;
      }
      renderUnitWisePreview(parsed, showBack);
    };

    // Inline Manual Unit-Wise Builder
    const manualUnitsContainer = document.getElementById('sf-manual-units-container');
    let manualUnitCounter = 0;

    function addManualUnitRow(defaultTitle = '') {
      manualUnitCounter++;
      const row = document.createElement('div');
      row.className = 'sf-manual-unit-row';
      row.style.cssText = 'background:#0c0f17;border:1px solid #232938;border-radius:12px;padding:12px;margin-bottom:10px;';
      row.innerHTML = `
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
          <span style="background:#e11d48;color:#fff;font-size:0.74rem;font-weight:700;padding:4px 9px;border-radius:6px;flex-shrink:0;">Unit ${manualUnitCounter}</span>
          <input type="text" class="sf-input sf-mu-title" style="flex:1;padding:7px 10px;" value="${esc(defaultTitle)}" placeholder="Unit title (e.g. Random Variables)" />
          <button type="button" class="sf-btn sf-btn-danger sf-mu-del" style="padding:5px 8px;font-size:0.74rem;" title="Remove Unit">✕</button>
        </div>
        <textarea class="sf-textarea sf-mu-topics" rows="3" style="margin:0;font-size:0.82rem;" placeholder="Upar se is Unit ke topics yahan paste karein..."></textarea>
      `;
      row.querySelector('.sf-mu-del').onclick = () => {
        if (manualUnitsContainer.children.length <= 1) return;
        row.remove();
        [...manualUnitsContainer.children].forEach((el, idx) => {
          const badge = el.querySelector('span');
          if (badge) badge.textContent = `Unit ${idx + 1}`;
        });
      };
      manualUnitsContainer.appendChild(row);
    }

    addManualUnitRow();
    document.getElementById('sf-manual-add-unit').onclick = () => addManualUnitRow();

    document.getElementById('sf-manual-save-btn').onclick = () => {
      const code = document.getElementById('sf-manual-code').value.trim() || `SUB-${loadData().length + 1}`;
      const name = document.getElementById('sf-manual-subject').value.trim() || 'My Syllabus';
      const rows = [...manualUnitsContainer.querySelectorAll('.sf-manual-unit-row')];
      const units = [];

      rows.forEach((row, idx) => {
        const title = row.querySelector('.sf-mu-title').value.trim() || `Unit ${idx + 1}`;
        const rawText = row.querySelector('.sf-mu-topics').value.trim();
        if (!rawText) return;

        // Merge wrapped lines then split cleanly by commas/semicolons/newlines while respecting ()
        const rawLines = rawText.split(/\r?\n/).map(l => l.replace(/^[-*•●▪]\s+/, '').trim()).filter(Boolean);
        const merged = [];
        for (const l of rawLines) {
          if (merged.length && shouldMergeLines(merged[merged.length - 1], l)) {
            merged[merged.length - 1] += ' ' + l;
          } else {
            merged.push(l);
          }
        }
        const topics = [];
        for (const block of merged) {
          const parts = splitTopicsRespectingParens(block);
          for (const p of parts) {
            if (p.length > 1) {
              topics.push({ title: p, done: false, yt: [], bookmarked: false, doubts: [], questions: [] });
            }
          }
        }
        if (topics.length) {
          units.push({ title, topics, open: true });
        }
      });

      if (!units.length) {
        alert('Kam se kam 1 unit mein topics paste karein.');
        return;
      }

      saveData([...loadData(), { code, name, units }]);
      activeSubjectIndex = null;
      render();
    };
  }

  function renderUnitWisePreview(parsedSubjects, showBack) {
    rootApp.innerHTML = `
      <div class="sf-upload-card" style="max-width:680px;margin-top:20px;">
        <div class="sf-header" style="margin-bottom:8px;">
          <h2>🧩 Unit-Wise Preview &amp; Edit</h2>
          <button class="sf-btn" id="sf-preview-back-btn">← Raw Text</button>
        </div>
        <p style="color:#94a3b8;font-size:0.86rem;margin:0 0 16px;">
          Text Books / Reference Books automatically hata diye gaye hain. Niche har <b>Unit</b> alag card mein hai — save karne se pehle Title ya Topics (1 topic per line) edit kar sakte hain.
        </p>
        <div id="sf-preview-list">
          ${parsedSubjects.map((sub, si) => `
            <div style="background:#0c0f17;border:1px solid #283044;border-radius:14px;padding:16px;margin-bottom:16px;">
              <div style="display:flex;gap:8px;margin-bottom:12px;align-items:center;">
                <input class="sf-input" style="max-width:120px;font-weight:700;" value="${esc(sub.code)}" onchange="window.__sfPrevSubField(${si}, 'code', this.value)" placeholder="Code" />
                <input class="sf-input" style="flex:1;font-weight:600;" value="${esc(sub.name)}" onchange="window.__sfPrevSubField(${si}, 'name', this.value)" placeholder="Subject Name" />
                <button class="sf-btn sf-btn-danger" style="padding:8px 10px;" onclick="window.__sfPrevDelSub(${si})" title="Delete Subject">✕</button>
              </div>
              ${sub.units.map((u, ui) => `
                <div style="background:#141923;border:1px solid #232938;border-radius:12px;padding:12px;margin-bottom:10px;">
                  <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
                    <span style="background:#e11d48;color:#fff;font-size:0.75rem;font-weight:700;padding:4px 9px;border-radius:6px;flex-shrink:0;">Unit ${ui + 1}</span>
                    <input class="sf-input" style="flex:1;padding:7px 10px;" value="${esc(u.title)}" onchange="window.__sfPrevUnitTitle(${si}, ${ui}, this.value)" placeholder="Unit title..." />
                    <button class="sf-btn sf-btn-danger" style="padding:5px 8px;font-size:0.74rem;" onclick="window.__sfPrevDelUnit(${si}, ${ui})" title="Delete Unit">✕</button>
                  </div>
                  <textarea class="sf-textarea" rows="${Math.max(3, Math.min(8, u.topics.length))}" style="margin:0;font-size:0.82rem;" onchange="window.__sfPrevUnitTopics(${si}, ${ui}, this.value)" placeholder="Har topic alag line par likhein...">${esc(u.topics.map(t => t.title).join('\n'))}</textarea>
                </div>
              `).join('')}
              <button class="sf-btn" style="width:100%;font-size:0.82rem;" onclick="window.__sfPrevAddUnit(${si})">+ Add Unit</button>
            </div>
          `).join('')}
        </div>
        <button id="sf-preview-save-btn" class="sf-btn sf-btn-success" style="width:100%;padding:13px;font-size:0.96rem;">
          ✅ Save &amp; Open Syllabus Cards →
        </button>
      </div>
    `;

    window.__sfPrevData = parsedSubjects;
    window.__sfPrevShowBack = showBack;

    document.getElementById('sf-preview-back-btn').onclick = () => renderUploadScreen(showBack);
    document.getElementById('sf-preview-save-btn').onclick = () => {
      const cleaned = window.__sfPrevData
        .map(s => ({
          ...s,
          units: s.units.filter(u => u.topics.length > 0)
        }))
        .filter(s => s.units.length > 0);
      if (!cleaned.length) return;
      saveData([...loadData(), ...cleaned]);
      activeSubjectIndex = null;
      render();
    };
  }

  window.__sfPrevSubField = (si, field, val) => {
    window.__sfPrevData[si][field] = val.trim();
  };
  window.__sfPrevDelSub = si => {
    window.__sfPrevData.splice(si, 1);
    renderUnitWisePreview(window.__sfPrevData, window.__sfPrevShowBack);
  };
  window.__sfPrevUnitTitle = (si, ui, val) => {
    window.__sfPrevData[si].units[ui].title = val.trim() || `Unit ${ui + 1}`;
  };
  window.__sfPrevDelUnit = (si, ui) => {
    window.__sfPrevData[si].units.splice(ui, 1);
    renderUnitWisePreview(window.__sfPrevData, window.__sfPrevShowBack);
  };
  window.__sfPrevAddUnit = si => {
    const sub = window.__sfPrevData[si];
    sub.units.push({
      title: `Unit ${sub.units.length + 1}`,
      topics: [{ title: 'New Topic', done: false, yt: [], bookmarked: false, doubts: [], questions: [] }],
      open: true
    });
    renderUnitWisePreview(window.__sfPrevData, window.__sfPrevShowBack);
  };
  window.__sfPrevUnitTopics = (si, ui, val) => {
    const lines = val.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    window.__sfPrevData[si].units[ui].topics = lines.map(title => ({
      title, done: false, yt: [], bookmarked: false, doubts: [], questions: []
    }));
  };

  function renderSubjectsGrid(data) {
    rootApp.innerHTML = `
      <div class="sf-container">
        <div class="sf-header">
          <h2>📚 Your Syllabus</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="sf-btn sf-btn-primary" id="sf-add-more-btn">+ Upload More</button>
            <button class="sf-btn" id="sf-export-btn" title="Export Backup">Export</button>
            <button class="sf-btn sf-btn-danger" id="sf-clear-btn" title="Clear All">Clear</button>
          </div>
        </div>
        ${data.map((sub, idx) => {
          const allTopics = sub.units.flatMap(u => u.topics.map(normalizeTopic));
          const done = allTopics.filter(t => t.done).length;
          const total = allTopics.length;
          const pct = total ? Math.round((done / total) * 100) : 0;
          const ytCount = allTopics.reduce((acc, t) => acc + t.yt.length, 0);
          const doubtCount = allTopics.reduce((acc, t) => acc + t.doubts.filter(d => !d.resolved).length, 0);
          const starCount = allTopics.filter(t => t.bookmarked || t.questions.length).length;
          const pctCls = pct === 0 ? 'sf-pct-zero' : pct === 100 ? 'sf-pct-done' : 'sf-pct-mid';
          return `
            <div class="sf-sub-card">
              <div class="sf-sub-top">
                <span class="sf-code-badge">${esc(sub.code)}</span>
                <div style="display:flex;gap:8px;align-items:center;">
                  <span class="sf-pct-pill ${pctCls}">${pct}%</span>
                  <button class="sf-btn sf-btn-danger" style="padding:3px 8px;font-size:0.74rem;" onclick="window.__sfDeleteSubject(${idx})" title="Delete subject">✕</button>
                </div>
              </div>
              <h3 class="sf-sub-title">${esc(sub.name)}</h3>
              <div class="sf-meta">
                ${sub.units.length} Units &bull; ${done}/${total} Topics &bull;
                <span class="c-red">${ytCount} Videos</span> &bull;
                <span class="c-amber">${starCount} Starred</span> &bull;
                <span class="c-purple">${doubtCount} Doubts</span>
              </div>
              <div class="sf-track">
                <div class="sf-fill" style="width:${pct}%;"></div>
              </div>
              <button class="sf-open-btn" onclick="window.__sfOpenSubject(${idx})">
                Open Syllabus →
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    document.getElementById('sf-add-more-btn').onclick = () => renderUploadScreen(true);
    document.getElementById('sf-export-btn').onclick = () => {
      const blob = new Blob([JSON.stringify(loadData(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'syllabus-tracking-backup.json';
      a.click();
    };
    document.getElementById('sf-clear-btn').onclick = () => {
      if (confirm('Saara uploaded syllabus aur progress clear karna hai?')) {
        saveData([]);
        activeSubjectIndex = null;
        render();
      }
    };
  }

  function renderSubjectDetail(sub, subIdx) {
    const allTopics = sub.units.flatMap(u => u.topics);
    const totalDone = allTopics.filter(t => t.done).length;
    const totalPct = allTopics.length ? Math.round((totalDone / allTopics.length) * 100) : 0;

    rootApp.innerHTML = `
      <div class="sf-container">
        <div class="sf-header" style="margin-bottom:14px;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <button class="sf-btn" onclick="window.__sfBackToGrid()">← Back</button>
            <div style="min-width:0;">
              <div style="font-size:0.74rem;color:#94a3b8;font-weight:700;">${esc(sub.code)} &bull; ${totalPct}% done</div>
              <h2 style="font-size:1.08rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(sub.name)}</h2>
            </div>
          </div>
        </div>
        ${sub.units.map((u, uIdx) => {
          const done = u.topics.filter(t => t.done).length;
          const total = u.topics.length;
          const pct = total ? Math.round((done / total) * 100) : 0;
          const isOpen = u.open !== false;
          return `
            <div class="sf-unit-card">
              <div class="sf-unit-head" onclick="window.__sfToggleUnit(${subIdx}, ${uIdx})">
                <div class="sf-unit-num">${uIdx + 1}</div>
                <div class="sf-unit-info">
                  <div class="sf-unit-label">Unit ${uIdx + 1}</div>
                  <div class="sf-unit-title">${esc(u.title)}</div>
                  <div class="sf-track" style="height:5px;margin:8px 0 0;">
                    <div class="sf-fill" style="width:${pct}%;"></div>
                  </div>
                </div>
                <span class="sf-unit-count">${done}/${total}</span>
                <span style="color:#94a3b8;font-size:0.85rem;">${isOpen ? '▲' : '▼'}</span>
              </div>
              ${isOpen ? `
                <div>
                  ${u.topics.map((rawT, tIdx) => {
                    const t = normalizeTopic(rawT);
                    const hasStar = t.bookmarked || t.questions.length > 0;
                    const openDoubts = t.doubts.filter(d => !d.resolved).length;
                    return `
                      <div class="sf-topic-row">
                        <input type="checkbox" class="sf-checkbox" ${t.done ? 'checked' : ''} onchange="window.__sfToggleTopic(${subIdx}, ${uIdx}, ${tIdx}, this.checked)" />
                        <div class="sf-topic-body">
                          <div class="sf-topic-title ${t.done ? 'done' : ''}">${esc(t.title)}</div>
                          <div class="sf-pills">
                            <button class="sf-pill-yt" onclick="window.__sfOpenModal('yt', ${subIdx}, ${uIdx}, ${tIdx})">
                              YT (${t.yt.length})
                            </button>
                            <button class="sf-pill-icon ${hasStar ? 'active-star' : ''}" onclick="window.__sfOpenModal('bm', ${subIdx}, ${uIdx}, ${tIdx})" title="Important Questions & Bookmark">
                              ${hasStar ? '★' : '☆'}${t.questions.length ? ` (${t.questions.length})` : ''}
                            </button>
                            <button class="sf-pill-icon ${openDoubts ? 'active-doubt' : ''}" onclick="window.__sfOpenModal('doubt', ${subIdx}, ${uIdx}, ${tIdx})" title="Doubts">
                              ?${t.doubts.length ? ` (${t.doubts.length})` : ''}
                            </button>
                          </div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderModal() {
    const existing = document.getElementById('sf-modal-overlay');
    if (existing) existing.remove();
    if (!modalState) return;

    const data = loadData();
    const { type, si, ui, ti } = modalState;
    const topic = data[si] && data[si].units[ui] && data[si].units[ui].topics[ti];
    if (!topic) { modalState = null; return; }
    normalizeTopic(topic);

    const overlay = document.createElement('div');
    overlay.id = 'sf-modal-overlay';
    overlay.className = 'sf-modal-overlay';
    overlay.onclick = e => { if (e.target === overlay) { modalState = null; renderModal(); } };

    let title = '';
    let bodyHtml = '';

    if (type === 'yt') {
      title = '📺 YouTube Links';
      bodyHtml = `
        <p style="font-size:0.82rem;color:#94a3b8;margin:0 0 12px;">${esc(topic.title)}</p>
        <form id="sf-yt-form" style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
          <input type="url" class="sf-input" id="sf-yt-url" placeholder="Paste YouTube video / playlist link..." required />
          <div style="display:flex;gap:8px;">
            <input type="text" class="sf-input" id="sf-yt-label" placeholder="Optional title (e.g. Gate Smashers)" />
            <button type="submit" class="sf-btn sf-btn-primary" style="flex-shrink:0;">+ Add</button>
          </div>
        </form>
        ${topic.yt.length ? topic.yt.map((v, i) => {
          const embed = getYouTubeEmbedUrl(v.url);
          return `
            <div class="sf-list-item">
              <div class="sf-list-row">
                <a href="${esc(v.url)}" target="_blank" rel="noopener">📺 ${esc(v.label || v.url)}</a>
                <button class="sf-btn sf-btn-danger" style="padding:3px 8px;font-size:0.75rem;" onclick="window.__sfRemoveYt(${i})">✕</button>
              </div>
              ${embed ? `<iframe class="sf-embed" src="${esc(embed)}" allowfullscreen loading="lazy"></iframe>` : ''}
            </div>
          `;
        }).join('') : '<div style="font-size:0.84rem;color:#64748b;text-align:center;padding:12px;">Abhi koi YouTube link add nahi hai.</div>'}
      `;
    } else if (type === 'doubt') {
      title = '❓ Doubts';
      bodyHtml = `
        <p style="font-size:0.82rem;color:#94a3b8;margin:0 0 12px;">${esc(topic.title)}</p>
        <form id="sf-doubt-form" style="display:flex;gap:8px;margin-bottom:14px;">
          <input type="text" class="sf-input" id="sf-doubt-text" placeholder="Apna doubt likhein..." required />
          <button type="submit" class="sf-btn sf-btn-primary" style="flex-shrink:0;">Add</button>
        </form>
        ${topic.doubts.length ? topic.doubts.map((d, i) => `
          <div class="sf-list-item">
            <div class="sf-list-row">
              <span style="${d.resolved ? 'text-decoration:line-through;color:#64748b;' : ''}">${esc(d.text)}</span>
              <div style="display:flex;gap:6px;flex-shrink:0;">
                <button class="sf-btn" style="padding:3px 8px;font-size:0.72rem;color:${d.resolved ? '#6ee7b7' : '#fca5a5'};" onclick="window.__sfToggleDoubt(${i})">
                  ${d.resolved ? 'Resolved' : 'Open'}
                </button>
                <button class="sf-btn sf-btn-danger" style="padding:3px 8px;font-size:0.72rem;" onclick="window.__sfRemoveDoubt(${i})">✕</button>
              </div>
            </div>
          </div>
        `).join('') : '<div style="font-size:0.84rem;color:#64748b;text-align:center;padding:12px;">Koi doubt mention nahi hai.</div>'}
      `;
    } else if (type === 'bm') {
      title = '⭐ Important Questions & Bookmark';
      bodyHtml = `
        <p style="font-size:0.82rem;color:#94a3b8;margin:0 0 12px;">${esc(topic.title)}</p>
        <button class="sf-btn ${topic.bookmarked ? 'sf-btn-success' : ''}" style="width:100%;margin-bottom:14px;" onclick="window.__sfToggleTopicBookmark()">
          ${topic.bookmarked ? '★ Topic Bookmarked (Click to Remove)' : '☆ Bookmark This Topic'}
        </button>
        <form id="sf-q-form" style="display:flex;gap:8px;margin-bottom:14px;">
          <input type="text" class="sf-input" id="sf-q-text" placeholder="Important question add karein..." required />
          <button type="submit" class="sf-btn sf-btn-primary" style="flex-shrink:0;">Save</button>
        </form>
        ${topic.questions.length ? topic.questions.map((q, i) => `
          <div class="sf-list-item">
            <div class="sf-list-row">
              <span>★ ${esc(q)}</span>
              <button class="sf-btn sf-btn-danger" style="padding:3px 8px;font-size:0.72rem;" onclick="window.__sfRemoveQuestion(${i})">✕</button>
            </div>
          </div>
        `).join('') : '<div style="font-size:0.84rem;color:#64748b;text-align:center;padding:12px;">Koi important question save nahi hai.</div>'}
      `;
    }

    overlay.innerHTML = `
      <div class="sf-modal">
        <div class="sf-modal-head">
          <h3>${title}</h3>
          <button class="sf-btn" id="sf-modal-close" style="padding:4px 10px;">✕</button>
        </div>
        ${bodyHtml}
      </div>
    `;
    document.body.appendChild(overlay);
    document.getElementById('sf-modal-close').onclick = () => { modalState = null; renderModal(); };

    const ytForm = document.getElementById('sf-yt-form');
    if (ytForm) {
      ytForm.onsubmit = e => {
        e.preventDefault();
        const url = document.getElementById('sf-yt-url').value.trim();
        const label = document.getElementById('sf-yt-label').value.trim();
        if (!url) return;
        const d = loadData();
        const t = normalizeTopic(d[si].units[ui].topics[ti]);
        t.yt.push({ url, label });
        saveData(d);
        render();
      };
    }

    const doubtForm = document.getElementById('sf-doubt-form');
    if (doubtForm) {
      doubtForm.onsubmit = e => {
        e.preventDefault();
        const text = document.getElementById('sf-doubt-text').value.trim();
        if (!text) return;
        const d = loadData();
        const t = normalizeTopic(d[si].units[ui].topics[ti]);
        t.doubts.push({ text, resolved: false });
        saveData(d);
        render();
      };
    }

    const qForm = document.getElementById('sf-q-form');
    if (qForm) {
      qForm.onsubmit = e => {
        e.preventDefault();
        const text = document.getElementById('sf-q-text').value.trim();
        if (!text) return;
        const d = loadData();
        const t = normalizeTopic(d[si].units[ui].topics[ti]);
        t.questions.push(text);
        saveData(d);
        render();
      };
    }
  }

  window.__sfOpenSubject = idx => { activeSubjectIndex = idx; render(); };
  window.__sfBackToGrid = () => { activeSubjectIndex = null; render(); };
  window.__sfDeleteSubject = idx => {
    if (!confirm('Is subject ko delete karna hai?')) return;
    const data = loadData();
    data.splice(idx, 1);
    saveData(data);
    render();
  };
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
  window.__sfOpenModal = (type, si, ui, ti) => {
    modalState = { type, si, ui, ti };
    renderModal();
  };
  window.__sfRemoveYt = idx => {
    if (!modalState) return;
    const d = loadData();
    const t = normalizeTopic(d[modalState.si].units[modalState.ui].topics[modalState.ti]);
    t.yt.splice(idx, 1);
    saveData(d);
    render();
  };
  window.__sfToggleDoubt = idx => {
    if (!modalState) return;
    const d = loadData();
    const t = normalizeTopic(d[modalState.si].units[modalState.ui].topics[modalState.ti]);
    t.doubts[idx].resolved = !t.doubts[idx].resolved;
    saveData(d);
    render();
  };
  window.__sfRemoveDoubt = idx => {
    if (!modalState) return;
    const d = loadData();
    const t = normalizeTopic(d[modalState.si].units[modalState.ui].topics[modalState.ti]);
    t.doubts.splice(idx, 1);
    saveData(d);
    render();
  };
  window.__sfToggleTopicBookmark = () => {
    if (!modalState) return;
    const d = loadData();
    const t = normalizeTopic(d[modalState.si].units[modalState.ui].topics[modalState.ti]);
    t.bookmarked = !t.bookmarked;
    saveData(d);
    render();
  };
  window.__sfRemoveQuestion = idx => {
    if (!modalState) return;
    const d = loadData();
    const t = normalizeTopic(d[modalState.si].units[modalState.ui].topics[modalState.ti]);
    t.questions.splice(idx, 1);
    saveData(d);
    render();
  };

  render();
})();
