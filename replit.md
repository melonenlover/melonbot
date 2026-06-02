# MCTiers Discord Bot - Projekt Dokumentation

## Übersicht
Ein vollständiger Discord Bot für Minecraft Tier-Testing mit Waitlist-System, IGN-Verifizierung, Region-basierter Rollenzuweisung und interaktivem Queue-Management.

## Letzte Änderungen
**26. November 2025** - Datenbank-Trennung
- Saubere Trennung von Bot-Datenbank und Website-Datenbank
- `DATABASE_URL` wird jetzt ausschließlich für Bot-Funktionen verwendet (settings, cooldown_roles, user_cooldowns, waitlist_users)
- `WEBSITE_DATABASE_URL` wird ausschließlich für die Website verwendet (player_ranks)
- player_ranks Tabelle aus Bot-Datenbank entfernt

**07. November 2025** - Sicherheitsfix, Queue-Stabilität & Cooldown Reset
- 🔒 KRITISCHER SICHERHEITSFIX #1: Permission-Checks in allen Tester-Commands korrigiert
- 🔒 KRITISCHER SICHERHEITSFIX #2: Cache-Bypass mit `force: true` implementiert
- 🐛 Queue-Update-Probleme behoben: Besseres Error-Handling bei Message-Updates
- 🐛 Queue-Close-Bug gefixt: Close-Embed wird jetzt zuverlässig angezeigt
- ✅ Verbessertes Error-Handling in Queue-Updater (verhindert hängende Queues)
- ✅ Race-Condition beim Queue-Close behoben (Message wird vor Deletion editiert)
- ✅ Automatische Bereinigung von nicht-existierenden Queues
- Verhindert Cache-Race-Condition: Alle Permission-Checks verwenden jetzt aktuelle Daten direkt von Discord API
- Verhindert dass User ohne Rechte Tester-Commands benutzen können
- Wenn keine Tester-Rolle konfiguriert ist, werden nur noch Admins zugelassen
- `/resetcooldown` Command hinzugefügt (Admin-only) zum Zurücksetzen von User-Cooldowns
- Bessere Fehlermeldungen wenn keine Tester-Rolle konfiguriert ist

**04. November 2025** - Datenbank Auto-Migration & Bug Fixes
- PostgreSQL Datenbank eingerichtet für persistente Settings und Cooldowns
- Auto-Migration: Bot erstellt Datenbank-Tabellen automatisch beim Start
- Bug behoben: Active Testers werden jetzt korrekt verwaltet beim Queue schließen
- Wenn die letzte Queue geschlossen wird → alle Active Testers werden gelöscht
- Wenn andere Queues noch offen sind → nur der Tester wird entfernt, der die Queue geschlossen hat
- Verhindert dass alte Tester in der Active Testers Liste erscheinen wenn Queue neu geöffnet wird
- Tester-Rolle kann jetzt persistent in der Datenbank gespeichert werden

**03. November 2025** - Persistente Cooldown-Speicherung
- Cooldown-Daten werden jetzt in PostgreSQL gespeichert (cooldown_roles & user_cooldowns Tabellen)
- Cooldown-Rollen und User-Cooldowns bleiben nach Bot-Neustart erhalten
- Automatisches Laden und Bereinigen von Cooldowns beim Bot-Start
- Cooldown-Cache-System für performante Abfragen mit Datenbank-Fallback
- Automatische Bereinigung abgelaufener Cooldowns alle 5 Minuten
- Settings-System jetzt vollständig Datenbank-basiert

**02. November 2025** - TierTagger API Entfernt
- TierTagger API Server und alle zugehörigen Dateien entfernt
- player_ranks Tabelle aus Datenbank-Schema entfernt
- `/result` Command aktualisiert (keine Spieler-Rang Speicherung mehr)
- Bot läuft jetzt nur noch als Discord Bot ohne separaten API Server

**30. Oktober 2025** - Kanal-basierte Tickets und Tester-Rollenverwaltung
- `/pull` erstellt jetzt dedizierte Kanäle statt Threads
- `/close` löscht Test-Kanäle automatisch nach Abschluss
- `/testerrole` Command zur Verwaltung der Tester-Rolle
- Alle Tester-Commands nutzen jetzt DB-basierte Rollenverwaltung
- Kanalberechtigungen nur für Tester, Test-User und Tester-Rolle

**30. Oktober 2025** - PostgreSQL Datenbank-Integration und Setup-Erweiterung
- PostgreSQL Datenbank mit Drizzle ORM hinzugefügt
- Settings-System zur persistenten Speicherung von Konfigurationen
- `/setup type:results` Command für Results-Kanal-Konfiguration
- Datenbank-basierte Results-Kanal-Verwaltung (kein Neustart mehr nötig)
- `/result` und `/close` Commands nutzen jetzt DB-basierte Kanalauswahl

