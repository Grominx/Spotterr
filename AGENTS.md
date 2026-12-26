# Spelregels voor Spotterr

Deze richtlijnen gelden blijvend voor elke wijziging in deze repository:

- **Branch & Pull Request:** werk altijd op een nieuwe feature-branch (bijv. `feat/...` of `fix/...`) en open een Pull Request naar `main`. Push nooit direct naar `main`.
- **Workflows:** raak geen `.github/workflows/`-bestanden aan.
- **Commitbericht en PR-beschrijving:**
  - Eerste regel van maximaal 65 tekens (zodat GitHub de PR-titel nooit met `...` afbreekt).
  - Gevolgd door precies één lege regel.
  - Gevolgd door een nette Nederlandse opsomming met bulletpoints van alle wijzigingen.
- **Geen gevoelige gegevens:** plaats nooit persoonlijke URL's, IP-adressen, API-keys of `config_entry_id`'s in code, voorbeelden of documentatie.
- **Puur ES Module JavaScript:** schrijf standaard modern JavaScript (ES Module Web Component) zonder externe npm-dependencies en zonder build-stap.
- **Veilige DOM-opbouw:** bouw alle DOM-elementen veilig op (`createElement`, `textContent`) of pas strikte HTML-escaping toe voor alle data uit API-antwoorden. Gebruik nooit ongeschoonde `innerHTML`-injectie.
- **Geen "Alle seizoenen"-knop:** behoud voor series de nadruk op *Seizoen 1* en gericht losse seizoenen kiezen met verplichte inline bevestiging.
- **Harde veiligheidsrem bij series:** verstuur bij `media_type === "tv"` nooit een `overseerr.request_media`-aanroep zonder een niet-lege `seasons`-array van positieve gehele getallen (`>= 1`). Gooi anders direct een fout vóór de WebSocket-aanroep.
