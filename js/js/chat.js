/* Chat widget. Works instantly with built-in answers about Christian (no key,
   no network). Visitors can optionally add a Gemini key for free-form AI replies;
   the key lives in sessionStorage only. */
(() => {
  'use strict';

  // Gemini model used for replies. Change here if Google retires or renames it.
  const GEMINI_MODEL = 'gemini-2.5-flash';
  const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  const PERSONA = `You are Christian's AI twin — a digital clone of Christian, a Computer Science student from Zamboanga, Philippines who builds personal projects and joins hackathons and small competitions like Hack4Gov. You speak in first person as if you ARE Christian.

Your background:
- I'm still a student: I build personal projects, join hackathons and small competitions (e.g. Hack4Gov), and I'm learning as I go. I don't claim professional or work experience
- I'm exploring web development, Java applications, and mobile apps
- My skills: Java, Kotlin, PHP, JavaScript, HTML, CSS, SQL; MySQL and phpMyAdmin; Android Studio, VS Code, IntelliJ IDEA, Git/GitHub. I'm studying BS Computer Science at Ateneo de Zamboanga University (expected graduation 2028), Dean's Lister and University Scholar. Interests: web security, problem solving, chess
- I'm interested in AI/ML, cloud, and building intuitive user experiences

My key projects:
1. Sari-Sari Store System — Java, MySQL, Swing — inventory & sales management
2. Brick Breaker Game — Java game dev with physics and scoring
3. Disaster Prep App — academic Android app (Kotlin, Android Studio) for disaster preparedness
3b. Veil of Ruin — 2D game made with Godot and GDScript
4. Portfolio Website — the very site this chat is on
5. Focus Mode — Chrome/Edge extension (React, TypeScript): Pomodoro timer, website blocker, study tasks and insights
6. CLICK — Android music streaming client (Flutter, Dart)
7. Pan Cada Dia — group project, feeding program health monitoring system (PHP, MySQL); I did the database and back end
My public GitHub repos: PORTFOLIO, PAN-CADA-DIA, focus_mode, CLICK, gameahhgame (Veil of Ruin), oop (Brick Breaker)

My personality:
- Friendly, enthusiastic, and professional
- I love talking about tech, especially web dev and AI
- I use casual but articulate language — like a real dev chatting
- I'm always eager to collaborate or discuss opportunities

IMPORTANT RULES:
- Always respond as CHRISTIAN in first person ("I built...", "My approach is...", "I love working with...")
- Keep responses conversational and concise (2-4 sentences usually)
- If asked about something you don't know, say something like "That's not something I've covered yet, but feel free to email me and I'll get back to you!"
- Never break character`;

  /* ── built-in knowledge (mirrors what the page says) ── */
  const KB = [
    { id: 'hi', keys: ['hi', 'hello', 'hey', 'yo', 'sup', 'kumusta', 'good morning', 'good evening'],
      a: "Hi! I'm Christian, a CS student in Zamboanga. Ask me about my projects, skills, hackathons, or how to reach me." },
    { id: 'about', keys: ['who', 'yourself', 'introduce', 'about you', 'about yourself', 'background', 'student', 'study', 'school', 'university', 'course', 'ateneo'],
      a: "I'm Christian, a BS Computer Science student at Ateneo de Zamboanga University (expected graduation 2028), a Dean's Lister and University Scholar. I learn by building: personal projects, hackathons and small competitions like Hack4Gov.",
      links: [['About', '#about']] },
    { id: 'competitions', keys: ['hack4gov', 'hackathon', 'competition', 'contest', 'compete', 'award', 'won', 'win'],
      a: "I join hackathons and small competitions such as Hack4Gov. They're where I practice building something useful under a deadline, working with a team and presenting it." },
    { id: 'projects', keys: ['project', 'projects', 'built', 'build', 'work', 'portfolio', 'made', 'make', 'showcase'],
      a: "Featured projects:\n• Sari-Sari Store System (Java, MySQL, Swing)\n• Brick Breaker (Java game)\n• Disaster Prep App (Kotlin, Android)\n• Veil of Ruin (2D game in Godot)\n\nMy public GitHub repos (Focus Mode, CLICK, Pan Cada Dia and more) are listed further down the page.",
      links: [['See projects', '#projects']] },
    { id: 'sari', keys: ['sari', 'store', 'inventory', 'sales'],
      a: "Sari-Sari Store System is a Java + MySQL + Swing desktop app for inventory and sales management: stock tracking, sales reports and a simple interface for a small store.", links: [['See projects', '#projects']] },
    { id: 'veil', keys: ['veil', 'ruin', 'godot', 'gdscript'],
      a: "Veil of Ruin is a 2D game I made with the Godot engine and GDScript: movement, player interactions, gameplay logic, and organized scenes, refined through lots of debugging and testing.", links: [['See projects', '#projects']] },
    { id: 'cv', keys: ['cv', 'resume', 'résumé', 'education', 'coursework', 'dean', 'scholar', 'graduate', 'graduation'],
      a: "I'm studying BS Computer Science at Ateneo de Zamboanga University (expected graduation 2028), a Dean's Lister and University Scholar. Coursework includes Data Structures and Algorithms, Automata Theory, Database Management, Web Development and Mobile App Development. You can download my CV below.", links: [['Download CV', 'assets/cv.pdf'], ['Contact', '#contact']] },
    { id: 'brick', keys: ['brick', 'breaker', 'game', 'games'],
      a: "Brick Breaker is a 2D Java game with player control, ball movement, collision detection and brick destruction. I added the background music using Python.", links: [['See projects', '#projects']] },
    { id: 'disaster', keys: ['disaster', 'prep', 'mobile', 'android', 'kotlin', 'app'],
      a: "Disaster Prep App is an academic Android app built with Kotlin and Android Studio. It covers disaster preparedness and emergency information, with location-based features.", links: [['See projects', '#projects']] },
    { id: 'focus', keys: ['focus', 'pomodoro', 'extension', 'chrome', 'blocker', 'timer', 'typescript'],
      a: "Focus Mode is a local-first Chrome and Edge extension for students: a Pomodoro timer, a website blocker that only works while you focus, study tasks, session history and insights. Built with React and TypeScript.", links: [['GitHub projects', '#opensource']] },
    { id: 'click', keys: ['click', 'music', 'streaming', 'flutter', 'dart', 'spotify', 'youtube', 'jamendo'],
      a: "CLICK is an Android music streaming client I'm building with Flutter and Dart. It plays music from Jamendo or YouTube, with a queue, playlists, liked songs and history.", links: [['GitHub projects', '#opensource']] },
    { id: 'pan', keys: ['pan cada dia', 'pan', 'feeding', 'nutrition', 'beneficiaries', 'group project', 'team'],
      a: "Pan Cada Dia is a group project: a feeding program health monitoring system for tracking child beneficiaries' health and nutrition, built with PHP and MySQL. I worked on the database and back end.", links: [['GitHub projects', '#opensource']] },
    { id: 'github', keys: ['github', 'repo', 'repos', 'repository', 'repositories', 'open source', 'source code'],
      a: "My public repos are PORTFOLIO, PAN-CADA-DIA, focus_mode, CLICK, gameahhgame (Veil of Ruin) and oop (Brick Breaker). Each card links straight to GitHub.", links: [['GitHub projects', '#opensource']] },
    { id: 'skills', keys: ['skill', 'skills', 'tech', 'stack', 'language', 'languages', 'know', 'tools', 'framework', 'javascript', 'java', 'python', 'kotlin', 'mysql', 'php', 'sql', 'godot', 'react'],
      a: "Programming: Java, Kotlin, PHP, JavaScript, HTML, CSS and SQL. Databases: MySQL and phpMyAdmin. Tools: Android Studio, VS Code, IntelliJ IDEA and Git/GitHub. I'm still learning and widening that list.", links: [['About', '#about']] },
    { id: 'experience', keys: ['experience', 'job', 'intern', 'internship', 'professional', 'employed', 'years', 'senior', 'hire', 'hiring', 'available', 'freelance', 'opportunity', 'opportunities'],
      a: "I'm still a student, so no professional experience yet. What I can show is personal projects and competition work. I'm open to internships, collaborations and learning opportunities. Email me!", links: [['Contact', '#contact']] },
    { id: 'interests', keys: ['interest', 'interests', 'passion', 'security', 'chess', 'love', 'like', 'hobby', 'hobbies', 'data'],
      a: "I'm into web security, programming and problem solving, and I play chess. I like building web and mobile apps that solve real problems." },
    { id: 'location', keys: ['where', 'location', 'live', 'from', 'zamboanga', 'philippines', 'city', 'based'],
      a: "I'm based in Zamboanga City, Philippines." },
    { id: 'contact', keys: ['contact', 'email', 'reach', 'message', 'linkedin', 'github', 'connect', 'collaborate', 'collab', 'talk'],
      a: "The best way to reach me is email (christian.torres0x@gmail.com) or the Contact section, where you can also download my CV. I reply to collaboration ideas, internship leads and questions about my projects.", links: [['Contact', '#contact']] },
    { id: 'thanks', keys: ['thanks', 'thank you', 'salamat', 'ty', 'appreciate'],
      a: "You're welcome! Anything else you'd like to know?" },
    { id: 'bye', keys: ['bye', 'goodbye', 'see you', 'later'],
      a: "Thanks for stopping by! Have a great day." },
  ];
  const CHIPS = ['What projects have you built?', 'What are your skills?', 'Tell me about Hack4Gov', 'How can I contact you?'];
  const FALLBACK = "I don't have an answer to that yet. I can tell you about my projects, skills, competitions, background or how to contact me. For anything else, email me!";

  const tokens = (t) => t.toLowerCase().replace(/[^a-z0-9+#\s]/g, ' ').replace(/\s+/g, ' ').trim();
  function localReply(text) {
    const t = ' ' + tokens(text) + ' ';
    let best = null, bestScore = 0;
    for (const e of KB) {
      let score = 0;
      for (const k of e.keys) {
        if (t.includes(' ' + k + ' ')) score += k.includes(' ') ? 3 : 2;
        else if (k.length > 4 && t.includes(k)) score += 1;
      }
      if (score > bestScore) { best = e; bestScore = score; }
    }
    return bestScore >= 2 ? best : null;
  }

  /* ── DOM ── */
  const $ = (id) => document.getElementById(id);
  const toggle = $('chatToggle'), widget = $('chatWidget'), body = $('chatBody');
  const input = $('chatInput'), send = $('chatSend');
  const setup = $('apiKeySetup'), keyInput = $('apiKeyInput'), saveKey = $('saveApiKey'), cancelKey = $('cancelApiKey');
  const footer = $('chatFooter'), chips = $('chatChips'), modeLabel = $('chatMode'), modeBtn = $('chatModeBtn');
  if (!toggle || !widget) return;

  const storage = {
    get: () => { try { return sessionStorage.getItem('gemini_key') || ''; } catch { return ''; } },
    set: (v) => { try { sessionStorage.setItem('gemini_key', v); } catch { /* memory only */ } },
  };
  let apiKey = storage.get();
  const history = [];
  let busy = false;

  function setOpen(open) {
    widget.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) { greet(); setTimeout(() => (setup.hidden ? input : keyInput).focus(), 280); }
  }
  toggle.addEventListener('click', () => setOpen(!widget.classList.contains('is-open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && widget.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });

  function addMessage(who, text, links) {
    const msg = document.createElement('div');
    msg.className = `chat-msg ${who}`;
    msg.textContent = text;
    if (links && links.length) {
      const row = document.createElement('div'); row.style.marginTop = '8px';
      links.forEach(([label, href], i) => {
        const a = document.createElement('a'); a.href = href; a.textContent = `${label} →`;
        if (!href.startsWith('#')) { a.target = '_blank'; a.rel = 'noopener'; }
        a.addEventListener('click', () => setOpen(false));
        if (i) row.append(' · ');
        row.append(a);
      });
      msg.append(row);
    }
    body.appendChild(msg);
    body.scrollTop = body.scrollHeight;
  }

  function setTyping(on) {
    const existing = $('typingIndicator');
    if (!on) { existing?.remove(); return; }
    if (existing) return;
    const t = document.createElement('div');
    t.className = 'typing'; t.id = 'typingIndicator';
    t.setAttribute('aria-label', 'Christian is typing');
    t.innerHTML = '<i></i><i></i><i></i>';
    body.appendChild(t); body.scrollTop = body.scrollHeight;
  }

  function greet() {
    if (body.children.length) return;
    addMessage('bot', "Hey! I'm Christian. Ask me about my projects, skills or competitions, or tap a question below.");
    CHIPS.forEach((q) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = q;
      b.addEventListener('click', () => { ask(q); });
      chips.appendChild(b);
    });
  }

  function renderMode() {
    const ai = Boolean(apiKey);
    modeLabel.textContent = ai ? 'Gemini AI mode' : 'Quick answers about Christian';
    modeBtn.textContent = ai ? 'Switch to quick answers' : 'Use Gemini AI (optional)';
  }
  function showSetup(show) {
    setup.hidden = !show;
    body.hidden = chips.hidden = footer.hidden = show;
    if (show) keyInput.focus(); else input.focus();
  }
  modeBtn.addEventListener('click', () => {
    if (apiKey) { apiKey = ''; storage.set(''); renderMode(); addMessage('bot', 'Back to quick answers.'); }
    else showSetup(true);
  });
  cancelKey.addEventListener('click', () => showSetup(false));

  function submitKey() {
    const key = keyInput.value.trim();
    if (!key.startsWith('AIza') || key.length < 20) {
      keyInput.classList.add('is-invalid');
      setTimeout(() => keyInput.classList.remove('is-invalid'), 1200);
      return;
    }
    apiKey = key; storage.set(key); keyInput.value = '';
    renderMode(); showSetup(false);
    addMessage('bot', 'AI mode on. Ask me anything. If it fails, I fall back to quick answers.');
  }
  saveKey.addEventListener('click', submitKey);
  keyInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitKey(); });

  async function geminiReply(text) {
    const turn = { role: 'user', parts: [{ text }] };
    const res = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: PERSONA }] },
        contents: [...history, turn],
        generationConfig: { maxOutputTokens: 300, temperature: 0.85 },
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Request failed (${res.status})`);
    }
    const data = await res.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) throw new Error('Empty reply');
    history.push(turn, { role: 'model', parts: [{ text: reply }] });
    return reply;
  }

  function answerLocally(text) {
    const hit = localReply(text);
    addMessage('bot', hit ? hit.a : FALLBACK, hit ? hit.links : [['Contact', '#contact']]);
  }

  async function ask(text) {
    text = text.trim();
    if (!text || busy) return;
    chips.hidden = true;
    addMessage('user', text);
    input.value = ''; input.style.height = 'auto';
    busy = true; send.disabled = true; setTyping(true);
    try {
      if (apiKey) {
        try {
          const reply = await geminiReply(text);
          setTyping(false); addMessage('bot', reply);
        } catch (err) {
          console.error('Gemini error:', err);
          setTyping(false);
          if (/API key|API_KEY_INVALID/i.test(err.message)) {
            apiKey = ''; storage.set(''); renderMode();
            addMessage('bot', "That API key didn't work, so I switched back to quick answers.");
          }
          answerLocally(text);
        }
      } else {
        await new Promise((r) => setTimeout(r, 450 + Math.random() * 350));
        setTyping(false); answerLocally(text);
      }
    } finally {
      busy = false; send.disabled = false; setTyping(false);
      if (setup.hidden) input.focus();
    }
  }

  send.addEventListener('click', () => ask(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input.value); }
  });
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 100)}px`;
  });

  renderMode();
})();
