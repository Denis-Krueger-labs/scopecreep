# SCOPE CREEP v0.1

    npm ci
    npm run dev
    npm test
    npm run build   # static site in dist/

One JSON file per project. `projects/` ships to every visitor. `private/` is gitignored and never built, so back it up yourself.

    npm run sc -- help
    npm run sc -- new mothseal-v2 "MOTHSEAL v2" "What if..."
    npm run sc -- baseline mothseal-v2 "Sign documents" "Sign" "Verify"
    npm run sc -- creep mothseal-v2 "QR moth" "Looks cool"

Finished (`completed`) projects are not shown on the page. Optional fields: `estimate` (0-10, sets eye size and colour), `scopeNote`, `growth`, `link`.

After editing: `npm run dev` to preview, `npm run build` to publish.

Deploy: serve `dist/` from your TLS reverse proxy on scopecreep.mofbox.dev. No backend. It must sit at the root of the domain. `npm run build` also writes `dist/404.html`; in Caddy:

    root * /path/to/dist
    file_server
    handle_errors {
        rewrite * /404.html
        file_server
    }
