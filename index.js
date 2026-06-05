const { spawn } = require("child_process");
const log = require("./core/logger/log.js");

let restarts = 0;

function startProject() {
  const child = spawn("node", ["AuraBot.js"], {
    cwd: __dirname,
    stdio: "inherit",
    shell: false
  });

  child.on("close", (code) => {
    if (code === 2 || code === 1) {
      restarts++;
      if (restarts > 10) {
        log.error("INDEX", "❌ Trop de redémarrages. Vérifiez les logs.");
        process.exit(1);
      }
      log.info("INDEX", `🔄 Redémarrage #${restarts} dans 5s...`);
      setTimeout(startProject, 5000);
    } else {
      log.warn("INDEX", `⚠️ Arrêt (code ${code})`);
      process.exit(code || 0);
    }
  });

  child.on("error", (err) => {
    log.error("INDEX", `❌ Erreur: ${err.message}`);
  });
}

startProject();
