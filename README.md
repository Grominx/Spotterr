<p align="center">
  <img src="assets/logo.png" alt="Spotterr logo" width="140">
</p>

# Spotterr

Spotterr is een lichtgewicht, Nederlandstalige custom Lovelace-kaart (`custom:spotterr-card`) voor Home Assistant waarmee je vanuit één strak zoek- en aanvraagscherm films en series zoekt via de officiële Seerr-integratie en gericht losse seizoenen aanvraagt.

## Wat doet Spotterr?

- **Eén overzichtelijk scherm:** compacte kaartkop, zoekbalk (zoeken bij Enter of klik op *Zoeken*, met `×` wis-knop) en drie directe filterchips (*Alles*, *Series*, *Films*).
- **Rustige statusbadges:** duidelijke statussen zonder overbodige ruis:
  - *Op NAS* (groen) — volledig aanwezig; wordt subtiel gedimd zodat nog niet beschikbare titels direct opvallen.
  - *In queue* (oranje) — aanvraag staat in de wachtrij of wordt verwerkt.
  - *Gedeeltelijk* — gedeeltelijk op NAS aanwezig (series).
  - *Geblokkeerd* — aanvragen uitgeschakeld.
  - *Eerder op NAS* — subtiele hint/tooltip bij eerder verwijderde titels of seizoenen, die gewoon weer aanvraagbaar zijn.
- **Slimme seizoens-chips & één centrale actieknop (met `rest_command`):**
  - Specials (Seizoen 0) worden altijd uitgefilterd.
  - Aangekondigde of nog niet uitgebrachte seizoenen verschijnen als gedimde, niet-klikbare chips (`S3 · 2027` of `S3 · TBA`) met tooltip *Nog niet uitgebracht* en tellen niet mee voor het dimmen van de serie.
  - Klikbare seizoens-chips (`S1`, `S2`, `S3 ~`) gecombineerd met één centrale actieknop (*Seizoen 1 aanvragen*, *Seizoen X aanvragen*, *S2, S3 aanvragen*, *Kies een seizoen* of *Alles op NAS*). Zonder `rest_command` blijft de fallback met *Seizoen 1* en *Ander seizoen* actief. Er is bewust geen knop voor *Alle seizoenen*.
- **Verplichte bevestiging:** elke aanvraag opent eerst een inline bevestigingsbalk met *Annuleren* en *Bevestigen*.
- **Metadata & uitklapbare details:** altijd zichtbare TMDB-score (`★ 6,8`), speelduur bij films (`2u 4m`), aantal uitgebrachte seizoenen bij series (optioneel `+1 TBA`) en maximaal 2 genres (`Thriller · Drama`). Tikken op de omschrijving of *Meer* / *Minder* klapt de volledige omschrijving, top-3 cast en een eventuele YouTube-trailerknop uit.
- **Home Assistant-thema:** volgt automatisch je lichte of donkere Home Assistant-thema via standaard HA CSS-variabelen.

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
show_logo: true
max_results: 8
details_rest_command: spotterr_media_details
```

### Opties

| Optie | Type | Standaard | Omschrijving |
| --- | --- | --- | --- |
| `title` | string | `Spotterr` | Optionele koptekst boven de kaart. |
| `show_logo` | boolean | `true` | Toon het compacte Spotterr-logo (inline SVG) links naast de kaarttitel. |
| `config_entry_id` | string | *(automatisch)* | Optionele Seerr-instantie. Laat leeg om automatisch de eerste geladen Seerr-integratie te gebruiken, of kies deze via de visuele kaarteditor (aanbevolen zonder beheerdersrechten of bij meerdere instanties). |
| `max_results` | integer | `8` | Maximaal aantal getoonde zoekresultaten (`1` t/m `20`). |
| `details_rest_command` | string | `spotterr_media_details` | Optionele naam van een Home Assistant `rest_command` voor NAS- en wachtrijstatus, seizoens-chips (incl. aangekondigde seizoenen), speelduur, genres, cast en trailer. Laat leeg of ongedefinieerd om geruisloos de basisweergave te gebruiken. |

## Optioneel: statussen, seizoens-chips en details instellen (`rest_command`)

Wil je per film en serie de actuele status (*Op NAS*, *In queue*), seizoens-chips, genres, cast en trailer tonen? Voeg dan dit `rest_command` toe aan je `configuration.yaml` en herstart Home Assistant:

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