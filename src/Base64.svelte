<script>
  import { encodeBase64, decodeBase64, bytesToBase64, parseBase64Input, wrapLines, sniffType, extFromMime, formatBytes } from './b64.js';
  import { copyText } from './copy.js';

  let mode = $state('text'); // text | file
  let copied = $state('');
  async function copy(key, v) {
    if (await copyText(v)) {
      copied = key;
      setTimeout(() => (copied = ''), 1200);
    }
  }

  // ---------- Teks ----------
  let input = $state('');
  let output = $state('');
  let urlSafe = $state(false);
  let error = $state('');

  function run(kind) {
    error = '';
    try {
      output = kind === 'encode' ? encodeBase64(input, urlSafe) : decodeBase64(input);
    } catch {
      output = '';
      error = kind === 'decode' ? 'Input bukan Base64 yang valid (atau isinya bukan teks UTF-8; coba mode File).' : 'Gagal meng-encode input.';
    }
  }
  function swap() {
    [input, output] = [output, input];
    error = '';
  }

  // ---------- File -> Base64 ----------
  let encFile = $state(null);
  let encB64 = $state('');
  let encDataUri = $state(true);
  let encWrap = $state(false);
  let encUrlSafe = $state(false);
  let encDrag = $state(false);
  let encBusy = $state(false);
  let encBytes = $state.raw(null);

  async function loadFile(file) {
    if (!file) return;
    encBusy = true;
    encFile = file;
    encBytes = new Uint8Array(await file.arrayBuffer());
    encBusy = false;
  }
  const encResult = $derived.by(() => {
    if (!encBytes || !encFile) return '';
    let b = bytesToBase64(encBytes, encUrlSafe);
    if (encWrap) b = wrapLines(b);
    return encDataUri ? `data:${encFile.type || sniffType(encBytes)};base64,${encWrap ? '\n' : ''}${b}` : b;
  });
  const PREVIEW = 20000;
  const encTruncated = $derived(encResult.length > PREVIEW);
  const encPreview = $derived(encTruncated ? encResult.slice(0, PREVIEW) + `\n… (${(encResult.length - PREVIEW).toLocaleString()} karakter lagi, gunakan Copy/Download)` : encResult);

  function downloadBlob(data, name, type) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ---------- Base64 -> File ----------
  let decInput = $state('');
  let decName = $state('');
  const dec = $derived.by(() => {
    if (!decInput.trim()) return null;
    try {
      const { bytes, mime } = parseBase64Input(decInput);
      if (!bytes.length) return { error: 'Data kosong.' };
      const type = mime && mime !== 'application/octet-stream' ? mime : sniffType(bytes);
      return { bytes, type, ext: extFromMime(type) };
    } catch {
      return { error: 'Bukan Base64 yang valid.' };
    }
  });
  let previewUrl = $state('');
  $effect(() => {
    const d = dec;
    let url = '';
    if (d?.bytes && /^image\/(png|jpeg|gif|webp|bmp|x-icon|svg\+xml)$/.test(d.type)) url = URL.createObjectURL(new Blob([d.bytes], { type: d.type }));
    previewUrl = url;
    return () => url && URL.revokeObjectURL(url);
  });
  const decFileName = $derived(decName.trim() || `hasil.${dec?.ext ?? 'bin'}`);

  async function loadDecFile(e) {
    const f = e.currentTarget.files?.[0];
    if (f) decInput = await f.text();
    e.currentTarget.value = '';
  }
</script>

<div class="seg">
  <button class:on={mode === 'text'} onclick={() => (mode = 'text')}>Teks</button>
  <button class:on={mode === 'file'} onclick={() => (mode = 'file')}>File</button>
</div>

