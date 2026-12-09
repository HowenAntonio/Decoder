# Decoder

Decode/encode JWT, Base64, dan URL. Berjalan 100% di browser (tanpa backend).
Bagian dari [Toolbox](https://howenantonio.github.io/Toolbox/).

Stack: Vite + Svelte 5.

## Fitur

- **JWT**: baca header dan payload, tampilkan exp/iat/nbf sebagai tanggal beserta statusnya. Signature tidak diverifikasi.
- **Base64**: encode/decode aman untuk Unicode, mendukung base64url.
- **URL**: encodeURIComponent/encodeURI dan decode-nya, plus tabel query parameter.

## Development

```bash
npm install
npm run dev
npm run build
```

## Deploy

Push ke `main` -> GitHub Actions build dan deploy ke GitHub Pages.
