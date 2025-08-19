<script setup>
import { ref, onMounted } from "vue";

/* ---------- CONFIG ---------- */
const AVATAR_GLB = "https://models.readyplayer.me/68a214df4dd25e5878309864.glb"; // your .glb
const API_BASE   = "https://virtual-mum-backend-3.onrender.com";                  // your backend

/* ---------- CHAT STATE ---------- */
const messages   = ref([
  { role: "assistant", text: "Hi! I'm Virtual Mum. Ask me anything about Grade 9 English or study habits." },
]);
const input      = ref("");
const sending    = ref(false);

/* ---------- TTS (voice) ---------- */
// We'll lock to Samantha if present; otherwise fall back to an English voice.
const voices     = ref([]);
const speaking   = ref(false);
const autoSpeak  = ref(true);
const PREFERRED_VOICE = "Samantha"; // ✅ your requested female voice

function loadVoices() {
  try {
    voices.value = window.speechSynthesis?.getVoices?.() || [];
  } catch {}
}
onMounted(() => {
  loadVoices();
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
});

function speak(text) {
  try {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);

    // Try Samantha first
    let v = voices.value.find(v => v.name === PREFERRED_VOICE);
    // Fallback: any English voice, else first available
    if (!v) v = voices.value.find(v => /^en/i.test(v.lang)) || voices.value[0];

    if (v) {
      u.voice = v;
      u.lang  = v.lang;
    }
    u.rate  = 0.95;
    u.pitch = 1.05;
    u.onstart = () => (speaking.value = true);
    u.onend   = () => (speaking.value = false);

    window.speechSynthesis.speak(u);
  } catch (e) {
    console.error("TTS error", e);
  }
}

/* ---------- SEND MESSAGE ---------- */
async function send(e) {
  e?.preventDefault?.();
  const userText = input.value.trim();
  if (!userText || sending.value) return;

  messages.value.push({ role: "user", text: userText });
  input.value = "";
  sending.value = true;

  try {
    const res = await fetch(`${API_BASE}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userText, history: [] }),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`HTTP ${res.status} — ${txt.slice(0, 300)}`);
    }

    const data = await res.json();
    const reply = data?.reply ?? "(No reply field returned by server)";
    messages.value.push({ role: "assistant", text: reply });

    if (autoSpeak.value) speak(reply);
  } catch (err) {
    console.error("Fetch failed:", err);
    messages.value.push({
      role: "assistant",
      text: `I couldn't reach the server. ${err?.message ?? ""}`,
    });
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <div style="padding:16px; font-family: system-ui, sans-serif; background:#f6f7fb; min-height:100vh;">
    <h1 style="margin:0 0 10px;">Virtual Mum — Avatar + Chat (Samantha voice)</h1>

    <!-- Voice controls (simple) -->
    <div style="display:flex; gap:10px; align-items:center; margin:0 0 12px;">
      <label style="display:flex; gap:6px; align-items:center; background:#fff; border:1px solid #e5e7eb; border-radius:10px; padding:8px 10px;">
        <input type="checkbox" v-model="autoSpeak" />
        Speak replies automatically
      </label>
      <span style="color:#475569; font-size:14px;">{{ speaking ? "🔊 Speaking…" : "" }}</span>
    </div>

    <!-- AVATAR -->
    <model-viewer
      :src="AVATAR_GLB"
      alt="Virtual Mum Avatar"
      camera-controls
      auto-rotate
      shadow-intensity="1"
      style="width:100%; max-width:520px; height:300px; background:transparent; display:block; margin:0 auto 14px;"
    ></model-viewer>

    <!-- CHAT -->
    <div style="max-width:720px; margin:0 auto; background:#fff; border:1px solid #e5e7eb; border-radius:12px; display:flex; flex-direction:column; height:420px;">
      <div style="padding:10px 12px; border-bottom:1px solid #e5e7eb; background:#f8fafc; font-weight:600;">
        Live Chat
      </div>

      <div style="flex:1; overflow:auto; padding:12px; display:flex; flex-direction:column; gap:10px;" aria-live="polite">
        <div v-for="(m, i) in messages" :key="i"
             :style="m.role==='user'
               ? 'align-self:flex-end; background:#4f46e5; color:#fff;'
               : 'align-self:flex-start; background:#eef2f7; color:#111;'"
             style="padding:10px 12px; border-radius:14px; max-width:85%; box-shadow:0 2px 6px rgba(0,0,0,.05); white-space:pre-wrap;">
          {{ m.text }}
        </div>
      </div>

      <form @submit="send" style="display:flex; gap:8px; padding:10px; border-top:1px solid #e5e7eb;">
        <input
          v-model="input"
          placeholder="Type your question…"
          :disabled="sending"
          style="flex:1; padding:10px 12px; border:1px solid #cbd5e1; border-radius:10px;"
        />
        <button
          type="submit"
          :disabled="sending"
          style="padding:10px 14px; border:0; border-radius:10px; background:#4f46e5; color:#fff; cursor:pointer;"
        >
          {{ sending ? "Sending…" : "Send" }}
        </button>
      </form>
    </div>

    <p style="max-width:720px; margin:10px auto 0; color:#475569; font-size:14px;">
      Note: If your device doesn’t include the “Samantha” voice, the browser will fall back to another English voice.
    </p>
  </div>
</template>
