"use strict";
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  makeInMemoryStore,
  fetchLatestBaileysVersion,
  jidDecode,
  proto,
  getContentType,
  generateWAMessageFromContent,
  prepareWAMessageMedia
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const readline = require("readline");
const path = require("path");
const fs = require("fs-extra");
const gradient = require("gradient-string");
const log = require("./core/logger/log.js");

process.env.BLUEBIRD_W_FORGOTTEN_RETURN = 0;

const config = require("./config.json");
const configCommands = require("./configCommands.json");

// ═══════════════════════════════════════════════════════
//                   GLOBAL STATE
// ═══════════════════════════════════════════════════════
global.noobCore = {
  startTime: Date.now() - process.uptime() * 1000,
  commands: new Map(),
  eventCommands: new Map(),
  aliases: new Map(),
  ncReply: new Map(),
  ncReaction: new Map(),
  ncsetting: config,
  config,
  configCommands,
  envCommands: {},
  envEvents: {},
  envGlobal: {},
  waSocket: null,
  botID: null
};

global.db = {
  allThreadData: [],
  allUserData: [],
  allDashBoardData: [],
  allGlobalData: [],
  receivedTheFirstMessage: {}
};

global.client = {
  countDown: {},
  cache: {},
  database: { creatingThreadData: [], creatingUserData: [] },
  commandBanned: configCommands.commandBanned || []
};

global.temp = {
  createThreadData: [],
  createUserData: [],
  createThreadDataError: []
};

const utils = require("./utils.js");
global.utils = utils;

// ═══════════════════════════════════════════════════════
//                   TERMINAL BANNER
// ═══════════════════════════════════════════════════════
function printBanner() {
  const w = process.stdout.columns || 60;
  const line = "═".repeat(Math.min(w, 60));
  const ver = require("./package.json").version;

  console.log("\n" + gradient("#25D366", "#128C7E")(line));
  console.log(gradient("#25D366", "#00FF88")(
    "   █████╗ ██╗   ██╗██████╗  █████╗     ██████╗  ██████╗ ████████╗"
  ));
  console.log(gradient("#25D366", "#00FF88")(
    "  ██╔══██╗██║   ██║██╔══██╗██╔══██╗    ██╔══██╗██╔═══██╗╚══██╔══╝"
  ));
  console.log(gradient("#25D366", "#00FF88")(
    "  ███████║██║   ██║██████╔╝███████║    ██████╔╝██║   ██║   ██║   "
  ));
  console.log(gradient("#25D366", "#00FF88")(
    "  ██╔══██║██║   ██║██╔══██╗██╔══██║    ██╔══██╗██║   ██║   ██║   "
  ));
  console.log(gradient("#25D366", "#00FF88")(
    "  ██║  ██║╚██████╔╝██║  ██║██║  ██║    ██████╔╝╚██████╔╝   ██║   "
  ));
  console.log(gradient("#9F98E8", "#AFF6CF")(`\n  🌟 Aura Bot v${ver}  |  Préfixe: ${config.prefix}  |  WhatsApp`));
  console.log(gradient("#9F98E8", "#AFF6CF")(`  👑 Owner: ${config.ownerName}  |  ${config.ownerLink}`));
  console.log(gradient("#9F98E8", "#AFF6CF")(`  ⚡ Propulsé par Baileys — Compatible Termux`));
  console.log(gradient("#25D366", "#128C7E")(line) + "\n");
}

// ═══════════════════════════════════════════════════════
//               PAIRING CODE INPUT
// ═══════════════════════════════════════════════════════
function askPhoneNumber() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    console.log(gradient("#25D366", "#128C7E")("╔══════════════════════════════════════╗"));
    console.log(gradient("#25D366", "#00FF88")("║   🔗  CONNEXION PAR PAIRING CODE     ║"));
    console.log(gradient("#25D366", "#128C7E")("╚══════════════════════════════════════╝\n"));
    console.log("  Entrez votre numéro WhatsApp avec l'indicatif pays.");
    console.log(gradient("#ffcc00", "#ff9900")("  Exemple: 2250500525480  (sans + ni espaces)\n"));

    rl.question("  📱 Numéro: ", (number) => {
      rl.close();
      resolve(number.replace(/[^0-9]/g, "").trim());
    });
  });
}

