# Dilemma-Taxi online

Der Branch deploy/dilemma-taxi ist für Render vorgesehen. GitHub Pages bedient während der Umstellung die bisherige Studie aus main. Keine Spielstände und keine Passwörter einchecken.

1. In Render einen Blueprint aus diesem Branch mit render.yaml erstellen. Nur in einem kostenlosen Hobby-Workspace ohne hinterlegte Zahlungsmethode und mit freiem Domainkontingent starten. Ausschließlich Free für 0 USD bestätigen. Ein einzelner Node-Dienst in Frankfurt nutzt temporären Speicher für SQLite. Nach 15 Minuten ohne eingehenden Verkehr schläft er ein. Die Seite zwei Minuten vor dem Unterricht öffnen und erst dann eine Lobby erstellen. Neustarts oder erneutes Bereitstellen können alle Räume löschen. Dann einen neuen Raum erstellen und den neuen Code teilen. Bei ausgeschöpften Gratis-Kontingenten kann Render den Dienst aussetzen. Keine zweite Instanz starten. Automatische Deployments sind aus, damit der Server während einer Unterrichtsstunde nicht neu startet.
2. Unter Environment das automatisch erzeugte TEACHER_KEY nur der Lehrkraft zugänglich machen. Das Kennwort gehört weder in den Chat noch auf den Beamer. Die Klasse verwendet einen sechsstelligen Raumcode. Die Demo bleibt ohne Kennwort erreichbar.
3. Vor dem DNS-Wechsel die von Render zugewiesene https-Adresse aufrufen. Unter /healthz muss {"ok":true,"release":"chapters-1"} erscheinen. In zwei separaten Browserfenstern Raum erstellen, beitreten und neu laden. Für einen vollständigen Techniktest mit Testnamen lokal TEST_URL (HTTPS-Adresse ohne abschließenden Schrägstrich) und TEACHER_KEY als Umgebungsvariablen setzen und node online.test.mjs starten. Der Test erzeugt eine eigene Partie.
Die Schritte 4 bis 6 sind optional. Für den Unterricht reicht die Adresse auf onrender.com.

4. In Render unter Settings → Custom Domains kontrollieren, dass dilemmataxi.tinfo.space eingetragen ist. In Namecheap unter Domain List → tinfo.space → Manage → Advanced DNS ausschließlich das CNAME-Ziel des Hosts dilemmataxi von hanstydecks.github.io auf den tatsächlichen Render-Host ändern. Kein https, kein Pfad. TTL Automatic. Falls Render eine zusätzliche Inhaberprüfung anzeigt, deren Werte verwenden.
5. In Render die Domain verifizieren und die Zertifikatsausstellung abwarten. https://dilemmataxi.tinfo.space/healthz und die Lobby erneut testen. Die Lehrkraft öffnet die eigene Domain, damit auch der QR-Code darauf zeigt. Die bisherige Studie ist unter /studie.html erreichbar.
6. Bei Problemen während der Umstellung das CNAME-Ziel auf hanstydecks.github.io zurückstellen, solange die alte Pages-Zuordnung noch besteht. Die alte TTL beträgt etwa 30 Minuten.

Spielstände enthalten Spitznamen und Sitzungsschlüssel. Nur erfundene Namen verwenden. Nach 24 Stunden entfernt der Dienst die Räume bei laufendem Server. Backups und Anbieterprotokolle haben eigene Aufbewahrungsfristen. Vor dem Schuleinsatz Datenschutz und Hosting mit der Schule klären.

## Alternative mit eigenem Server

Mit Docker Compose und den freien Ports 80 und 443 im Projektordner ein zufälliges TEACHER_KEY als Umgebungsvariable setzen (mindestens 16 Zeichen). Dann docker compose up -d --build ausführen. Caddy übernimmt HTTPS und WebSockets. In dieser Variante muss die Subdomain auf den eigenen Server zeigen. Diesen Schritt bei Render weglassen.
