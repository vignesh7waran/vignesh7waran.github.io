(function () {
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme toggle ---------- */
  var themeBtn = document.getElementById('theme-toggle');
  function updateThemeLabel() {
    var dark = root.getAttribute('data-theme') === 'dark';
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    updateThemeLabel();
  });
  updateThemeLabel();

  /* ---------- Name intro: hi -> i'm vigneshwaran s -> VIGNESHWARAN S ---------- */
  var screen = document.getElementById('screen');
  var typed = document.getElementById('typed');
  var nameEl = document.getElementById('name');

  var introTimers = [];
  function skipIntro() {
    introTimers.forEach(clearTimeout);
    introTimers = [];
    screen.hidden = true;
    nameEl.hidden = false;
  }
  screen.addEventListener('click', skipIntro);

  function intro() {
    var at = function (ms, fn) { introTimers.push(setTimeout(fn, ms)); };
    var typeOut = function (text, start, speed) {
      for (var i = 1; i <= text.length; i++) {
        (function (n) { at(start + n * speed, function () { typed.textContent = text.slice(0, n); }); })(i);
      }
      return start + text.length * speed;
    };
    nameEl.hidden = true;
    screen.hidden = false;
    typed.textContent = '';

    var t = typeOut('hi', 700, 220);
    t += 2000;                                   // "hi" stays for 2 seconds
    at(t, function () { typed.textContent = ''; });
    t = typeOut("i'm vigneshwaran s", t + 600, 110);
    t += 2600;
    at(t, function () { screen.hidden = true; });
    at(t + 500, function () { nameEl.hidden = false; nameEl.classList.add('reveal'); });
  }
  var seen = false;
  try { seen = sessionStorage.getItem('intro-seen') === '1'; sessionStorage.setItem('intro-seen', '1'); } catch (e) {}
  if (!reduced && !seen) intro();   // intro plays once per visit, not on every reload

  /* ---------- Email link (address built here so bots can't read it) ---------- */
  var mail = document.getElementById('mail-link');
  if (mail) mail.href = 'mailto:' + ['vigneshwarans.1407', 'gmail.com'].join('@');

  /* ---------- v-mini: follows the mouse slowly ---------- */
  var page = document.getElementById('page');
  var bot = document.getElementById('bot');
  var tip = document.getElementById('tip');
  var chat = document.getElementById('chat');
  var chatOpen = false;
  var pos = null;
  var last = 0;

  function placeBot() {
    if (chatOpen || !pos) {
      bot.style.left = 'calc(100% - 68px)';
      bot.style.top = 'calc(100% - 76px)';
      tip.classList.remove('left');
    } else {
      bot.style.left = pos.x + 'px';
      bot.style.top = pos.y + 'px';
      tip.classList.toggle('left', pos.x < 280);
    }
  }

  page.addEventListener('mousemove', function (e) {
    if (chatOpen || reduced) return;
    var now = Date.now();
    if (now - last < 200) return;
    last = now;
    var r = page.getBoundingClientRect();
    var mx = e.clientX - r.left;
    var my = e.clientY - r.top;
    if (pos) {
      var dx = mx - (pos.x + 22), dy = my - (pos.y + 22);
      if (Math.sqrt(dx * dx + dy * dy) < 90) return;  // stop when the visitor comes close, so it can be clicked
    }
    pos = {
      x: Math.min(Math.max(mx + 36, 8), r.width - 52),
      y: Math.min(Math.max(my + 28, 8), r.height - 52)
    };
    placeBot();
  });

  /* ---------- Hint bubble ---------- */
  var tips = ["psst, I'm v-mini, a tiny model", 'click me, I know all about V', 'ask me what V is building', 'I answer in under a second'];
  var tipIndex = 0;
  setInterval(function () {
    tipIndex = (tipIndex + 1) % tips.length;
    tip.textContent = tips[tipIndex];
    tip.style.animation = 'none';
    void tip.offsetWidth;
    tip.style.animation = '';
  }, 4000);

  /* ---------- Chat: v-mini ---------- */
  var body = document.getElementById('chat-body');
  var qsBox = document.getElementById('chat-qs');
  var botBtn = document.getElementById('bot-btn');
  var form = document.getElementById('chat-form');
  var input = document.getElementById('chat-input');
  var streamTimer = null;

  var GH = 'https://github.com/Vignesh14007/';
  var L = function (t, href) { return { t: t, href: href }; };

  /* Each answer is a list of text pieces and links. "next" = suggested follow-ups. */
  var KB = {
    who: {
      label: 'Who is V?',
      keys: ['who', 'about', 'introduce', 'yourself', 'vignesh', 'summary', 'tell me'],
      reply: ["V is Vigneshwaran S, a 3rd-year B.Tech IT student at Kongu Engineering College (class of 2028). He builds LLM apps that run on local models: natural language to SQL, RAG over documents, and AI agents. He's aiming to be an AI/ML or LLM engineer."],
      next: ['role', 'best', 'skills']
    },
    role: {
      label: 'What role is V looking for?',
      keys: ['role', 'looking', 'open to', 'intern', 'internship', 'job', 'hire', 'hiring', 'opportunit', 'available', 'availability', 'when', 'join', 'work'],
      reply: ['AI/ML, LLM and GenAI engineering internships for 2027. He is also open to software engineering internships. In India or remote, at product companies or AI startups.'],
      next: ['why', 'resume', 'contact']
    },
    best: {
      label: 'Best project?',
      keys: ['best', 'strongest', 'favourite', 'favorite', 'main project', 'smart grid', 'sql', 'text to sql'],
      reply: ['Smart Grid GenAI. You ask power-grid data a question in plain English; a local LLM (Llama 3 via Ollama) writes the SQL, PostgreSQL runs it, and the answer comes back in plain words. He also compared code models like qwen2.5-coder for SQL quality. ', L('See the code', GH + 'smart-grid-genai')],
      next: ['llm', 'projects', 'skills']
    },
    llm: {
      label: 'Hands-on LLM experience?',
      keys: ['llm', 'genai', 'gen ai', 'rag', 'agent', 'ollama', 'prompt', 'langchain', 'gpt', 'model', 'ai experience', 'generative'],
      reply: ['Local LLMs with Ollama (Llama 3, Qwen 2.5 Coder) · natural language to SQL · RAG over manuals and maintenance records · an agent with a classifier and orchestrator (Sovereign AI) · n8n + Gemini agent workflows (CLUE). Everything runs locally, so private data never leaves the machine.'],
      next: ['projects', 'achievements', 'why']
    },
    skills: {
      label: 'Skill stack?',
      keys: ['skill', 'stack', 'tech', 'language', 'python', 'java', 'tools', 'framework', 'know', 'database'],
      reply: ['Languages: Python, Java, SQL, C. AI/ML: LLMs, RAG, AI agents, Ollama, Scikit-learn, Pandas, NumPy. Backend: FastAPI, Flask, REST APIs, PostgreSQL, MongoDB. Frontend: React, TypeScript. Tools: Git, Docker, n8n, Postman, Linux (Fedora).'],
      next: ['llm', 'fullstack', 'projects']
    },
    projects: {
      label: 'All projects',
      keys: ['project', 'built', 'build', 'portfolio', 'github', 'work on', 'made'],
      reply: [
        L('Smart Grid GenAI', GH + 'smart-grid-genai'), ': plain English to SQL with local LLMs. ',
        L('Sovereign AI', GH + 'sovereign-ai'), ': on-premise AI agents and RAG for confidential industrial data (Smart India Hackathon 2026). ',
        L('TDO', GH + 'TDO'), ': full-stack task app, live online. ',
        L('CLUE', GH + 'CLUE'), ': AI agent that plans my week and emails it.'
        L('Thittam Ready', 'https://thittam-ready.onrender.com'), ': live checker for scholarship documents.'
      ],
      next: ['best', 'fullstack', 'achievements']
    },

    thittam: {
      label: 'Thittam Ready?',
      keys: ['thittam', 'scholarship', 'scheme', 'document', 'real world', 'real-world', 'live project', 'gemini'],
      reply: ['Thittam Ready is a live web app for Tamil Nadu students. Before you apply for a scholarship or government scheme, it checks your documents against the scheme rules with Gemini and points out anything missing or mismatched, so the application is not rejected later. Built and deployed at zero cost on Render with Neon Postgres. ', L('Try it live', 'https://thittam-ready.onrender.com')],
      next: ['projects', 'llm', 'why']
    },
    fullstack: {
      label: 'Full-stack too?',
      keys: ['full stack', 'fullstack', 'full-stack', 'react', 'frontend', 'backend', 'deploy', 'web', 'tdo', 'api'],
      reply: ['Yes. TDO is a task and goal app: React + TypeScript frontend, FastAPI backend, PostgreSQL, user login with ownership checks, recurring tasks, streaks and analytics, deployed on Render. ', L('Try it live', 'https://tdoapp.onrender.com'), ' · ', L('code', GH + 'TDO')],
      next: ['skills', 'projects', 'contact']
    },
    achievements: {
      label: 'Achievements?',
      keys: ['achievement', 'award', 'hackathon', 'sih', 'certif', 'lead', 'leadership', 'team', 'competition'],
      reply: ['Led a team at a national-level hackathon. Built Sovereign AI for Smart India Hackathon 2026 (problem SIH26117 from MRPL). Competed at DataXSpace (KPR College) and Panimalar Engineering College hackathons. Certified in Anthropic Claude and IBM Generative AI.'],
      next: ['education', 'why', 'resume']
    },
    education: {
      label: 'Education?',
      keys: ['education', 'college', 'degree', 'cgpa', 'gpa', 'study', 'university', 'graduat', 'batch', 'year', 'marks'],
      reply: ['B.Tech Information Technology, Kongu Engineering College, Perundurai, Tamil Nadu. 3rd year, graduating in 2028, CGPA 8.12. Class 12: 89.83%.'],
      next: ['role', 'achievements', 'resume']
    },
    why: {
      label: 'Why hire V?',
      keys: ['why', 'hire him', 'strength', 'different', 'stand out', 'value', 'good at'],
      reply: ['He ships working systems, not tutorials: databases set up and debugged, models compared, apps deployed. He knows the whole path from data to LLM to UI to deployment, works daily on Linux, and cares about private, local AI, which matters to companies with sensitive data.'],
      next: ['best', 'resume', 'contact']
    },
    resume: {
      label: 'Resume',
      keys: ['resume', 'cv', 'pdf', 'download'],
      reply: ['Here it is: ', L('download resume (PDF)', 'assets/resume.pdf'), '.'],
      next: ['contact', 'role', 'projects']
    },
    contact: {
      label: 'How do I contact V?',
      keys: ['contact', 'email', 'mail', 'reach', 'linkedin', 'phone', 'talk', 'connect', 'message'],
      reply: ['Email: vigneshwarans.1407 "@" gmail "dot" com. Or message him on ', L('LinkedIn', 'https://www.linkedin.com/in/vigneshwaran14007/'), '.'],
      next: ['resume', 'role', 'who']
    }
  };
  var START = ['who', 'role', 'best', 'skills'];
  var FALLBACK = {
    reply: ["I'm a tiny scripted model, so I only know about V. Try one of these, or email vigneshwarans.1407 \"@\" gmail \"dot\" com."],
    next: ['who', 'projects', 'contact']
  };

  function addMsg(text, who) {
    var d = document.createElement('div');
    d.className = 'msg ' + (who === 'you' ? 'you' : 'bot-msg');
    d.textContent = text;
    body.appendChild(d);
    while (body.children.length > 6) body.removeChild(body.firstChild);
    body.scrollTop = body.scrollHeight;
    return d;
  }

  /* split an answer into word tokens, keeping links whole */
  function tokenize(parts) {
    var out = [];
    parts.forEach(function (p) {
      if (typeof p === 'string') {
        p.split(/(\s+)/).forEach(function (w) { if (w) out.push(w); });
      } else {
        out.push(p);
      }
    });
    return out;
  }

  function render(el, tokens, n) {
    el.textContent = '';
    for (var i = 0; i < n; i++) {
      var tk = tokens[i];
      if (typeof tk === 'string') {
        el.appendChild(document.createTextNode(tk));
      } else {
        var a = document.createElement('a');
        a.href = tk.href;
        a.textContent = tk.t;
        if (/^https?:/.test(tk.href)) { a.target = '_blank'; a.rel = 'noopener'; }
        el.appendChild(a);
      }
    }
    body.scrollTop = body.scrollHeight;
  }

  function showChips(ids) {
    qsBox.textContent = '';
    ids.forEach(function (id) {
      var q = KB[id];
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = q.label;
      b.addEventListener('click', function () { answer(q.label, q); });
      qsBox.appendChild(b);
    });
  }

  function answer(userText, item) {
    if (streamTimer) clearInterval(streamTimer);
    addMsg(userText, 'you');
    var out = addMsg('…', 'bot');
    var tokens = tokenize(item.reply);
    showChips(item.next);
    if (reduced) { render(out, tokens, tokens.length); return; }
    var n = 0;
    streamTimer = setInterval(function () {
      n += 2;
      render(out, tokens, Math.min(n, tokens.length));
      if (n >= tokens.length) { clearInterval(streamTimer); streamTimer = null; }
    }, 45);
  }

  /* tiny keyword matcher for typed questions */
  function match(text) {
    var t = ' ' + text.toLowerCase() + ' ';
    var best = null, bestScore = 0;
    Object.keys(KB).forEach(function (id) {
      var score = 0;
      KB[id].keys.forEach(function (k) { if (t.indexOf(k) !== -1) score += k.length; });
      if (score > bestScore) { bestScore = score; best = KB[id]; }
    });
    return best || FALLBACK;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = '';
    answer(text, match(text));
  });

  addMsg("Hi, I'm v-mini. Pick a question or type your own.", 'bot');
  showChips(START);

  function toggleChat() {
    chatOpen = !chatOpen;
    chat.hidden = !chatOpen;
    if (chatOpen && window.matchMedia('(hover: hover)').matches) input.focus();
    tip.hidden = chatOpen;
    botBtn.setAttribute('aria-label', chatOpen ? 'Close v-mini chat' : 'Open v-mini chat, ask me about V');
    placeBot();
  }
  botBtn.addEventListener('click', toggleChat);
  document.getElementById('chat-close').addEventListener('click', toggleChat);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && chatOpen) toggleChat(); });
})();