**30. Oktober 2025** - Initiales Projekt erstellt und erweitert
- Discord Bot mit Discord.js v14 implementiert
- Waitlist-System mit Verify (ohne MCTiers Validierung) und Enter Waitlist Funktionalität
- Queue-Management System mit Echtzeit-Updates und Open/Close Funktion
- /pull Befehl für Ticket-Erstellung
- /close Befehl für Test-Abschluss mit Results-Channel Integration
- /queue open/close Befehle für Queue-Steuerung
- Automatisches Thread-basiertes Ticket-System
- Results-Channel mit MCTiers Stats Integration

## Projektarchitektur

### Dateistruktur
```
.
├── index.js                  # Hauptdatei - Bot Initialisierung
├── main.js                   # Startet den Discord Bot
├── config.js                 # Konfiguration und Umgebungsvariablen
├── drizzle.config.js         # Drizzle ORM Konfiguration
├── commands/
│   ├── pull.js              # /pull Befehl - Queue → Ticket
│   ├── setup.js             # /setup Befehl - Panel & Kanal Setup
│   ├── close.js             # /close Befehl - Test abschließen
│   ├── queue.js             # /queue Befehl - Queue öffnen/schließen
│   ├── result.js            # /result Befehl - Ergebnisse posten
│   ├── testerrole.js        # /testerrole Befehl - Tester-Rolle setzen
│   ├── jointester.js        # /jointester - Active Testers beitreten
│   ├── leavetester.js       # /leavetester - Active Testers verlassen
│   └── cooldown.js          # /cooldown - Cooldown-Rollen verwalten
├── handlers/
│   ├── waitlist.js          # Waitlist Logic und Modals
│   ├── queue.js             # Queue Management und Updates
│   └── settings.js          # Datenbank Settings Verwaltung
├── db/
│   ├── schema.js            # PostgreSQL Datenbankschema (settings, cooldown_roles, user_cooldowns)
│   └── index.js             # Datenbank-Verbindung
└── utils/
    └── mctiers.js           # MCTiers API Integration
```

### Hauptkomponenten

#### 1. Waitlist System (`handlers/waitlist.js`)
- **Verify Button**: Öffnet Modal für IGN-Eingabe
- **MCTiers Validierung**: Prüft ob Spieler in der MCTiers Datenbank existiert
- **Enter Waitlist Button**: Öffnet Modal für Server IP und Region
- **Region-Rollen**: Automatische Zuweisung von EU, NA oder AS/AU Rollen
- **Waitlist Tracking**: In-Memory Speicher für Spielerdaten

#### 2. Queue System (`handlers/queue.js`)
- **Join/Leave Buttons**: Interaktive Queue-Verwaltung
- **Echtzeit-Updates**: Aktualisierung jede Sekunde
- **Queue-Anzeige**: Zeigt wartende Spieler in Reihenfolge
- **Active Testers**: Liste der Spieler in aktiven Tests
- **Auto-Update Interval**: Konstante Synchronisation

#### 3. Ticket System (`commands/pull.js`)
- **Queue Pull**: Nimmt erste Person aus der Queue
- **Kanal Erstellung**: Automatische Erstellung eines dedizierten Test-Kanals
- **Berechtigungen**: Nur Test-User, Tester und Tester-Rolle haben Zugriff
- **Spieler Benachrichtigung**: DM an gezogenen Spieler
- **Tester Info**: Embed mit allen relevanten Daten (IGN, Region, Server)
- **Rollback**: Bei Fehler zurück zur Queue

#### 4. MCTiers API (`utils/mctiers.js`)
- **Spieler Validierung**: Prüft Existenz in MCTiers Datenbank
- **Tier Abruf**: Holt Spieler-Tier Informationen
- **Error Handling**: Graceful Fehlerbehandlung bei API-Problemen

#### 5. Settings System (`handlers/settings.js`)
- **Persistente Speicherung**: PostgreSQL-basierte Konfiguration
- **Key-Value Store**: Flexibles Settings-System
- **Automatische Timestamps**: Tracking von Konfigurationsänderungen
- **Fallback Support**: In-Memory Cache mit Datenbank-Fallback
- **Cooldown-Verwaltung**: Persistent gespeicherte Cooldown-Rollen und User-Cooldowns

#### 6. Cooldown System
- **Persistente Cooldown-Rollen**: Rollen mit Cooldown-Zeiten werden in Datenbank gespeichert
- **User-Cooldowns**: Aktive Cooldowns bleiben nach Neustart erhalten
- **Automatische Bereinigung**: Abgelaufene Cooldowns werden regelmäßig entfernt
- **Cache-System**: Schnelle Abfragen durch In-Memory Cache
- **Queue-Integration**: Cooldown-Prüfung beim Beitritt zur Queue