// ═══════════════════════════════════════════════════════
//               BAILEYS API ADAPTER
// ═══════════════════════════════════════════════════════
function buildApiAdapter(sock, store, defaultJid) {

  // Helper: JID from number
  function toJid(id) {
    if (!id) return defaultJid;
    if (id.includes("@")) return id;
    return id.includes("-") ? `${id}@g.us` : `${id}@s.whatsapp.net`;
  }

  return {
    // sendMessage(content, threadID, callbackOrQuoteId?)
    sendMessage: async function (content, threadID, callbackOrQuoteId) {
      try {
        const jid = toJid(threadID || defaultJid);
        let sentMsg;

        if (typeof content === "string") {
          const msgObj = { text: content };
          // Quote reply
          if (typeof callbackOrQuoteId === "string") {
            const quoted = store.messages[jid]?.get(callbackOrQuoteId);
            if (quoted) msgObj.quoted = quoted;
          }
          sentMsg = await sock.sendMessage(jid, msgObj);
        } else if (content?.body) {
          sentMsg = await sock.sendMessage(jid, { text: content.body });
        } else if (content?.attachment) {
          sentMsg = await sock.sendMessage(jid, content.attachment);
        }

        const info = sentMsg ? { messageID: sentMsg.key.id, _key: sentMsg.key } : null;
        if (typeof callbackOrQuoteId === "function") callbackOrQuoteId(null, info);
        return info;
      } catch (err) {
        log.error("API.sendMessage", err.message);
        if (typeof callbackOrQuoteId === "function") callbackOrQuoteId(err, null);
        return null;
      }
    },

    reply: async function (content, threadID) {
      return this.sendMessage(content, threadID || defaultJid);
    },

    unsendMessage: async function (messageID, callback) {
      try {
        const jid = toJid(defaultJid);
        await sock.sendMessage(jid, { delete: { id: messageID, remoteJid: jid, fromMe: true } });
        if (callback) callback(null);
      } catch (err) {
        if (callback) callback(err);
      }
    },

    sendTypingIndicator: async function (threadID) {
      try {
        await sock.sendPresenceUpdate("composing", toJid(threadID || defaultJid));
      } catch {}
    },

    getUserInfo: async function (userID) {
      try {
        const jid = toJid(userID);
        const [result] = await sock.onWhatsApp(jid);
        return {
          [userID]: { name: result?.notify || userID, userID }
        };
      } catch {
        return { [userID]: { name: userID, userID } };
      }
    },

    getThreadInfo: async function (threadID) {
      try {
        const jid = toJid(threadID);
        const meta = await sock.groupMetadata(jid).catch(() => null);
        if (meta) {
          return {
            threadID,
            name: meta.subject,
            isGroup: true,
            participantIDs: meta.participants.map(p => p.id.split("@")[0])
          };
        }
        return { threadID, name: threadID, isGroup: false, participantIDs: [] };
      } catch {
        return { threadID, name: threadID, isGroup: false, participantIDs: [] };
      }
    },

    setMessageReaction: async function (emoji, messageID, callback, isUndo) {
      try {
        const jid = toJid(defaultJid);
        await sock.sendMessage(jid, {
          react: { text: isUndo ? "" : emoji, key: { id: messageID, remoteJid: jid } }
        });
        if (callback) callback(null);
      } catch (err) {
        if (callback) callback(err);
      }
    },

    sock,
    store
  };
}

