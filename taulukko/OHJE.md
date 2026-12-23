# Käyttöönotto

Tee vaiheet tietokoneella sillä Google-tilillä, jonka alla taulukko ja kalenteri pysyvät. Käytä seuran tiliä, ei omaasi: skripti toimii tämän tilin oikeuksilla, ja taulukon muokkaajat pääsevät myös skriptiin.

## 1. Taulukko

1. Vie `pohjanmaan_kisavaraukset_2027.xlsx` Google Driveen ja avaa se: **Avaa sovelluksella > Google Sheets**.
2. Valitse **Tiedosto > Tallenna Google Sheets -tiedostona**. Jatka uudessa tiedostossa.

## 2. Skripti

1. Valitse taulukossa **Laajennukset > Apps Script**.
2. Poista valmis koodi ja liitä tilalle tiedoston `Koodi.gs` koko sisältö. Tallenna.
3. Avaa **Projektin asetukset** (ratas) ja tarkista, että aikavyöhyke on **Helsinki**.
4. Palaa editoriin, valitse ylhäältä funktio **asenna** ja paina **Suorita**.
5. Google pyytää luvat. Jos näkyy varoitus "Google ei ole vahvistanut tätä sovellusta", valitse **Lisäasetukset** ja siirry projektiin. Skripti on sinun omasi.

Skripti luo kalenterin "Pohjanmaan kisavaraukset" ja kirjoittaa lomakkeen linkin välilehdelle **Lomake**.

## 3. Lomakkeen yhteys

1. Valitse editorissa **Ota käyttöön > Uusi käyttöönotto** ja tyypiksi **Verkkosovellus**.
2. Suorita käyttäjänä: **Minä**. Käyttöoikeus: **Kaikki** (ei "Kaikki, joilla on Google-tili").
3. Paina **Ota käyttöön** ja kopioi verkkosovelluksen osoite, joka päättyy `/exec`. Se tulee tiedostoon `assets/asetukset.js`.

## 4. Kokeilu ja jakaminen

1. Avaa lomake välilehden **Lomake** linkistä ja tee yksi varaus. Tarkista, että se näkyy taulukossa ja kalenterissa.
2. Muuta varauksen tilaksi Peruttu. Sen pitää poistua kalenterista. Tyhjennä sitten rivin keltaiset solut.
3. Jaa taulukko kisavastaavien Google-tileille muokkausoikeudella. Poista jakamisen asetuksista valinta, jolla muokkaajat voivat jakaa taulukkoa eteenpäin.
4. Jaa kalenteri samoille osoitteille: **Google Kalenteri > kalenterin asetukset > Jaettu > Lisää henkilöitä**, oikeus **Näe kaikki tapahtuman tiedot**. Älä aseta kalenteria julkiseksi.
5. Lähetä taulukon linkki WhatsAppiin. Älä lähetä lomakkeen linkkiä.

## Ylläpito

- **Linkki on levinnyt:** taulukon valikko **Kisavaraukset > Vaihda lomakkeen linkki**. Vanha linkki lakkaa toimimasta heti.
- **Kalenteri ei täsmää:** **Kisavaraukset > Päivitä kalenteri**. Käytä tätä sillä tilillä, joka teki asennuksen. Kalenteri päivittyy myös itsestään tunnin välein.
- **Kalenteri on poistettu vahingossa:** suorita Apps Scriptissä **asenna** uudelleen ja jaa uusi kalenteri.
- **Skripti muuttuu:** liitä uusi koodi ja valitse **Ota käyttöön > Hallinnoi käyttöönottoja > Muokkaa > Uusi versio**. Osoite pysyy samana.
- **Uusi isompi kisa:** lisää rivi välilehdelle Kisat. Taso on `iso`, `SM-karsinta` tai `alueellinen`.
