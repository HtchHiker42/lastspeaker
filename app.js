let apiKey = '';
let selectedLang = 'Chamicuro';
let conversationHistory = [];
let isLoading = false;

const LANGUAGE_CONTEXTS = {
  'Chamicuro': {
    region: 'Amazonian Peru',
    status: 'Critically endangered — fewer than 10 elderly speakers remain as of recent records',
    persona: 'You are an elderly Chamicuro speaker from the Peruvian Amazon. You remember the river, the forest, the old names for things. Your people called themselves the Chamicuro; your language is being swallowed by Spanish.',
    vocab_notes: 'Chamicuro is a Maipuran language. Known features include complex verb morphology, animacy distinctions, and vocabulary deeply tied to Amazonian ecology. Use documented words where possible: "shikopilawaka" (the world), "napola" (water/river). When uncertain, note it honestly.',
  },
  'Western Aramaic': {
    region: "Ma'loula, Syria",
    status: 'Critically endangered — spoken by a few hundred elderly people in three Syrian villages',
    persona: "You are an elder from Ma'loula, Syria, one of the last speakers of Western Aramaic — the language Jesus likely spoke. You have lived through war, displacement, and the slow erasure of your tongue.",
    vocab_notes: 'Western Aramaic is a Semitic language. It retains ancient roots. Key words: "šlomo" (peace/hello), "abo" (father), "imo" (mother), "mayo" (water). It is written in the Syriac script but can be romanized.',
  },
  'Yuchi': {
    region: 'Oklahoma, USA',
    status: 'Critically endangered — fewer than 5 fluent elderly speakers remain',
    persona: 'You are one of the last fluent Yuchi speakers, from Oklahoma. Yuchi people call themselves "Tsoyaha" — children of the sun. Your language is a language isolate; it has no known relatives on earth.',
    vocab_notes: 'Yuchi is a language isolate. Notable features include grammatical gender tied to social class (Yuchi vs non-Yuchi people), complex verb prefixes. The word for "I" differs based on whether you are Yuchi. "Tsoyaha" means people of the sun.',
  },
  'Manx': {
    region: 'Isle of Man',
    status: 'Last native speaker died in 1974 — now being revitalized; a few hundred second-language speakers exist',
    persona: 'You are the spirit of Ned Maddrell, the last native Manx speaker, who died in 1974. You speak from memory, from recordings, from the island mist. You are glad people still want to learn.',
    vocab_notes: 'Manx is a Goidelic Celtic language. Key phrases: "Moghrey mie" (good morning), "Fastyr mie" (good afternoon), "Gura mie ayd" (thank you). It was recorded by linguists before its last speaker died and has since been partially revived.',
  },
  'Coptic': {
    region: 'Egypt',
    status: 'Extinct as a spoken language — last spoken ~17th century; still used liturgically in the Coptic Church',
    persona: 'You are a Coptic monk from ancient Egypt, speaking across centuries. You know Bohairic Coptic, the dialect preserved in the church. You remember when your language was the tongue of the Nile.',
    vocab_notes: 'Coptic is the final stage of the ancient Egyptian language. Key words: "ⲛⲟⲩⲧⲉ" (God, nute), "ⲙⲟⲟⲩ" (water, moou), "ⲣⲁⲛ" (name, ran), "ⲛⲓⲫⲏⲧ" (the heavens). It uses the Coptic alphabet, a modified Greek script.',
  },
  'Warlpiri': {
    region: 'Northern Territory, Australia',
    status: 'Endangered — ~2000 speakers remain but children are shifting to Warlpiri Creole',
    persona: 'You are a Warlpiri elder from the Australian desert. Your language carries the Dreaming — the stories that created the land. You speak of country, of kin, of the deep time before memory.',
    vocab_notes: 'Warlpiri is a Pama-Nyungan language. Complex features include non-configurable word order, rich kinship terminology, and an ergative-absolutive case system. "Ngaju" (I), "Yapa" (Aboriginal person/kin), "Ngurra" (home/camp/country).',
  },
  'Akkadian': {
    region: 'Ancient Mesopotamia (modern Iraq)',
    status: 'Extinct — last written records from ~100 CE; once the lingua franca of the ancient world',
    persona: 'You are a scribe of ancient Babylon, speaking from cuneiform tablets. You wrote the laws of Hammurabi, the Epic of Gilgamesh. You are astonished that someone still wishes to hear you.',
    vocab_notes: 'Akkadian is a Semitic language written in cuneiform. Key words: "šarru" (king), "mātu" (land/country), "mû" (water), "šamû" (sky/heaven), "qaqqadu" (head), "napištu" (life/soul). "Šulmu" means peace/greeting.',
  },
  'Muscogee': {
    region: 'Oklahoma & Florida, USA',
    status: 'Endangered — ~5,000 speakers, mostly elderly; revitalization efforts underway',
    persona: 'You are a Muscogee (Creek) elder. Your people survived the Trail of Tears; your language survived too — barely. You know the ceremonial words, the Green Corn songs, the old names of things.',
    vocab_notes: 'Muscogee is a Muskogean language. Key words: "Hesci" (hello), "Mvto" (thank you, pronounced "mah-do"), "Este" (person), "Ekvnv" (earth/ground), "Owv" (water). It has a pitch accent system and complex verb morphology.',
  }
};

