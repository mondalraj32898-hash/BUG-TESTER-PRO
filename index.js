
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const ask = (q) => new Promise(resolve =>
  rl.question(q, resolve)
);

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState("session");

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    browser: ["BUG TESTER PRO", "Chrome", "1.0.0"]
  });

  if (!sock.authState.creds.registered) {
    const number = await ask(
      "Enter your WhatsApp number with country code: "
    );

    const code = await sock.requestPairingCode(
      number.replace(/\D/g, "")
    );

    console.log("YOUR PAIRING CODE:", code);
  }

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", ({ connection }) => {
    if (connection === "open") {
      console.log("BUG TESTER PRO ONLINE");
    }
    if (connection === "close") {
      console.log("Connection closed. Restarting...");
      startBot();
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const text = (
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      ""
    ).trim();

    const commands = {
      ".menu": "☠️ BUG TESTER PRO\n👻 .ghost\n😂 .joke\n🤖 .hacker\n📊 .status",
      ".ghost": "👻 BOO! A friendly ghost visited you!",
      ".joke": "😂 Why did the computer go to the doctor? It had a virus!",
      ".hacker": "💻 FAKE HACKER MODE ACTIVATED... Just a prank!",
      ".status": "🟢 BOT ONLINE\n⚡ Diagnostics ready."
    };

    if (commands[text.toLowerCase()]) {
      await sock.sendMessage(msg.key.remoteJid, {
        text: commands[text.toLowerCase()]
      });
    }
  });
}

startBot().catch(console.error);
