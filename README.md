# fribakalenteri.fi

- **Etusivu:** Suomen PDGA-kisat kartalla ja kalenterissa. Näkyy kaikille.
- **`/varaukset/`:** Pohjanmaan seurojen kisavaraukset ja lomake suomeksi ja ruotsiksi. Sivu näyttää varaukset vain, kun se avataan seurojen taulukossa olevasta linkistä.

Kisat tulevat Metrixistä: LakeusBotti vie ne Google-taulukon LakeusSiteData välilehdelle `PdgaKisat`, ja taulukon skripti antaa ne sivulle. Varaukset ovat seurojen Google-taulukossa, eivät tässä repossa.

| Tiedosto | Tehtävä |
|---|---|
| `index.html`, `assets/kalenteri.css`, `assets/kalenteri.js` | Julkinen kartta ja kalenteri |
| `assets/kartta.json` | Suomen maakunnat, läänien rajat ja järvet (Natural Earth) |
| `varaukset/index.html`, `assets/varaukset.css`, `assets/varaukset.js` | Seurojen varaukset ja lomake |
| `assets/asetukset.js` | Taulukon skriptin osoite |
| `taulukko/Koodi.gs` | Taulukon skripti: julkiset kisat, varausten haku ja tallennus, yksityinen kalenteri |
| `taulukko/OHJE.md` | Käyttöönotto ja ylläpito |

**Älä lisää repoon** linkin avainta (`#k=…`), varauksia, TD-nimiä tai yhteystietoja. Repo on julkinen.

Päällekkäisyys varauksissa: ilmoitus tulee, kun kaksi seurojen kisaa osuu samalle päivälle tai samalle viikonlopulle (pe–su). SM-kisoja ja isoja kisoja ei verrata. Ilmoitus ei estä varausta.
