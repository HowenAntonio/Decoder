<script>
  import { copyText } from './copy.js';

  let input = $state('');
  let output = $state('');
  let full = $state(false); // false: komponen (encodeURIComponent), true: URL utuh (encodeURI)
  let error = $state('');
  let copied = $state(false);

  function run(mode) {
    error = '';
    try {
      output =
        mode === 'encode'
          ? (full ? encodeURI : encodeURIComponent)(input)
          : (full ? decodeURI : decodeURIComponent)(input);
    } catch {
      output = '';
      error = 'Input tidak valid (ada escape % yang rusak).';
    }
  }

  // Jika input berupa URL, tampilkan query parameter-nya
  const params = $derived.by(() => {
    try {
      const u = new URL(input.trim());
      return [...u.searchParams.entries()];
    } catch {
      return [];
    }
  });

  async function copy() {
    if (await copyText(output)) {
      copied = true;
      setTimeout(() => (copied = false), 1200);
    }
  }
</script>

<textarea bind:value={input} placeholder="Teks atau URL" spellcheck="false"></textarea>
<div class="bar">
  <button onclick={() => run('encode')}>Encode</button>
  <button onclick={() => run('decode')}>Decode</button>
  <label><input type="checkbox" bind:checked={full} /> Mode URL utuh (jangan escape : / ? & =)</label>
</div>

{#if error}<p class="error">{error}</p>{/if}

<textarea readonly value={output} placeholder="Hasil" spellcheck="false"></textarea>
<div class="bar"><button onclick={copy} disabled={!output}>{copied ? 'Tersalin ✓' : 'Copy hasil'}</button></div>

{#if params.length}
  <h3>Query parameter</h3>
  <table>
    <tbody>
      {#each params as [k, v]}
        <tr><th>{k}</th><td>{v}</td></tr>
      {/each}
    </tbody>
  </table>
{/if}

<style>
  .bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 12px 0; }
  label { display: flex; gap: 6px; align-items: center; color: var(--muted); }
  .error { color: var(--c-error); }
  button:disabled { opacity: 0.5; cursor: not-allowed; }
  table { border-collapse: collapse; width: 100%; font: 13px ui-monospace, Consolas, monospace; }
  th, td { text-align: left; padding: 4px 10px; border: 1px solid var(--border); word-break: break-all; }
  th { color: var(--c-key); width: 30%; }
</style>
