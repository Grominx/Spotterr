# Spotterr

Spotterr is een lichtgewicht, Nederlandstalige custom Lovelace-kaart (`custom:spotterr-card`) voor Home Assistant waarmee je films en series zoekt via de officiële Seerr-integratie en gericht losse seizoenen aanvraagt.

## Wat doet Spotterr?

- **Zoeken in Seerr:** zoek op titel (via Enter of de zoekknop) en filter direct op *Alles*, *Series* of *Films*.
- **Statusoverzicht:** bekijk per resultaat het jaartal, type, korte omschrijving en de huidige Seerr-status (*In afwachting*, *In behandeling*, *Gedeeltelijk*, *Beschikbaar*).
- **Focus op Seizoen 1:** vraag voor series direct *Seizoen 1* aan of kies bewust losse seizoenen (bijv. `2` of `2, 3`). Er is bewust geen knop voor *Alle seizoenen*.
- **Verplichte bevestiging:** elke aanvraag vraagt eerst een korte inline bevestiging voordat deze naar Seerr wordt verstuurd.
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
max_results: 8
```

### Opties

| Optie | Type | Standaard | Omschrijving |
| --- | --- | --- | --- |
| `title` | string | `Spotterr` | Optionele koptekst boven de kaart. |
| `config_entry_id` | string | *(automatisch)* | Optionele Seerr-instantie. Laat leeg om automatisch de eerste geladen Seerr-integratie te gebruiken, of kies deze via de visuele kaarteditor (aanbevolen voor gebruikers zonder beheerdersrechten of bij meerdere instanties). |
| `max_results` | integer | `8` | Maximaal aantal getoonde zoekresultaten (`1` t/m `20`). |