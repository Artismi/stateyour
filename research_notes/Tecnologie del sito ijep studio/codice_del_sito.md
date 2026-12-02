# Tecnologie del sito iJEP Studio: analisi forense del codice (2 dicembre 2026)

Metodo: curl su HTML e header di `/`, `/services`, `/about`, `/contact`, `/downloads`, `/work`, `robots.txt`, `sitemap.xml` e `humans.txt`. Poi Playwright con Chromium (1440×900, deviceScaleFactor 1, più una vista mobile 390×844) per registrare le richieste di rete, la console, `performance.getEntries()`, le chiamate a `getContext` (intercettate con un init script), i Worker e le variabili globali. Ogni voce porta un'etichetta: **[V]** = verificato nel codice, negli header o nelle risorse; **[I]** = inferito. L'analisi è stata chiusa in anticipo su richiesta del coordinatore (pochi token): niente lettura approfondita dei bundle Squarespace.

## Pagine e risorse

### Takeaway
È un sito **Squarespace 7.1** standard, senza WebGL, 3D, video in riproduzione né shader. Le risorse sono i bundle della piattaforma, tre CSS di sito, i font e immagini JPG servite come WebP dal CDN di Squarespace. Il contenuto vero è HTML/CSS scritto a mano dentro i "Code block".