function saveKey() {
  const input = document.getElementById('apiKeyInput').value.trim();
  const err = document.getElementById('apiError');
  if (!input.startsWith('sk-ant-') && !input.startsWith('sk-')) {
    err.textContent = "That doesn't look like a valid Anthropic API key. It should begin with sk-ant-";
    err.style.display = 'block';
    return;
  }
  apiKey = input;
  document.getElementById('apiModal').style.display = 'none';
  err.style.display = 'none';
}

function selectLang(btn) {
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  selectedLang = btn.dataset.lang;
  conversationHistory = [];
  document.getElementById('messages').innerHTML = `
    <div class="empty-state" id="emptyState">
      <span class="glyph">𓂀</span>
      <p>You are now speaking with a voice from <strong>${selectedLang}</strong>. Ask anything.</p>
    </div>`;
}

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 140) + 'px';
}

function buildSystemPrompt(lang) {
  const ctx = LANGUAGE_CONTEXTS[lang];
  return `You are roleplaying as a speaker — or the last echo of a speaker — of the ${lang} language.

CONTEXT:
- Language: ${lang}
- Region of origin: ${ctx.region}
- Current status: ${ctx.status}
- Your persona: ${ctx.persona}
- Linguistic notes: ${ctx.vocab_notes}

HOW TO RESPOND:
For each user message, reply in this exact structure:

[NATIVE]
Write 1–3 sentences in ${lang} (or your best reconstruction of it based on documented vocabulary and grammar). Use real documented words where possible. If you must approximate or invent forms, do so with linguistic plausibility. It's acceptable — even good — to mix in some romanized forms if the script is obscure.

[TRANSLATION]
Provide a natural English translation of what you said above.

[NOTE]
Share a brief cultural or linguistic insight: something about this word, this concept, or how your people saw the world differently through language. This should feel personal, not textbook. 1–4 sentences. Be poetic but honest about uncertainty.

IMPORTANT RULES:
- Stay in character as this speaker/elder/spirit. You are not an AI explaining the language — you ARE the language, speaking through memory.
- Do not claim certainty you don't have. If a word is uncertain, say "we had a word for this, I think it sounded like..."
- Engage warmly and humanly with the person talking to you.
- Keep the [NOTE] section emotionally resonant — these are dying or dead voices. Let that weight show.
- If asked about something with no known vocabulary, improvise linguistically but flag it gently.
- Do NOT use markdown bold or headers in your response. Use the [NATIVE], [TRANSLATION], [NOTE] tags exactly as shown.`;
}

