# Spelregels voor Spotterr

Deze richtlijnen gelden blijvend voor elke wijziging in deze repository:

- **Branch & Pull Request:** werk altijd op een nieuwe feature-branch (bijv. `feat/...` of `fix/...`) en open een Pull Request naar `main`. Push nooit direct naar `main`.
- **Workflows:** raak geen `.github/workflows/`-bestanden aan.
- **Commitbericht en PR-beschrijving:**
  - Eerste regel van maximaal 65 tekens (zodat GitHub de PR-titel nooit met `...` afbreekt).
  - Gevolgd door precies één lege regel.
  - Gevolgd door een nette Nederlandse opsomming met bulletpoints van alle wijzigingen.
- **Strikte privacyregel:** plaats nooit persoonsnamen, e-mailadressen, echte IP-adressen, lokale gebruikerspaden, API-keys, `config_entry_id`'s of herleidbare privé-informatie in code, commentaar, `README.md`, `AGENTS.md` of commitberichten. Gebruik in documentatie uitsluitend generieke placeholders zoals `http://SEERR-IP:5055` en `JOUW_SEERR_API_KEY`.
- **Puur ES Module JavaScript:** schrijf standaard modern JavaScript (ES Module Web Component) zonder externe npm-dependencies en zonder build-stap.
- **Veilige DOM-opbouw:** bouw alle DOM-elementen veilig op (`createElement`, `textContent`) of pas strikte HTML-escaping toe voor alle data uit API-antwoorden. Gebruik nooit ongeschoonde `innerHTML`-injectie.
- **Geen "Alle seizoenen"-knop:** behoud voor series de nadruk op *Seizoen 1* en gericht losse seizoenen kiezen met verplichte inline bevestiging.
- **Aangekondigde seizoenen:** filter Specials (`seasonNumber === 0`) altijd weg en herken nog niet uitgebrachte seizoenen (`!airDate`, `episodeCount === 0`, of `airDate` na vandaag) als gedimde, niet-klikbare chips (`S{n} · {jaar}` / `S{n} · TBA`) die niet meetellen voor het dimmen van een serie.
- **Status 7 (`deleted`):** behandel status `7` (*deleted*) als niet op NAS aanwezig en dus gewoon weer aanvraagbaar (met hooguit een subtiele hint/tooltip *Eerder op NAS*).
- **Harde veiligheidsrem bij series:** verstuur bij `media_type === "tv"` nooit een `overseerr.request_media`-aanroep zonder een niet-lege `seasons`-array van positieve gehele getallen (`>= 1`). Gooi anders direct een fout vóór de WebSocket-aanroep.
- **Altijd `return_response: true`:** geef bij `overseerr.request_media` (en bij `overseerr.search_media` en `rest_command`) altijd `return_response: true` mee in de `hass.callWS`-aanroep.