// ═══════════════════════════════════════════════════════
//               MESSAGE HANDLER
// ═══════════════════════════════════════════════════════
async function handleMessage(sock, store, msg) {
  try {
    const msgType = getContentType(msg.message);
    if (!msgType || msgType === "protocolMessage" || msgType === "senderKeyDistributionMessage") return;

    // Extract text
    const body = (
      msg.message?.conversation ||
      msg.message?.extendedTextMessage?.text ||
      msg.message?.imageMessage?.caption ||
      msg.message?.videoMessage?.caption ||
      msg.message?.buttonsResponseMessage?.selectedButtonId ||
      msg.message?.listResponseMessage?.singleSelectReply?.selectedRowId ||
      ""
    );

    const jid = msg.key.remoteJid;
    const isGroup = jid.endsWith("@g.us");
    const senderJid = isGroup ? msg.key.participant : jid;
    const senderID = senderJid?.split("@")[0] || "";
    const threadID = jid;
    const messageID = msg.key.id;
    const fromMe = msg.key.fromMe;

    if (fromMe) return;
    if (!body) return;

    const { commands, aliases, ncReply, config } = global.noobCore;
    const prefix = config.prefix;
    const api = buildApiAdapter(sock, store, threadID);

    // ── ncReply handler ──
    const contextInfo = msg.message?.extendedTextMessage?.contextInfo;
    if (contextInfo?.stanzaId && ncReply.has(contextInfo.stanzaId)) {
      const replyData = ncReply.get(contextInfo.stanzaId);
      const cmd = commands.get(replyData.commandName) || commands.get(aliases.get(replyData.commandName));
      if (cmd && typeof cmd.ncReply === "function") {
        const event = { type: "message_reply", body, threadID, senderID, messageID, isGroup, _waMsg: msg };
        await cmd.ncReply({ api, event, args: body.split(" "), Reply: replyData });
        return;
      }
    }

    // ── Prefix check ──
    if (!body.startsWith(prefix)) return;

    const args = body.slice(prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();
    if (!commandName) return;

    const cmd = commands.get(commandName) || commands.get(aliases.get(commandName));
    if (!cmd) {
      if (!config.hideNotiMessage?.commandNotFound) {
        await api.sendMessage(`❌ Commande *"${commandName}"* introuvable.\n💡 Tapez *${prefix}help* pour la liste.`, threadID);
      }
      return;
    }

    // ── Role check ──
    const isOwner = config.creator.includes(senderID) || senderID === config.ownerNumber;
    const isAdminBot = config.adminBot?.includes(senderID);
    const role = isOwner ? 3 : isAdminBot ? 2 : 0;
    const cmdRole = cmd.config?.role || 0;
    const requiredRole = typeof cmdRole === "object" ? (cmdRole.ncStart || 0) : cmdRole;

    if (role < requiredRole) {
      const roleLabels = ["tout le monde", "admin groupe", "admin bot", "propriétaire"];
      await api.sendMessage(`⛔ Cette commande nécessite le rôle: *${roleLabels[requiredRole]}*`, threadID);
      return;
    }

    // ── Cooldown ──
    const countDown = cmd.config?.countDown || 0;
    const cdKey = `${commandName}_${senderID}`;
    if (global.client.countDown[cdKey]) {
      const remaining = Math.ceil((global.client.countDown[cdKey] - Date.now()) / 1000);
      if (remaining > 0) {
        await api.sendMessage(`⏳ Attendez *${remaining}s* avant de réutiliser *${prefix}${commandName}*.`, threadID);
        return;
      }
    }
    if (countDown > 0) global.client.countDown[cdKey] = Date.now() + countDown * 1000;

    // ── Execute ──
    log.info("CMD", `${commandName} | ${senderID} | ${isGroup ? "groupe" : "DM"}`);
    await api.sendPresenceUpdate?.("composing", threadID).catch(() => {});
    const event = { type: "message", body, threadID, senderID, messageID, isGroup, args: [...args], _waMsg: msg };
    await cmd.ncStart({ api, event, args, commandName, prefix });

  } catch (err) {
    log.error("HANDLER", err.message);
  }
}

// ═══════════════════════════════════════════════════════
//                    MAIN BOT START
// ═══════════════════════════════════════════════════════
async function startAuraBot() {
  printBanner();

  const sessionDir = path.join(__dirname, ".wa_session");
  fs.ensureDirSync(sessionDir);

  const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
  const { version } = await fetchLatestBaileysVersion();

  // In-memory store for message history (needed for replies)
  const store = makeInMemoryStore({ logger: pino({ level: "silent" }) });

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: "silent" }),
    printQRInTerminal: false, // Désactivé — on utilise le pairing code
    browser: ["Aura Bot", "Chrome", "1.0.0"],
    syncFullHistory: false,
    markOnlineOnConnect: true
  });

  store.bind(sock.ev);
  global.noobCore.waSocket = sock;

  // ── PAIRING CODE ──
  if (!sock.authState.creds.registered) {
    const phoneNumber = await askPhoneNumber();
    if (!phoneNumber || phoneNumber.length < 7) {
      log.error("PAIRING", "Numéro invalide. Redémarrez et réessayez.");
      process.exit(1);
    }

    await new Promise(r => setTimeout(r, 2000));

    try {
      const pairingCode = await sock.requestPairingCode(phoneNumber);
      const formatted = pairingCode.match(/.{1,4}/g)?.join("-") || pairingCode;

      console.log("\n" + gradient("#25D366", "#128C7E")("╔══════════════════════════════════════╗"));
      console.log(gradient("#25D366", "#00FF88")("║        🔑  VOTRE PAIRING CODE        ║"));
      console.log(gradient("#25D366", "#128C7E")("╚══════════════════════════════════════╝"));
      console.log("\n" + gradient("#ffcc00", "#ff6600")(`        ➤  ${formatted}  ◄`) + "\n");
      console.log("  📱 Sur WhatsApp:");
      console.log("     ⋮ Menu → Appareils connectés → Connexion avec numéro de téléphone");
      console.log("     Entrez ce code dans les 60 secondes.\n");
    } catch (err) {
      log.error("PAIRING", `Échec: ${err.message}`);
      process.exit(1);
    }
  }

  // ── EVENTS ──

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
    if (connection === "open") {
      const botJid = sock.user?.id || "";
      global.noobCore.botID = botJid.split(":")[0].split("@")[0];
      log.success("AURA BOT", `🌟 Connecté! Numéro: +${global.noobCore.botID}`);
      log.info("AURA BOT", `👑 Owner: ${config.ownerName} | Préfixe: ${config.prefix}`);

      // Load commands after connection
      await require("./core/login/loadScripts_wa.js")(sock, store);
    }

    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;
      log.warn("AURA BOT", `Déconnecté (code: ${code}). Reconnexion: ${shouldReconnect}`);

      if (shouldReconnect) {
        setTimeout(() => startAuraBot(), 5000);
      } else {
        log.error("AURA BOT", "Session expirée. Supprimez .wa_session/ et redémarrez.");
        process.exit(1);
      }
    }
  });

  // ── MESSAGES ──
  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;
    for (const msg of messages) {
      await handleMessage(sock, store, msg);
    }
  });

  // ── REACTIONS ──
  sock.ev.on("messages.reaction", async (reactions) => {
    for (const { key, reaction } of reactions) {
      try {
        const msgId = key.id;
        const { ncReaction, commands, aliases } = global.noobCore;
        if (!ncReaction.has(msgId)) continue;

        const reactionData = ncReaction.get(msgId);
        const cmd = commands.get(reactionData.commandName) || commands.get(aliases.get(reactionData.commandName));
        if (!cmd || typeof cmd.ncReaction !== "function") continue;

        const jid = key.remoteJid;
        const senderID = (key.participant || jid).split("@")[0];
        const api = buildApiAdapter(sock, store, jid);
        const event = { type: "message_reaction", reaction: reaction.text, messageID: msgId, threadID: jid, senderID, userID: senderID };
        await cmd.ncReaction({ api, event });
      } catch (err) {
        log.error("REACTION", err.message);
      }
    }
  });
}

startAuraBot().catch(err => {
  log.error("FATAL", err.message);
  console.error(err);
  process.exit(1);
});