### Cited Findings
- [V] Tutte le risposte hanno `server: Squarespace`. L'HTML contiene i commenti `<!-- This is Squarespace. --><!-- sapphire-calliope-zzgs -->`. `Static.SQUARESPACE_CONTEXT` riporta `templateId: "5c5a519771c10ba3470d8101"`, `templateVersion: "7.1"`, website id `68fb9f1a50eda73e8e1fe6cd` e internalUrl `sapphire-calliope-zzgs.squarespace.com` — [Home](https://www.ijepstudio.com/)
- [V] La sitemap elenca `/home`, `/contact`, `/work`, `/services`, `/about` e `/downloads` (lastmod fino al 2026-10-16). **`/work` risponde 404**, sia con curl sia nel browser. È elencata nella sitemap ma la home non la linka — [sitemap.xml](https://www.ijepstudio.com/sitemap.xml), [/work](https://www.ijepstudio.com/work)
- [V] Home: 54 richieste. Sono 20 script da `assets.squarespace.com`, cioè polyfiller `@sqs/polyfiller/1.7.7/modern.js`, `common-vendors`, `common` (~257 KB), `performance`, `user-account-core`, `cldr-resource-pack`, `extract-css-moment-js-vendor` e chunk numerati caricati in modo asincrono come `3141-…`, `12347-…`, `async-commerce-cart-utils`, `async-reserved-cart-bootstrap`. A questi si aggiungono il `site-bundle.4c177f….js` del template (~39 KB), `floating-cart.js` e `website.components.code.visitor.js` da `definitions.sqspcdn.com`. I CSS sono `site.css` (~113 KB), `static.css` (~42 KB) e `custom.css` (2,8 KB compressi) — [Home](https://www.ijepstudio.com/)
- [V] Immagini: 17 richieste a `images.squarespace-cdn.com`, con parametro `?format=1000w|1500w` e `content-type: image/webp` (conversione automatica del CDN). I nomi file sono illustrazioni scientifiche numerate (`ijep_01_atp-synthase.jpg` … `ijep_14b_inside-a-bacterium-labelled.jpg`). Hanno `loading="lazy"` e testi `alt` descrittivi. Lo sfondo dell'hero è `ijep2.jpg` (originale 7680×4320, varianti da 100w a 2500w) con overlay a opacità 0.64. Il logo e l'og:image è un PNG chiamato "ChatGPT Image Oct 24, 2025" (1024×1024) — [Home](https://www.ijepstudio.com/)
- [V] Nessun canvas WebGL. Le uniche chiamate `getContext` registrate sono due `'2d'` per pagina, senza alcun `<canvas>` nel DOM; `window.__workers` è vuoto e non ci sono richieste glTF/GLB, Draco, KTX2, JSON di scene o shader. La classe `webgl` sull'`<html>` è solo un test di Modernizr — [Home](https://www.ijepstudio.com/)
- [V] Video: il contesto della prima sezione contiene un video nativo Squarespace (`spike_sugar_coating_iphone_1170x2532.mp4`, varianti `1080:2338,360:780`). Però `backgroundMode` è `"image"`, e Playwright non trova alcun `<video>` né richieste mp4, nemmeno su mobile — [Home](https://www.ijepstudio.com/)
- [V] `/downloads` carica quattro anteprime JPG tramite redirect 302 da `/s/…-preview.jpg` (lo spazio file di Squarespace) verso `static1.squarespace.com/static/…/t/…` — [Downloads](https://www.ijepstudio.com/downloads)
- [V] Console: solo avvisi `yui: NOT loaded: squarespace-…`, cioè rumore della piattaforma. Su `/contact` compaiono reCAPTCHA Enterprise (`google.com/recaptcha/enterprise.js`) e un ping a `clanker-events.squarespace.com` — [Contact](https://www.ijepstudio.com/contact)
- [V] Tempi misurati dal container attraverso il proxy, quindi solo indicativi: FCP tra ~0,7 e 1,1 s, load tra ~1,7 e 3,1 s — [Home](https://www.ijepstudio.com/)

### Inferences
- [I] Le due chiamate `getContext('2d')` vengono quasi certamente dai test `canvas`/`canvastext` di Modernizr (classi presenti sull'`<html>`), non da grafica reale.
- [I] Il video mp4 resta nei dati della sezione ma non viene mostrato: forse è un residuo di una versione precedente dello sfondo.

### Gaps
- I chunk JS di Squarespace non sono stati letti riga per riga (chiusura anticipata). Non sono state fatte schermate pagina per pagina oltre a quelle salvate nello scratchpad.

## Framework e librerie

### Takeaway
Lo stack è interamente quello proprietario di Squarespace: YUI 3.17.2, Modernizr, bundle webpack/rspack, componenti "website.components". Non ci sono React, three.js, GSAP, Lenis o altre librerie di animazione/3D.

### Cited Findings
- [V] Globali presenti: `Y` e `YUI` (versione `3.17.2`), `Squarespace` (metodi come `initializeLayoutBlocks` e `initializeVideoBlock`), `Static`, `SQUARESPACE_ROLLUPS`, `Modernizr`, `ImageLoader`, `JSTween`, `webpackChunk_sqs_polyfiller`, `rspackChunkextract_css`, `webpackChunknew_bedford_framework`, `websiteComponents`, `SQUARESPACE_VISITOR_SENTRY` — [Home](https://www.ijepstudio.com/)
- [V] Assenti: `THREE`, `gsap`, `Lenis`/`lenis`, `React`, `jQuery`. Mancano anche `__NEXT_DATA__` e altri marker di Nuxt, Astro o SvelteKit — [Home](https://www.ijepstudio.com/)
- [V] I blocchi del contenuto sono `data-block-type="1337"` con `data-definition-name="website.components.code"`, cioè Code block. Ce ne sono 3 in home e 1–3 nelle altre pagine. Il layout è Fluid Engine (griglia CSS a 24 colonne generata, classi `fe-…`) — [Home](https://www.ijepstudio.com/)
- [V] `custom.css` dichiara di essere compilato con "Squarespace LESS Compiler (less.js language v1.3.3)" — [custom.css](https://static1.squarespace.com/static/custom-css/68fb9f1a50eda73e8e1fe6cd/68fb9f1b50eda73e8e1fe6e6/10/custom.css)

### Inferences
- [I] Il sito usa Squarespace come contenitore e hosting. Il design sta in un mini design system a mano con prefisso `ij-` (variabili `--ij-bg:#1a120b`, `--ij-orange:#f28c28`, classi `.ij-card`, `.ij-gal` e `.ij-cta`), iniettato con Code block e Custom CSS. Per neutralizzare la griglia Fluid Engine il CSS usa `.page-section:has(.ij-page) .fluid-engine{display:block!important}` e nasconde gli altri blocchi della sezione.

### Gaps
- Non è stato verificato il nome del template 7.1 ("new_bedford_framework" è solo il nome del chunk webpack).

## Rendering ed effetti

### Takeaway
Non ci sono shader né rendering GPU. Gli unici effetti sono transizioni CSS e un piccolo script a mano per l'inclinazione 3D delle card al passaggio del puntatore.

### Cited Findings
- [V] Lo script inline `<!-- iJEP cursor effects: card tilt -->` esce subito se `matchMedia("(pointer: coarse)")` o `prefers-reduced-motion: reduce` sono attivi. Altrimenti, su `pointermove` (`{passive:true}`), applica a `a.ij-vid` la trasformazione `perspective(700px) rotateY(nx*10deg) rotateX(-ny*8deg)` e aggiorna le variabili `--sx`/`--sy`. Queste guidano uno strato `.ijfx-sheen` con `radial-gradient(260px at var(--sx) var(--sy), rgba(255,235,205,.2), transparent 60%)`. Allo stesso tempo, nell'HTML della home **non c'è alcun elemento `a.ij-vid`**, quindi l'effetto oggi non si applica a nulla — [Home](https://www.ijepstudio.com/)
- [V] La galleria `.ij-gal` ha uno zoom al passaggio del puntatore: `transform:scale(1.04)` più `filter:saturate(1.08)` con `cubic-bezier(.2,.7,.2,1)` in .6s, e un'ombra interna in `::after`. Sotto i 640px la riga verticale diventa un carosello orizzontale `scroll-snap-type:x mandatory` — [Home](https://www.ijepstudio.com/)
- [V] `document.getAnimations()` restituisce un elenco vuoto su tutte le pagine tranne `/contact`, dove compaiono solo gli spinner del form (`keyframes-bar` e `keyframes-check`) — [Contact](https://www.ijepstudio.com/contact)

### Inferences
- [I] Lo script del tilt è pensato per una griglia di card video (`.ij-vid__frame`, `.ij-play`, `.ij-vid__views`, definiti in custom.css), probabilmente quella della pagina `/work` oggi in 404.

### Gaps
- Nessuna. Non esistono shader, canvas o render loop da analizzare.

## Navigazione e scroll

### Takeaway
La navigazione è multipagina classica (caricamento completo a ogni pagina). Lo smooth scrolling è solo nativo CSS: non c'è scroll virtuale, né transizioni di pagina, né Worker.

### Cited Findings
- [V] Lo stile calcolato di `<html>` ha `scroll-behavior: smooth`. Non ci sono `.lenis`, `[data-scroll-container]` o Locomotive; ogni link interno (`/about`, `/services`, `/contact`, `/downloads`) è un `<a href>` normale — [Home](https://www.ijepstudio.com/)
- [V] Un'unica routine inline, `reserveSpaceForHeader.js`, scrive l'altezza dell'header nella variabile `--header-height`. Le animazioni di Squarespace sono configurate a `sectionAnimation: "none"`. L'ordine del menu è invertito via CSS (`order:4…1` sui primi quattro `nth-child`) — [Home](https://www.ijepstudio.com/)
- [V] Le immagini sotto la piega usano `loading="lazy"`, gli header `preconnect` puntano a `images.squarespace-cdn.com` e `file.squarespace-cdn.com`, e gli script hanno `defer` (feature flag `scripts_defer`) — [Home](https://www.ijepstudio.com/)

### Inferences
- [I] La fluidità dipende solo dal browser e dal caricamento lazy di Squarespace. Non c'è alcuna strategia di preload o loader con barra di avanzamento.

### Gaps
- Nessuna rilevante.

## Hosting e piattaforma

### Takeaway
L'hosting e il CMS sono Squarespace. Gli asset statici passano da Fastly (Varnish). Non sono stati trovati tag di analytics di terze parti, e i font sono IBM Plex Sans, Syne e IBM Plex Mono.

### Cited Findings
- [V] Header del documento: `server: Squarespace`, `strict-transport-security: max-age=15552000`, `x-frame-options: SAMEORIGIN`, `x-content-type-options: nosniff`, `x-contextid` e il cookie `crumb` (anti-CSRF). Il dominio nudo fa un 301 verso `https://www.ijepstudio.com/` — [Home](https://www.ijepstudio.com/)
- [V] Asset statici: `via: 1.1 varnish, 1.1 varnish`, `x-served-by: cache-dfw-…, cache-iad-…`, `x-cache: HIT/MISS`, `cache-control: public, max-age=94608000` (3 anni) — [custom.css](https://static1.squarespace.com/static/custom-css/68fb9f1a50eda73e8e1fe6cd/68fb9f1b50eda73e8e1fe6e6/10/custom.css)
- [V] Font: IBM Plex Sans (400/700, normale e corsivo), Syne 700 e Roboto (fallback per i simboli), tutti dalla libreria font di Squarespace (`file.squarespace-cdn.com/…/fonts/libraries/sqsp/…woff2`) con `font-display: swap`. IBM Plex Mono 400/500 arriva da Google Fonts tramite `@import` in custom.css (`display=swap`) — [Home](https://www.ijepstudio.com/)
- [V] Analytics: nessuna richiesta a Google Analytics/GTM, Meta Pixel, Plausible, Hotjar o Clarity (la parola "clarity" su /about è solo testo). L'unico tracciamento è quello interno di Squarespace (`/api/census/render-batch`). Il banner cookie è disattivato (`isCookieBannerEnabled:false`) — [Home](https://www.ijepstudio.com/)
- [V] Il form di contatto è un blocco Squarespace `website.components.form` protetto da reCAPTCHA Enterprise invisibile — [Contact](https://www.ijepstudio.com/contact)
- [V] Accessibilità: le immagini della galleria hanno `alt` descrittivi, c'è il rispetto di `prefers-reduced-motion` e `pointer:coarse` nello script custom e `lang="en-US"`. `meta description` è vuota su tutte le pagine — [Home](https://www.ijepstudio.com/)
- [V] I dati strutturati JSON-LD sono `WebSite` e `LocalBusiness`, con indirizzo vuoto. Il fuso orario del sito è `America/New_York` — [Home](https://www.ijepstudio.com/)

### Inferences
- [I] Lo studio usa il piano Squarespace senza codice server proprio. Il contenuto viene modificato dall'editor Squarespace incollando HTML nei Code block.

### Gaps
- Il piano Squarespace esatto non è verificabile.

## Indizi per altri ricercatori

### Takeaway
Non ci sono crediti ad agenzie o autori nel codice. Gli indizi utili sono l'account TikTok, i nomi dei file e il logo generato con ChatGPT.

### Cited Findings
- [V] Link social trovati: `tiktok.com/@ijep.studio`, su tutte le pagine — [Home](https://www.ijepstudio.com/)
- [V] `humans.txt` → 404. `robots.txt` è quello standard di Squarespace e blocca i crawler AI (GPTBot, ClaudeBot, CCBot e altri) — [robots.txt](https://www.ijepstudio.com/robots.txt)
- [V] Il logo e l'og:image si chiamano "ChatGPT Image Oct 24, 2025, 01_47_19 PM.png". Il sito è stato creato intorno al 24–26 ottobre 2025: il timestamp ObjectId `68fb9f1a…` corrisponde al 24/10/2025, e il video ha `addedOn` 1761516075126, cioè il 26/10/2025 — [Home](https://www.ijepstudio.com/)
- [V] I commenti HTML scritti dall'autore sono solo `<!-- iJEP cursor effects: card tilt -->`; gli altri sono commenti del template Squarespace — [Home](https://www.ijepstudio.com/)

### Inferences
- [I] I contenuti (illustrazioni molecolari e cellulari come ATP sintasi, acquaporina, ribosoma, motore flagellare di E. coli) suggeriscono uno studio di visualizzazione scientifica e biologia molecolare, con video verticali per TikTok, file 1170×2532.

### Gaps
- Nessun autore, agenzia o tool di produzione 3D è nominato nel codice pubblico.
