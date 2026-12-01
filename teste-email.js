require("dotenv").config();
const nodemailer = require("nodemailer");

const usuario = String(process.env.SMTP_USER || "").trim();
const senha = String(process.env.SMTP_PASS || "").replace(/\s+/g, "");
const remetente = String(
  process.env.SMTP_FROM || process.env.SMTP_USER || process.env.EMAIL_FROM || "",
).trim();

const variantes = [
  { nome: "587 STARTTLS", port: 587, secure: false },
  { nome: "465 SSL", port: 465, secure: true },
];

(async () => {
  console.log("SMTP_USER=", usuario, "| SMTP_FROM=", remetente);
  console.log(
    "SMTP_PASS presente:",
    senha ? `sim (${senha.length} caracteres)` : "NAO",
  );

  for (const v of variantes) {
    console.log("\nTestando", v.nome, "...");
    const transportador = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: v.port,
      secure: v.secure,
      auth: { user: usuario, pass: senha },
      tls: { rejectUnauthorized: false },
      connectionTimeout: 15000,
    });

    try {
      await transportador.verify();
      console.log("Autenticacao OK em", v.nome);
      const info = await transportador.sendMail({
        from: remetente,
        to: usuario,
        subject: "Teste de configuracao - Biblioteca de Obras",
        text:
          "Se voce recebeu este email, o envio do link de recuperacao de senha esta funcionando.",
      });
      console.log("Email de teste enviado. ID:", info.messageId);
      console.log("USE ESTA PORTA:", v.port, "secure:", v.secure);
      process.exit(0);
    } catch (erro) {
      console.error("Falhou em", v.nome, ":", erro.message);
      if (String(erro.code) === "EAUTH") {
        console.error(
          "Credenciais rejeitadas: SMTP_PASS precisa ser uma Senha de App do Gmail (16 caracteres, sem espacos).",
        );
        process.exit(1);
      }
    }
  }
  console.error("Nenhuma porta funcionou.");
  process.exit(1);
})();
