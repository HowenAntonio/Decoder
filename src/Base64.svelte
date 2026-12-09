<script>
  import { encodeBase64, decodeBase64 } from './b64.js';
  import { copyText } from './copy.js';

  let input = $state('');
  let output = $state('');
  let urlSafe = $state(false);
  let error = $state('');
  let copied = $state(false);

  function run(mode) {
    error = '';
    try {
      output = mode === 'encode' ? encodeBase64(input, urlSafe) : decodeBase64(input);
    } catch {
      output = '';
      error = mode === 'decode' ? 'Input bukan Base64 yang valid (atau bukan teks UTF-8).' : 'Gagal meng-encode input.';
    }
  }

  async function copy() {
    if (await copyText(output)) {
      copied = true;
      setTimeout(() => (copied = false), 1200);
    }
  }

  function swap() {
    [input, output] = [output, input];
    error = '';
  }
</script>

<textarea bind:value={input} placeholder="Teks atau Base64" spellcheck="false"></textarea>
<div class="bar">
  <button onclick={() => run('encode')}>Encode</button>
  <button onclick={() => run('decode')}>Decode</button>
  <label><input type="checkbox" bind:checked={urlSafe} /> URL-safe (base64url)</label>
  <button onclick={swap} disabled={!output}>Tukar input ⇄ output</button>
</div>

{#if error}<p class="error">{error}</p>{/if}

<textarea readonly value={output} placeholder="Hasil" spellcheck="false"></textarea>
<div class="bar"><button onclick={copy} disabled={!output}>{copied ? 'Tersalin ✓' : 'Copy hasil'}</button></div>

<style>
  .bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 12px 0; }
  label { display: flex; gap: 6px; align-items: center; color: var(--muted); }
  .error { color: var(--c-error); }
  button:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
