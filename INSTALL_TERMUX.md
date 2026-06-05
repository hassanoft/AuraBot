# 📱 Installation Aura Bot sur Termux (Android)

> 👑 **Propriétaire:** H$Λ — https://wa.me/2250500525480

---

## 🔧 Étape 1 — Préparer Termux

Ouvre **Termux** et exécute ces commandes une par une :

```bash
# Mettre à jour les paquets
pkg update -y && pkg upgrade -y

# Installer les outils nécessaires
pkg install -y nodejs-lts git python make clang

# Vérifier Node.js (doit être >= 20)
node -v
npm -v
```

---

## 📁 Étape 2 — Copier le bot

### Option A — Depuis une clé USB / téléphone
```bash
# Autoriser l'accès au stockage Termux
termux-setup-storage

# Copier le bot (adapter le chemin)
cp /sdcard/Download/AuraBot_WhatsApp.zip ~/
cd ~
unzip AuraBot_WhatsApp.zip
cd AuraBot
```

### Option B — Depuis Git (si publié)
```bash
git clone https://github.com/TON_REPO/AuraBot.git
cd AuraBot
```

---

## 📦 Étape 3 — Installer les dépendances

```bash
# Dans le dossier AuraBot
npm install

# Si erreur avec sharp ou canvas, les ignorer sont optionnels:
npm install --ignore-scripts
```

> ⚠️ L'installation peut prendre 5-10 minutes sur mobile. Soyez patient.

---

## ⚙️ Étape 4 — Configurer le bot

Ouvre `config.json` et modifie :

```bash
nano config.json
```

Paramètres importants :
```json
{
  "ownerNumber": "2250500525480",
  "prefix": "/",
  "timeZone": "Africa/Abidjan"
}
```

Sauvegarde : **Ctrl+X → Y → Entrée**

---

## 🚀 Étape 5 — Démarrer le bot

```bash
npm start
```

### Ce qui se passe :

1. Le bot demande ton **numéro WhatsApp** :
   ```
   📱 Numéro: 2250500525480
   ```

2. Un **Pairing Code** s'affiche, ex :
   ```
   ➤  ABCD-EFGH  ◄
   ```

3. Sur ton **autre téléphone WhatsApp** (le compte du bot) :
   - ⋮ → **Appareils connectés**
   - → **Connexion avec numéro de téléphone**
   - → Entre le code affiché

4. ✅ **Connecté !**

---

## 🔁 Garder le bot actif en arrière-plan

```bash
# Installer tmux (session persistante)
pkg install tmux

# Créer une session
tmux new -s aurabot

# Démarrer le bot dans la session
npm start

# Détacher la session (le bot continue)
# Appuie sur: Ctrl+B puis D

# Reprendre la session plus tard
tmux attach -t aurabot
```

---

## 🔄 Réinitialiser la session

Si le bot se déconnecte ou la session expire :

```bash
rm -rf .wa_session
npm start
```

Refais le pairing code.

---

## ❓ Problèmes fréquents

| Problème | Solution |
|---|---|
| `node: command not found` | `pkg install nodejs-lts` |
| `npm ERR! gyp` | `pkg install python make clang` |
| Pairing code invalide | Attends 60s et redémarre |
| Bot déconnecté | `rm -rf .wa_session && npm start` |
| Erreur `canvas` | Normal sur Termux, ignoré |

---

## 📋 Commandes utiles

```
/help          → Liste toutes les commandes
/info          → Infos du bot
/uptime        → Ping et uptime
/owner         → Contact propriétaire
/eval <code>   → Exécuter du JS (owner)
/shell <cmd>   → Terminal (owner)
```

---

👑 **H$Λ** — https://wa.me/2250500525480