## Setup-Anleitung

### 1. Discord Bot erstellen
1. [Discord Developer Portal](https://discord.com/developers/applications) öffnen
2. "New Application" → Bot erstellen
3. Bot Tab → Intents aktivieren (Server Members)
4. Bot Token kopieren

### 2. Bot einladen
- OAuth2 → URL Generator
- Scopes: `bot`, `applications.commands`
- Permissions: Manage Roles, Manage Channels, Send Messages, Create Threads

### 3. Umgebungsvariablen (Secrets)
**Erforderlich:**
- `DISCORD_BOT_TOKEN` - Bot Token
- `DISCORD_CLIENT_ID` - Application ID
- `DATABASE_URL` - PostgreSQL Datenbank für Bot (settings, cooldowns, waitlist)
- `WEBSITE_DATABASE_URL` - PostgreSQL Datenbank für Website (player_ranks)

**Optional für erweiterte Features:**
- `DISCORD_GUILD_ID` - Server ID
- Channel IDs für Waitlist, Queue, Tickets
- Rollen IDs für EU, NA, AS/AU, Tester

### 4. Bot starten
```bash
npm install
npm start
```

## Verwendung

### Admin Befehle
- `/setup type:waitlist` - Erstellt Waitlist Panel
- `/setup type:queue` - Erstellt Queue Panel
- `/setup type:results channel:#kanal` - Setzt Results-Kanal für Test-Ergebnisse
- `/testerrole role:@rolle` - Setzt die Tester-Rolle für Command-Berechtigungen

### Tester Befehle
- `/pull` - Zieht erste Person aus Queue in ein Ticket

### Spieler Interaktionen
- **Verify Button** → IGN eingeben → MCTiers Validierung
- **Enter Waitlist** → Server + Region → Rolle erhalten
- **Join Queue** → In Queue einreihen
- **Leave** → Aus Queue entfernen

## Technologie-Stack
- **Discord.js v14**: Discord Bot Framework
- **Node.js 20**: Runtime
- **PostgreSQL (Neon)**: Persistente Datenbank
- **Drizzle ORM**: Type-safe SQL Schema & Queries
- **Axios**: HTTP Client für MCTiers API
- **ES Modules**: Modern JavaScript

## Features im Detail

### Waitlist Panel
✅ Verify Button mit Modal (ohne MCTiers Validierung)
✅ Enter Waitlist mit Server IP + Region
✅ Automatische Rollenzuweisung (EU, NA, AS/AU)
✅ Waitlist-Tracking

### Queue System
✅ Interactive Buttons (Join/Leave)
✅ Echtzeit-Updates (1 Sekunde Interval)
✅ Queue-Anzeige mit Status (Open/Closed)
✅ Active Testers Anzeige
✅ Position-Tracking
✅ Queue Open/Close Befehle für Tester
✅ Status-Anzeige (🟢 Open / 🔴 Closed)

### Ticket System
✅ /pull Befehl
✅ Automatische Kanal-Erstellung (statt Threads)
✅ Private Berechtigungen (nur Test-User, Tester, Tester-Rolle)
✅ Spieler DM Benachrichtigung
✅ Embed mit Spieler-Informationen (IGN, Region, Server)
✅ Tester-Zuweisung
✅ Automatische Kanal-Löschung nach Test-Abschluss

### Tester-Rollenverwaltung
✅ `/testerrole` Command zum Setzen der Tester-Rolle
✅ Datenbank-basierte Rollenspeicherung (persistent)
✅ Alle Tester-Commands nutzen DB-Rolle mit config.js Fallback
✅ Automatische Berechtigungsprüfung in allen Commands

### Results System
✅ `/setup type:results` für Kanal-Konfiguration
✅ Datenbank-basierte Kanal-Speicherung (persistent)
✅ `/close` Befehl mit automatischem Results-Post
✅ `/result` Befehl für manuelle Result-Posts
✅ Results-Channel Integration
✅ MCTiers Stats Integration (optional)
✅ Detailed Result Embeds
✅ Spieler wird aus Active Testers entfernt
✅ Fallback zu config.js wenn kein DB-Kanal gesetzt

## Nächste mögliche Erweiterungen
- Tier-basierte Rollenzuweisung nach Test
- Statistiken und History in Datenbank
- Admin-Panel für Queue-Verwaltung
- Waitlist-Priorisierung
- Multi-Region Tester-Management
- Persistente Queue/Waitlist in Datenbank
- Test-History und Analytics

## Bekannte Einschränkungen
- In-Memory Speicher für Queue/Waitlist (gehen bei Neustart verloren)
- MCTiers API muss erreichbar sein für Validierung
- Queue/Waitlist noch nicht persistent (nur Cooldowns und Settings)
