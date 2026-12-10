# Stadtbaron

Ein Städte-Handelsspiel für zwei bis acht Leute im Browser. Der Server rechnet alle Spiele,
Mitspieler brauchen nur den Link zum Raum – kein Konto, keine Installation.

## Lokal starten

Du brauchst Node.js 18 oder neuer (https://nodejs.org).

```
npm install
npm start
```

Danach läuft das Spiel auf http://localhost:3000. Auf diesem Rechner kannst du sofort spielen
und testen (zwei Browserfenster = zwei Spieler).

## Damit Freunde von außen beitreten können

### Variante A: kostenloser Hoster (empfohlen, feste Adresse)

1. Lade diesen Ordner als neues Repository auf GitHub hoch.
2. Erstelle auf https://render.com ein Konto und wähle „New → Web Service“.
3. Verbinde das Repository. Build Command: `npm install`, Start Command: `npm start`.
   (Die Datei `render.yaml` trägt das schon ein.)
4. Nach dem ersten Deploy bekommst du eine Adresse wie `https://stadtbaron-xyz.onrender.com`.

Railway, Fly.io oder ein eigener vServer gehen genauso: Es ist ein normaler Node-Server,
der auf `process.env.PORT` hört und WebSockets braucht.

Hinweis zu kostenlosen Tarifen: Der Server schläft nach einiger Zeit ohne Besucher ein und
braucht beim nächsten Aufruf etwa eine halbe Minute. Außerdem geht dort die Datei
`data/users.json` (Konten, Münzen) bei jedem Neustart verloren. Für dauerhafte Konten brauchst
du einen Tarif mit Festplatte und setzt `DATA_DIR` auf deren Pfad.

### Variante B: eigener PC mit Tunnel

1. `npm start` laufen lassen.
2. In einem zweiten Terminal einen Tunnel öffnen, zum Beispiel mit Cloudflare:
   `cloudflared tunnel --url http://localhost:3000`
3. Die angezeigte `https://…trycloudflare.com`-Adresse an deine Freunde schicken.

Das Spiel ist nur erreichbar, solange dein PC und beide Programme laufen.

## So spielt ihr

1. Seite öffnen, Namen und Figur wählen, „Privates Spiel erstellen“.
2. Links auf „Kopieren“ und den Link (`…/room/abc12`) per WhatsApp schicken.
3. Rechts Karte und Regeln einstellen, in der Mitte „Spiel starten“.

## Was drin ist

- 5 Karten: Weltreise, Österreich, Deutschland, Europa, USA
- Handel, Versteigerungen, Häuser und Hotels, Hypotheken, Gefängnis, Ereignis- und Bonuskarten
- Bots, die kaufen, bauen, bieten und auf Angebote antworten; wer die Verbindung verliert,
  wird solange vom Autopiloten vertreten
- Öffentliche Räume („Alle Räume“) und private Räume per Link
- Figuren mit Gesichtern und ein Shop: Münzen gibt es nur fürs Spielen (15 pro Partie,
  40 extra für den Sieg), nie für echtes Geld
- Konten mit Benutzername und Passwort (freiwillig). Passwörter werden mit scrypt gehasht
  gespeichert. Betreibe den Server im Internet nur über HTTPS (Render und Cloudflare machen das
  automatisch), sonst gehen Passwörter unverschlüsselt über die Leitung.

## Geheimer Würfelmodus (nur Gastgeber)

Fünfmal schnell auf das Logo oben links tippen. Das Quadrat im Logo wird zum Kreis. Wenn du am
Zug bist, erscheinen unter „Würfeln“ zwei blasse Zahlenreihen; wähle je eine Zahl (oder tippe
zwei Ziffern auf der Tastatur) und würfle. Der Server nimmt vorgegebene Würfel nur vom
Gastgeber an, die anderen sehen nur das Ergebnis. Fünfmal tippen schaltet wieder aus.

## Aufbau

- `server.js` – HTTP-Server, WebSocket-Räume, Konten, Bots-Takt
- `public/engine.js` – alle Spielregeln (läuft auf dem Server und im Browser)
- `public/app.js`, `public/app.css`, `public/index.html` – Oberfläche
