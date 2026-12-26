# Spotterr

Spotterr is een lichtgewicht, Nederlandstalige custom Lovelace-kaart (`custom:spotterr-card`) voor Home Assistant waarmee je films en series zoekt via de officiële Seerr-integratie, live download- en seizoensstatus bekijkt en gericht losse seizoenen aanvraagt.

## Wat doet Spotterr?

- **Zoeken & filteren:** zoek op titel (via Enter of de zoekknop) en filter direct op *Alles*, *Series* of *Films*.
- **Live download- en seizoensstatus (optioneel):** met een eenvoudig Home Assistant `rest_command` toont Spotterr per film de actuele status (*Gedownload*, *In behandeling*, *In afwachting*, *Niet gedownload*), speelduur en TMDB-score, en per serie klikbare seizoens-chips (`S1 ✓`, `S2`, `S3 ⏳`, `S4 ~`).
- **Focus op Seizoen 1:** vraag voor series direct *Seizoen 1* aan of selecteer gericht losse seizoenen (via seizoens-chips of handmatige invoer als fallback). Er is bewust geen knop voor *Alle seizoenen*.
- **Verplichte bevestiging:** elke aanvraag opent eerst een inline bevestigingsbalk met *Annuleren* en *Bevestigen*.
- **Uitklapbare omschrijving:** korte omschrijvingen van 2 regels zijn met *Meer* / *Minder* direct uit te klappen.
- **Tabblad Aanvragen:** bekijk lopende en afgeronde Seerr-aanvragen op een eigen tabblad met statusfilters (*Alles*, *In behandeling*, *In afwachting*, *Beschikbaar*) en verversknop.
- **Visuele rust & HA-thema:** volledig gedownloade zoekresultaten worden subtiel gedimd en de kaart volgt automatisch je lichte of donkere Home Assistant-thema via standaard HA CSS-variabelen.

## Vereisten

- Home Assistant met de officiële **Seerr**-integratie (`overseerr`) geconfigureerd en geladen.
- In Seerr moet **CSRF Protection** uitgeschakeld zijn, zodat aanvragen vanuit Home Assistant worden geaccepteerd.

## Installatie via Home Assistant Marketplace / HACS

1. Open **HACS** (of de **Home Assistant Marketplace**) in Home Assistant.
2. Open het menu rechtsboven en kies **Aangepaste repositories** (*Custom repositories*).
3. Voeg deze repository toe als type **Dashboard** (*Lovelace*):
   `https://github.com/Grominx/Spotterr`
4. Zoek op **Spotterr**, installeer de kaart en herlaad je browser (of wis de cache).
5. Voeg de kaart op je dashboard toe via de visuele kaarteditor en kies **Spotterr**.

## Configuratievoorbeeld (YAML)

```yaml
type: custom:spotterr-card
title: Spotterr
max_results: 8
details_rest_command: spotterr_media_details
```

### Opties

| Optie | Type | Standaard | Omschrijving |
| --- | --- | --- | --- |
| `title` | string | `Spotterr` | Optionele koptekst boven de kaart. |
| `config_entry_id` | string | *(automatisch)* | Optionele Seerr-instantie. Laat leeg om automatisch de eerste geladen Seerr-integratie te gebruiken, of kies deze via de visuele kaarteditor (aanbevolen zonder beheerdersrechten of bij meerdere instanties). |
| `max_results` | integer | `8` | Maximaal aantal getoonde zoekresultaten (`1` t/m `20`). |
| `details_rest_command` | string | `spotterr_media_details` | Optionele naam van een Home Assistant `rest_command` voor live downloadstatus, seizoens-chips, speelduur, score en verrijking van het tabblad *Aanvragen*. Laat leeg of ongedefinieerd om geruisloos de basisweergave te gebruiken. |

## Optioneel: live status en seizoens-chips instellen (`rest_command`)

Wil je per film zien of deze al gedownload is en per serie klikbare seizoens-chips (`S1 ✓`, `S2`, ...) gebruiken? Voeg dan dit `rest_command` toe aan je `configuration.yaml` en herstart Home Assistant:

```yaml
rest_command:
  spotterr_media_details:
    url: "http://SEERR-IP:5055/api/v1/{{ media_type }}/{{ media_id }}"
    method: GET
    headers:
      X-Api-Key: !secret seerr_api_key
      Accept: application/json
```

Voeg daarna je Seerr API-sleutel toe aan `secrets.yaml`:

```yaml
seerr_api_key: "JOUW_SEERR_API_KEY"
```

Vervang `http://SEERR-IP:5055` door het lokale adres van jouw Seerr-instantie en `JOUW_SEERR_API_KEY` door de API-sleutel uit Seerr (*Settings → General → API Key*). Is dit `rest_command` niet ingesteld, dan blijft Spotterr probleemloos werken in de basisweergave.