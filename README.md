# MCTiers Discord Bot

Ein vollständiger Discord Bot für Minecraft Tier-Testing mit Waitlist-System, IGN-Verifizierung, Region-basierter Rollenzuweisung und interaktivem Queue-Management.

## Features

### ✨ Waitlist System
- **Verify Button**: Spieler können ihren Minecraft IGN verifizieren
- **MCTiers API Integration**: Automatische Validierung gegen die MCTiers Datenbank
- **Enter Waitlist**: Spieler können Server IP und Region angeben
- **Automatische Rollen**: Region-basierte Rollenzuweisung (EU, NA, AS/AU)

### 🎮 Queue Management
- **Interaktive Queue**: Join/Leave Buttons
- **Echtzeit-Updates**: Queue aktualisiert sich jede Sekunde automatisch
- **Active Testers**: Zeigt aktuell aktive Tests an
- **Queue-Anzeige**: Zeigt alle wartenden Spieler in Reihenfolge

### 🎫 Ticket System
- **/pull Befehl**: Zieht erste Person aus der Queue
- **Automatische Ticket-Erstellung**: Erstellt Discord Thread für jeden Test
- **Spieler-Benachrichtigung**: DM an gezogene Spieler
- **Tester-Info**: Zeigt alle relevanten Informationen im Ticket

## Setup

### 1. Discord Bot erstellen

1. Gehe zu [Discord Developer Portal](https://discord.com/developers/applications)
2. Klicke auf "New Application"
3. Gebe deinem Bot einen Namen
4. Gehe zu "Bot" Tab → "Add Bot"
5. Aktiviere folgende Intents:
   - ✅ Server Members Intent
   - ✅ Message Content Intent (optional)
6. Kopiere den Bot Token

### 2. Bot einladen

1. Gehe zu "OAuth2" → "URL Generator"
2. Wähle folgende Scopes:
   - ✅ bot
   - ✅ applications.commands
3. Wähle folgende Bot Permissions:
   - ✅ Manage Roles
   - ✅ Manage Channels
   - ✅ Send Messages
   - ✅ Create Public Threads
   - ✅ Send Messages in Threads
   - ✅ Embed Links
   - ✅ Read Message History
4. Kopiere die URL und lade den Bot ein

### 3. Umgebungsvariablen einrichten

Setze folgende Secrets in Replit:

**Erforderlich:**
- `DISCORD_BOT_TOKEN` - Dein Discord Bot Token
- `DISCORD_CLIENT_ID` - Deine Application ID

**Optional:**
- `DISCORD_GUILD_ID` - Deine Server ID (für schnellere Command-Registrierung)
- `WAITLIST_CHANNEL_ID` - Channel für Waitlist-Benachrichtigungen
- `QUEUE_CHANNEL_ID` - Channel für Queue Panel
- `TICKETS_CHANNEL_ID` - Channel wo Tickets erstellt werden
- `RESULTS_CHANNEL_ID` - Channel wo Test-Ergebnisse gepostet werden
- `ROLE_EU_ID` - EU Rollen ID
- `ROLE_NA_ID` - NA Rollen ID
- `ROLE_ASAU_ID` - AS/AU Rollen ID
- `ROLE_TESTER_ID` - Tester Rollen ID (für /pull Berechtigung)

### 4. Rollen erstellen

Erstelle folgende Rollen auf deinem Discord Server:
- 🇪🇺 **EU** - Für europäische Spieler
- 🇺🇸 **NA** - Für nordamerikanische Spieler
- 🌏 **AS/AU** - Für asiatische/australische Spieler
- ⭐ **Tester** - Für Personen die /pull verwenden dürfen

Kopiere die Rollen IDs und setze sie in den Secrets.

## Verwendung

### Setup-Befehle

**Waitlist Panel erstellen:**
\`\`\`
/setup type:waitlist
\`\`\`

### Spieler-Workflow

1. **Verifizierung**: Klick auf "Verify" → IGN eingeben (keine MCTiers-Validierung)
2. **Waitlist beitreten**: Klick auf "Enter Waitlist" → Server IP + Region eingeben
3. **Region-Rolle**: Automatisch zugewiesen basierend auf gewählter Region (EU/NA/AS-AU)
4. **Warten**: Warte bis ein Tester die Queue öffnet
5. **Queue beitreten**: Klick auf "Join the queue" wenn Queue geöffnet wird (@here Ping)
6. **Position sehen**: Queue aktualisiert sich automatisch jede Sekunde

### Tester-Workflow

1. **Queue öffnen**: `/queue open` - Erstellt Queue-Panel + @here Ping
2. **Spieler pullen**: `/pull` um erste Person aus Queue zu ziehen
3. **Ticket**: Automatisch erstelltes Thread-Ticket mit allen Infos
4. **Test durchführen**: Im Ticket-Thread
5. **Ergebnis posten**: `/result @Spieler earned_rank:LT3` - Professionelles Result-Embed (previous_rank ist optional)
6. **Queue schließen**: `/queue close` - Löscht Queue-Panel

## Befehle

| Befehl | Beschreibung | Berechtigung |
|--------|-------------|--------------|
| `/setup type:waitlist` | Erstelle Waitlist Panel | Administrator |
| `/queue open` | Öffne Queue (erstellt Panel + @here Ping) | Tester oder Admin |
| `/queue close` | Schließe Queue (löscht Panel) | Tester oder Admin |
| `/pull` | Ziehe ersten Spieler aus Queue in Ticket | Tester oder Admin |
| `/result @user earned:Y` | Poste Tier Test Ergebnis (previous optional) | Tester oder Admin |
| `/close @user tier:X` | Schließe Tier Test ab (alt, verwende /result) | Tester oder Admin |

## Technologie

- **Discord.js v14**: Moderne Discord Bot Library
- **MCTiers API**: Minecraft PvP Tier Validierung
- **Node.js**: Runtime Environment
- **Axios**: HTTP Client für API Requests

## Support

Bei Fragen oder Problemen, erstelle ein Issue oder kontaktiere den Bot-Entwickler.
