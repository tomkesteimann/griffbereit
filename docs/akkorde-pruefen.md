# Akkorde prüfen

Alle Akkordangaben sind ungeprüft. Wenn ein Song stimmt, setz in `src/content/songs.json` bei ihm `"verified": true`.
Falsche Zeilen korrigierst du direkt im Abschnitt (eine Zeile = eine Textzeile, Takte mit `|` trennen).
Danach `npm run songs:chords` (aktualisiert die Akkordlisten) und `npm test` (prüft auf Tippfehler).

Offen: 47 von 47 Songs. Reihenfolge: fehlende Akkordblätter, dann unsicher → sicher.

| | Song | Künstler*in | Sicherheit | Kapo | Akkorde | Hinweis |
|---|---|---|---|---|---|---|
| ✏️ fehlt | Haus am See | Peter Fox | niedrig | – | – | Akkordblatt fehlt noch: Die gefundenen Quellen waren widersprüchlich. Trag die Akkorde gern selbst ein, dann wird der Song freigeschaltet. |
| ✏️ fehlt | Wackelkontakt | Oimara | niedrig | – | – | Akkordblatt fehlt noch: Die Quellen widersprechen sich (eine nennt Fm, G, Gm, C, eine andere die Tonart a-Moll). Trag die Akkorde gern selbst ein. |
| ☐ | 80 Millionen | Max Giesinger | niedrig | 2 | C G D Em | Die Quelle notiert ohne Kapo (Tonart G); laut Noten ist das Original in A, daher Kapo 2. Refrain und Schluss sind im Blatt unsauber formatiert. |
| ☐ | Ein Stern (der deinen Namen trägt) | DJ Ötzi & Nik P. | niedrig | – | D G A | Gefunden habe ich nur die Strophe (D, G, A). Der Refrain fehlt noch – bitte ergänzen. |
| ☐ | Komet | Udo Lindenberg & Apache 207 | niedrig | 3 | Em C D | Grobe Folge aus einer Harmonie-Analyse (Gm – Eb – F, mit Kapo 3 als Em – C – D). Die Zeilen sind geschätzt. |
| ☐ | Marmor, Stein und Eisen bricht | Drafi Deutscher | niedrig | – | E B7 A | Die Quelle schreibt B; hier als B7 notiert, das ist leichter und klingt typisch. Der letzte Refrain rückt einen Halbton nach oben (optional). |
| ☐ | Tage wie diese | Die Toten Hosen | niedrig | – | D Bm G C G/B Em A | Die Strophen laufen über das Riff. Einzige Quelle ist unbewertet – bitte besonders prüfen. C9 ist hier als C notiert. |
| ☐ | Tau mich auf | Zartmann | niedrig | – | D F#m G Bm A | Belegt ist nur die Grundfolge D – F#m G – Bm – F#m A. Die Zeilen sind geschätzt. |
| ☐ | Atemlos durch die Nacht | Helene Fischer | mittel | – | A F#m E D | Die Quelle schreibt „Fm“; gemeint ist F#m (passt zur Tonart A). |
| ☐ | Auf uns | Andreas Bourani | mittel | – | D Bm A G | Die Quelle notiert Kapo 3 mit B-, G#m-, F#- und E-Griffen. Hier umgerechnet auf die Originaltonart D ohne Kapo. |
| ☐ | Birds of a Feather | Billie Eilish | mittel | 2 | C Am Dm G |  |
| ☐ | Blowin' in the Wind | Bob Dylan | mittel | 7 | G C D Em | Kapo 7 trifft die Originaltonart. Ohne Kapo klingt es tiefer – zum Mitsingen oft angenehmer. |
| ☐ | Budapest | George Ezra | mittel | 5 | C F G | Mit Kapo 5 klingen C, F und G wie das Original (F, Bb, C). |
| ☐ | Count on Me | Bruno Mars | mittel | – | C Em Am G F Dm |  |
| ☐ | Die With A Smile | Lady Gaga & Bruno Mars | mittel | 2 | Gmaj7 Cmaj7 Bm7 Esus4 E Am D7 Em G D/F# Am9 D6 B7 A | Die Quelle markiert im Refrain einen Durchgangsakkord („A#“), den ich weggelassen habe. |
| ☐ | Durch den Monsun | Tokio Hotel | mittel | – | E C Am G Asus4 A D Em Bm Cmaj7 Esus4 Csus4 | Nutzer-Transkription; die Akkordwechsel innerhalb der Zeilen sind ungefähr. |
| ☐ | Golden | HUNTR/X | mittel | – | C G D Em D/F# Cmaj7 Bm | Strophe und Bridge enthalten nicht-englische Zeilen, dort ist die Zeilenzuordnung ungefähr. |
| ☐ | Ho Hey | The Lumineers | mittel | – | C F Am G |  |
| ☐ | Let Her Go | Passenger | mittel | 7 | F G Am C Em | F geht auch als Fmaj7. Kapo 7 klingt nach Original. |
| ☐ | Lieblingsmensch | Namika | mittel | 6 | Em G C D | Kapo 6 laut Quelle (98 Bewertungen). Ohne Kapo klingt es tiefer, passt aber zum Mitsingen. |
| ☐ | Ordinary | Alex Warren | mittel | – | Em D D/F# G A Bm F#m | Die Quelle hat keine Abschnittsnamen; die Einteilung hier ist meine. |
| ☐ | Riptide | Vance Joy | mittel | 1 | Am G C F | Ein Ukulele-Klassiker. Das F kommt nur in der Bridge vor. |
| ☐ | Shallow | Lady Gaga & Bradley Cooper | mittel | – | Em D/F# G C D Am |  |
| ☐ | Symphonie | Silbermond | mittel | 3 | D G Em7 Cadd9 Bm Dsus4 A7sus4 | Album-Version mit Kapo 3. Die Quelle nennt für Live-Versionen Kapo 1. |
| ☐ | The Fate of Ophelia | Taylor Swift | mittel | 3 | Em Bm D A G | Die Quelle notiert Gm, Dm, F, C und Bb. Hier mit Kapo 3 in leichteren Griffen. |
| ☐ | Über den Wolken | Reinhard Mey | mittel | – | G Am D C Em |  |
| ☐ | Ain't No Sunshine | Bill Withers | hoch | – | Am Em G Dm | Im Original Em7 und Dm7 – Em und Dm passen genauso. |
| ☐ | Bad Moon Rising | Creedence Clearwater Revival | hoch | – | D A G |  |
| ☐ | Brown Eyed Girl | Van Morrison | hoch | – | G C D Em D7 |  |
| ☐ | Hallelujah | Leonard Cohen | hoch | – | C Am F G E7 |  |
| ☐ | Have You Ever Seen the Rain | Creedence Clearwater Revival | hoch | – | C G F Em Am | Im Original läuft im Refrain der Bass nach unten (C – C/B – Am). Em ist die einfache Variante dafür. |
| ☐ | Hey, Soul Sister | Train | hoch | 4 | C G Am F |  |
| ☐ | I'm Yours | Jason Mraz | hoch | 4 | G D Em C |  |
| ☐ | Imagine | John Lennon | hoch | – | C Cmaj7 F Am Dm G G7 E7 | Ein Klavier-Song – auf der Gitarre klingt er mit dem Balladen-Muster schön. |
| ☐ | Knockin' on Heaven's Door | Bob Dylan | hoch | – | G D Am C |  |
| ☐ | Last Christmas | Wham! | hoch | – | D Bm Em A | Ende November 2026 wieder auf Platz 1 der deutschen Charts. |
| ☐ | Leaving on a Jet Plane | John Denver | hoch | – | G C D |  |
| ☐ | Let It Be | The Beatles | hoch | – | C G Am F | Im Original klingen kurz Fmaj7 und F6 mit – ein normales F reicht völlig. |
| ☐ | Perfect | Ed Sheeran | hoch | 1 | G Em C D |  |
| ☐ | Someone Like You | Adele | hoch | 2 | G D Em C | Im Original steht in der Strophe D/F# statt D. |
| ☐ | Stand by Me | Ben E. King | hoch | 2 | G Em C D |  |
| ☐ | Sweet Home Alabama | Lynyrd Skynyrd | hoch | – | D C G | Oft mit Cadd9 statt C gespielt – klingt noch näher am Original. |
| ☐ | Take Me Home, Country Roads | John Denver | hoch | 2 | G Em D C F D7 | Das F in der Bridge geht zur Not auch als Fmaj7. |
| ☐ | Viva la Vida | Coldplay | hoch | 1 | C D G Em Bm | Das Bm am Ende des Refrains geht zur Not auch als Bm7 (ohne Barré). |
| ☐ | Wish You Were Here | Pink Floyd | hoch | – | Em G A C D/F# Am | Das Intro ist eigentlich ein Gitarren-Riff über diesen Akkorden. Im Original steht oft Am/E statt Am. |
| ☐ | Wonderwall | Oasis | hoch | 2 | Em7 G Dsus4 A7sus4 Cadd9 D/F# | Ring- und kleiner Finger bleiben bei fast allen Akkorden im 3. Bund liegen – das ist der Trick. |
| ☐ | Zombie | The Cranberries | hoch | – | Em C G D | Oft mit D/F# statt D gespielt. |

