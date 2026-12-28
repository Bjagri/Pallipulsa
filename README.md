# Palli-Pulsa

Trommuheili og hálfeiningaskiptur hljóðgervill í vafra. Óopinber hugbúnaðarútgáfa, smíðuð eftir
[gagnvirkri handbók PULSAR-23](https://pulsar23manual.somasynths.com/) frá SOMA. Verkefnið er ekki á vegum SOMA
og hljóðið er túlkun á textalýsingum, ekki mæling á tækinu.

*An unofficial browser take on the SOMA PULSAR-23 drum machine, with an Icelandic interface. Not affiliated with SOMA.*

## Keyra

Engin uppsetning og ekkert byggingarskref. Opnaðu `index.html` í vafra, eða keyrðu vefþjón í möppunni:

```bash
python3 -m http.server 8000
```

Opnaðu svo http://localhost:8000 og ýttu á **Kveikja**.

## GitHub Pages

Settings → Pages → Deploy from a branch → `main`, mappa `/ (root)`.

## Skrár

| Skrá | Hlutverk |
| --- | --- |
| `index.html` | Síðan og útlitið |
| `engine.js` | Hljóðvélin: raddir, lúppa, klukka, effektar og snúrurásin |
| `data.js` | Uppröðun borðsins, hjálpartextar og tilbúnar tengingar |
| `ui.js` | Teikning, mús, snerting, lyklaborð og MIDI |
| `samples.js` | Les hljóðskrár og zip-pakka og geymir í vafranum |
| `test/engine.test.js` | Próf á hljóðvélinni, án vafra |

## Eigin hljóð

Dragðu hljóðskrár eða zip-pakka á síðuna. Hljóðin raðast á raddir eftir nöfnum (kick, 808, snare, hat) og fara
gegnum síur, umslög, effekta og snúrur. Þau geymast aðeins í vafranum. Engin hljóð fylgja þessu repo-i.

## Prófa

```bash
node test/engine.test.js
```

## Lyklar

| Lykill | Virkni |
| --- | --- |
| 1–4 | Spila bassatrommu, bassa, sneril, hi-hat |
| Q W E R | Eyða nótum (REC) eða þagga (PLAY) |
| 5, 6, 7 | L, M, BANK |
| Z til , | Bassanótur |
| Bilstöng | Stöðva eða ræsa lúppu |

MIDI þarf vafra með Web MIDI, til dæmis Chrome, og er óprófað með raunverulegu tæki.