{#if mode === 'text'}
  <textarea bind:value={input} placeholder="Teks atau Base64" spellcheck="false"></textarea>
  <div class="bar">
    <button onclick={() => run('encode')}>Encode</button>
    <button onclick={() => run('decode')}>Decode</button>
    <label><input type="checkbox" bind:checked={urlSafe} /> URL-safe (base64url)</label>
    <button onclick={swap} disabled={!output}>Tukar input ⇄ output</button>
  </div>
  {#if error}<p class="error">{error}</p>{/if}
  <textarea readonly value={output} placeholder="Hasil" spellcheck="false"></textarea>
  <div class="bar"><button onclick={() => copy('t', output)} disabled={!output}>{copied === 't' ? 'Tersalin ✓' : 'Copy hasil'}</button></div>
{:else}
  <h3>File → Base64</h3>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="drop" class:over={encDrag} ondragover={(e) => { e.preventDefault(); encDrag = true; }} ondragleave={() => (encDrag = false)} ondrop={(e) => { e.preventDefault(); encDrag = false; loadFile(e.dataTransfer.files[0]); }}>
    <label>
      <input type="file" hidden onchange={(e) => { loadFile(e.currentTarget.files[0]); e.currentTarget.value = ''; }} />
      {#if encFile}<strong>{encFile.name}</strong> · {formatBytes(encFile.size)} · klik untuk ganti{:else}Drag & drop file apa saja, atau <u>pilih file</u>{/if}
    </label>
  </div>
  {#if encBusy}<p class="muted">Membaca file…</p>{/if}
  {#if encFile && encResult}
    <div class="bar">
      <label><input type="checkbox" bind:checked={encDataUri} /> Sertakan data URI</label>
      <label><input type="checkbox" bind:checked={encUrlSafe} /> URL-safe</label>
      <label><input type="checkbox" bind:checked={encWrap} /> Pecah per 76 karakter</label>
    </div>
    <textarea readonly disabled={encTruncated} value={encPreview} spellcheck="false"></textarea>
    {#if encTruncated}<p class="muted">Data terlalu panjang untuk ditampilkan penuh, ini hanya pratinjau. Gunakan tombol Copy atau Download di bawah.</p>{/if}
    <div class="bar">
      <button onclick={() => copy('e', encResult)}>{copied === 'e' ? 'Tersalin ✓' : 'Copy'}</button>
      <button onclick={() => downloadBlob(encResult, encFile.name + '.b64.txt', 'text/plain')}>Download .txt</button>
      <span class="muted">{encResult.length.toLocaleString()} karakter (≈{Math.round((encResult.length / encFile.size) * 100)}% dari ukuran asli)</span>
    </div>
  {/if}

  <h3>Base64 → File</h3>
  <textarea bind:value={decInput} placeholder="Tempel Base64 atau data URI (data:image/png;base64,…)" spellcheck="false"></textarea>
  <div class="bar">
    <label class="btn">Buka file .txt<input type="file" hidden onchange={loadDecFile} /></label>
  </div>
  {#if dec?.error}
    <p class="error">{dec.error}</p>
  {:else if dec}
    <div class="result">
      {#if previewUrl}<img src={previewUrl} alt="preview" />{/if}
      <div>
        <p>Terdeteksi: <strong>{dec.type}</strong> · {formatBytes(dec.bytes.length)}</p>
        <div class="bar">
          <input class="name" type="text" bind:value={decName} placeholder={`hasil.${dec.ext}`} />
          <button onclick={() => downloadBlob(dec.bytes, decFileName, dec.type)}>Download {decFileName}</button>
        </div>
        {#if dec.type === 'application/zip'}<p class="muted">Tipe ZIP juga dipakai oleh .docx / .xlsx / .pptx, ganti ekstensi sesuai kebutuhan.</p>{/if}
      </div>
    </div>
  {/if}
  <p class="muted">File diproses di browser Anda dan tidak diunggah ke mana pun.</p>
{/if}

<style>
  .seg { display: flex; margin-bottom: 12px; }
  .seg button { border-radius: 0; }
  .seg button:first-child { border-radius: 6px 0 0 6px; }
  .seg button:last-child { border-radius: 0 6px 6px 0; }
  .seg button.on { background: var(--accent); border-color: var(--accent); color: #fff; }
  .bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 12px 0; }
  .bar label { display: flex; gap: 6px; align-items: center; color: var(--muted); }
  .btn { font: inherit; background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 6px 12px; cursor: pointer; color: var(--fg) !important; }
  .error { color: var(--c-error); }
  .muted { color: var(--muted); font-size: 13px; }
  button:disabled { opacity: 0.5; cursor: not-allowed; }
  h3 { margin: 20px 0 8px; }
  .drop { border: 2px dashed var(--border); border-radius: 8px; padding: 28px; text-align: center; color: var(--muted); }
  .drop.over { border-color: var(--accent); background: var(--surface); }
  .drop label { cursor: pointer; display: block; }
  .result { display: flex; gap: 16px; flex-wrap: wrap; align-items: flex-start; margin-top: 8px; }
  .result img { max-width: 220px; max-height: 160px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); }
  .name { font: inherit; color: var(--fg); background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 6px 10px; width: 200px; }
</style>
