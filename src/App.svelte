<script>
  import Jwt from './Jwt.svelte';
  import Base64 from './Base64.svelte';
  import UrlCodec from './UrlCodec.svelte';

  const PORTAL_URL = 'https://howenantonio.github.io/Toolbox/';
  const tabs = [
    { id: 'jwt', name: 'JWT', component: Jwt },
    { id: 'base64', name: 'Base64', component: Base64 },
    { id: 'url', name: 'URL', component: UrlCodec },
  ];
  let active = $state(location.hash.slice(1) || 'jwt');
  $effect(() => {
    history.replaceState(null, '', '#' + active);
  });
  const Current = $derived((tabs.find((t) => t.id === active) ?? tabs[0]).component);
</script>

<header>
  <a class="portal" href={PORTAL_URL}>← Semua tools</a>
  <span class="brand">Decoder</span>
</header>

<main>
  <div class="tabs" role="tablist">
    {#each tabs as t}
      <button role="tab" class:on={t.id === active} onclick={() => (active = t.id)}>{t.name}</button>
    {/each}
  </div>
  <Current />
</main>

<style>
  .tabs { display: flex; gap: 8px; margin-bottom: 16px; }
  .tabs button.on { background: var(--accent); border-color: var(--accent); color: #fff; }
</style>