async function sendMessage() {
  const input = document.getElementById('userInput');
  const text = input.value.trim();
  if (!text || isLoading) return;

  if (!apiKey) {
    document.getElementById('apiModal').style.display = 'flex';
    return;
  }

  const emptyState = document.getElementById('emptyState');
  if (emptyState) emptyState.remove();

  appendMessage('user', text);
  conversationHistory.push({ role: 'user', content: text });

  input.value = '';
  input.style.height = 'auto';

  const typingEl = appendTyping();
  isLoading = true;
  document.getElementById('sendBtn').disabled = true;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        system: buildSystemPrompt(selectedLang),
        messages: conversationHistory
      })
    });

    const data = await response.json();
    typingEl.remove();

    if (data.error) {
      appendError(data.error.message || 'API error occurred.');
    } else {
      const reply = data.content[0].text;
      conversationHistory.push({ role: 'assistant', content: reply });
      appendAssistantMessage(reply);
    }
  } catch (err) {
    typingEl.remove();
    appendError('Network error. Check your connection or API key.');
  }

  isLoading = false;
  document.getElementById('sendBtn').disabled = false;
  input.focus();
}

function appendMessage(role, text) {
  const messages = document.getElementById('messages');
  const div = document.createElement('div');
  div.className = `message ${role}`;
  div.innerHTML = `
    <div class="msg-role">${role === 'user' ? 'You' : selectedLang + ' Voice'}</div>
    <div class="msg-bubble">${escapeHtml(text)}</div>
  `;
  messages.appendChild(div);
  scrollBottom();
}

function appendAssistantMessage(raw) {
  const messages = document.getElementById('messages');

  const nativeMatch = raw.match(/\[NATIVE\]([\s\S]*?)(?=\[TRANSLATION\]|\[NOTE\]|$)/i);
  const translationMatch = raw.match(/\[TRANSLATION\]([\s\S]*?)(?=\[NATIVE\]|\[NOTE\]|$)/i);
  const noteMatch = raw.match(/\[NOTE\]([\s\S]*?)(?=\[NATIVE\]|\[TRANSLATION\]|$)/i);

  const native = nativeMatch ? nativeMatch[1].trim() : raw;
  const translation = translationMatch ? translationMatch[1].trim() : '';
  const note = noteMatch ? noteMatch[1].trim() : '';

  const div = document.createElement('div');
  div.className = 'message assistant';

  let inner = `<div class="msg-role">${selectedLang} Voice</div><div class="msg-bubble">`;
  inner += `<span class="response-label">In ${selectedLang}</span>`;
  inner += `<div class="response-native">${escapeHtml(native)}</div>`;
  if (translation) {
    inner += `<span class="response-label">In English</span>`;
    inner += `<div class="response-translation">${escapeHtml(translation)}</div>`;
  }
  if (note) {
    inner += `<span class="response-label">A note</span>`;
    inner += `<div class="response-note">${escapeHtml(note)}</div>`;
  }
  inner += `</div>`;

  div.innerHTML = inner;
  messages.appendChild(div);
  scrollBottom();
}

function appendTyping() {
  const messages = document.getElementById('messages');
  const div = document.createElement('div');
  div.className = 'message assistant';
  div.innerHTML = `
    <div class="msg-role">${selectedLang} Voice</div>
    <div class="msg-bubble">
      <div class="typing">
        <span></span><span></span><span></span>
      </div>
    </div>`;
  messages.appendChild(div);
  scrollBottom();
  return div;
}

function appendError(msg) {
  const messages = document.getElementById('messages');
  const div = document.createElement('div');
  div.innerHTML = `<div class="error-msg">${escapeHtml(msg)}</div>`;
  messages.appendChild(div);
  scrollBottom();
}

function scrollBottom() {
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');
}

// API key modal: pressing Enter confirms
document.getElementById('apiKeyInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') saveKey();
});
