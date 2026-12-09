<script>
  import { decodeBase64 } from './b64.js';
  import { copyText } from './copy.js';

  let token = $state('');
  let copied = $state('');

  const parsed = $derived.by(() => {
    const t = token.trim().replace(/^Bearer\s+/i, '');
    if (!t) return null;
    const parts = t.split('.');
    if (parts.length !== 3) return { error: 'JWT harus terdiri dari 3 bagian yang dipisah titik (header.payload.signature).' };
    try {
      return {
        header: JSON.parse(decodeBase64(parts[0])),
        payload: JSON.parse(decodeBase64(parts[1])),
        signature: parts[2],
      };
    } catch (e) {
      return { error: 'Token tidak valid: ' + e.message };
    }
  });

  const claims = $derived.by(() => {
    if (!parsed?.payload) return [];
    const now = Date.now();
    return [
      ['exp', 'Kedaluwarsa'],
      ['iat', 'Diterbitkan'],
      ['nbf', 'Berlaku sejak'],
    ]
      .filter(([k]) => typeof parsed.payload[k] === 'number')
      .map(([k, label]) => {
        const ms = parsed.payload[k] * 1000;
        const d = new Date(ms);
        let status = '';
        if (k === 'exp') status = ms < now ? 'sudah kedaluwarsa' : 'masih berlaku';
        if (k === 'nbf') status = ms > now ? 'belum berlaku' : '';
        return { k, label, local: d.toLocaleString(), iso: d.toISOString(), status, bad: status === 'sudah kedaluwarsa' || status === 'belum berlaku' };
      });
  });

  async function copy(name, value) {
    if (await copyText(JSON.stringify(value, null, 2))) {
      copied = name;
      setTimeout(() => (copied = ''), 1200);
    }
  }
</script>

<textarea bind:value={token} placeholder="Tempel JWT di sini (boleh diawali 'Bearer ')" spellcheck="false"></textarea>

{#if parsed?.error}
  <p class="error">{parsed.error}</p>
{:else if parsed}
  {#if claims.length}
    <ul class="claims">
      {#each claims as c}
        <li>
          <strong>{c.label}</strong> ({c.k}): {c.local}
          <span class="muted">· {c.iso}</span>
          {#if c.status}<span class:bad={c.bad} class="status">{c.status}</span>{/if}
        </li>
      {/each}
    </ul>
  {/if}

  <div class="cols">
    <section>
      <div class="head"><h3>Header</h3><button onclick={() => copy('h', parsed.header)}>{copied === 'h' ? 'Tersalin ✓' : 'Copy'}</button></div>
      <pre>{JSON.stringify(parsed.header, null, 2)}</pre>
    </section>
    <section>
      <div class="head"><h3>Payload</h3><button onclick={() => copy('p', parsed.payload)}>{copied === 'p' ? 'Tersalin ✓' : 'Copy'}</button></div>
      <pre>{JSON.stringify(parsed.payload, null, 2)}</pre>
    </section>
  </div>
  <p class="muted">Signature tidak diverifikasi. Tool ini hanya membaca isi token, tanpa kunci rahasia.</p>
{/if}

<style>
  .error { color: var(--c-error); }
  .muted { color: var(--muted); font-size: 13px; }
  .claims { list-style: none; padding: 0; margin: 16px 0; display: grid; gap: 4px; }
  .status { margin-left: 8px; font-size: 12px; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--border); }
  .status.bad { color: var(--c-error); border-color: var(--c-error); }
  .cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }
  .head { display: flex; justify-content: space-between; align-items: center; }
  h3 { margin: 8px 0; }
  pre {
    margin: 0; padding: 12px; overflow: auto; background: var(--surface);
    border: 1px solid var(--border); border-radius: 6px; font: 13px/1.5 ui-monospace, Consolas, monospace;
  }
</style>
