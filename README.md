# 🌟 Aura Bot — Bot WhatsApp

> Bot WhatsApp puissant avec commandes modulaires  
> 👑 **Propriétaire:** H$Λ  
> 🔗 **Contact:** https://wa.me/2250500525480

---

## 📋 Prérequis

- **Node.js** v18 ou supérieur
- **npm** v8+
- Un compte **WhatsApp** actif

---

## ⚡ Installation

```bash
# 1. Cloner / extraire le projet
cd AuraBot

# 2. Installer les dépendances
npm install

# 3. Démarrer le bot
npm start
```

---

## 🔑 Connexion

Au premier démarrage, un **QR Code** s'affiche dans le terminal.  
Scannez-le avec WhatsApp sur votre téléphone :

> **WhatsApp** → ⋮ Menu → *Appareils connectés* → *Connecter un appareil*

La session est sauvegardée automatiquement dans `.wa_session/`.  
Les prochains démarrages ne nécessitent plus de scan.

---

## ⚙️ Configuration (`config.json`)

| Paramètre | Description | Valeur par défaut |
|---|---|---|
| `prefix` | Préfixe des commandes | `/` |
| `ownerName` | Nom du propriétaire | `H$Λ` |
| `ownerNumber` | Numéro WhatsApp du propriétaire | `2250500525480` |
| `ownerLink` | Lien WhatsApp du propriétaire | `https://wa.me/2250500525480` |
| `nickNameBot` | Nom affiché du bot | `🌟 Aura Bot ✨` |
| `adminBot` | Liste des admins (numéros) | `[]` |
| `language` | Langue (`en` ou `fr`) | `en` |
| `timeZone` | Fuseau horaire | `Africa/Abidjan` |

---

## 📦 Commandes disponibles

| Commande | Description | Rôle |
|---|---|---|
| `/help` | Liste toutes les commandes | Tous |
| `/info` | Infos du bot | Tous |
| `/uptime` | Uptime et ping | Tous |
| `/owner` | Contact propriétaire | Tous |
| `/eval <code>` | Évaluer du JS | Propriétaire |
| `/shell <cmd>` | Commandes terminal | Propriétaire |
| `/session` | Infos session WA | Propriétaire |

> Et bien d'autres dans `scripts/cmds/`

---

## 📁 Structure du projet

```
AuraBot/
├── AuraBot.js          ← Point d'entrée principal (WhatsApp)
├── index.js            ← Lanceur avec auto-restart
├── config.json         ← Configuration principale
├── configCommands.json ← Config des commandes
├── core/
│   ├── login/
│   │   └── loadScripts_wa.js  ← Chargeur de scripts WhatsApp
│   ├── logger/          ← Système de logs
│   └── database/        ← Base de données SQLite/MongoDB
├── scripts/
│   ├── cmds/            ← Toutes les commandes
│   └── events/          ← Événements automatiques
└── .wa_session/         ← Session WhatsApp (auto-générée)
```

---

## 🔧 Ajouter une commande

Créez un fichier `.js` dans `scripts/cmds/<categorie>/` :

```js
module.exports = {
  config: {
    name: "macommande",
    author: "H$Λ",
    countDown: 5,   // cooldown en secondes
    role: 0,        // 0=tous, 2=admin, 3=propriétaire
    category: "utility",
    guide: { en: "{prefix}macommande [args]" }
  },

  ncStart: async function({ api, event, args }) {
    return api.sendMessage("Hello depuis Aura Bot! 🌟", event.threadID);
  }
};
```

---

## 🛡️ Rôles

| Niveau | Description |
|---|---|
| `0` | Tout le monde |
| `1` | Admin du groupe |
| `2` | Admin du bot |
| `3` | Propriétaire uniquement |

---

## 👑 Propriétaire

**H$Λ** — https://wa.me/2250500525480

---

*Aura Bot — Propulsé par whatsapp-web.js*