## Quellen der recherchierten Songs

- **Wackelkontakt**: https://www.guitartabsexplorer.com/oimara/wackelkontakt-chords · https://songs.klang.io/en/s/Oimara/Wackelkontakt/1SXQfd8f-o0
- **80 Millionen**: https://www.guitartabsexplorer.com/giesinger-max/80-millionen-chords
- **Ein Stern (der deinen Namen trägt)**: https://www.songsterr.com/a/wsa/dj-oetzi-einen-stern-chords-s180883
- **Komet**: https://hooktheory.com/theorytab/view/udo-lindenberg-und-apache-207/komet · https://openmusic.academy/docs/bs5zSYyFrKt8QbEU5xbJHM
- **Marmor, Stein und Eisen bricht**: https://www.songsterr.com/a/wsa/drafi-deutscher-marmor-stein-und-eisen-bricht-chords-s181560
- **Tage wie diese**: https://www.guitartabs.cc/tabs/d/die_toten_hosen/tage_wie_dieser_tab.html
- **Tau mich auf**: https://openmusic.academy/docs/RJwgUmNKboxbLhL4X3w3rM · https://songs.klang.io/en/s/Zartmann/tau%20mich%20auf/M0_z5WmMV-c
- **Atemlos durch die Nacht**: https://www.guitartabsexplorer.com/helene-fischer/atemlos-durch-die-nacht-chords
- **Auf uns**: https://www.guitartabsexplorer.com/bourani-andreas/auf-uns-chords
- **Birds of a Feather**: https://www.guitartabsexplorer.com/billie-eilish/birds-of-a-feather-chords
- **Budapest**: https://guitartabsexplorer.com/ezra-george/budepest-chords · https://guitartabs.cc/tabs/g/george_ezra/budapest_crd_ver_2.html
- **Die With A Smile**: https://www.guitartabsexplorer.com/lady-gaga/die-with-a-smile-crd
- **Durch den Monsun**: https://www.songsterr.com/a/wsa/tokio-hotel-durch-den-monsun-chords-s546
- **Golden**: https://chordsworld.com/kpop-demon-hunters-golden-chords-huntr-x/
- **Lieblingsmensch**: https://www.guitartabsexplorer.com/namika/lieblingsmensch-chords
- **Ordinary**: https://chordier-2gi.pages.dev/ordinary-chords/
- **Symphonie**: https://www.guitartabsexplorer.com/silbermond/symphonie-chords
- **The Fate of Ophelia**: https://www.chords-and-tabs.net/song/name/taylor-swift-the-fate-of-ophelia
- **Über den Wolken**: https://www.guitartabsexplorer.com/mey-reinhard/ueber-den-wolken-chords
