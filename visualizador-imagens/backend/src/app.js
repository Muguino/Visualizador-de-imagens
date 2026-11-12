const express = require("express");
const cors = require("cors");
const favoritoRoutes = require("./routes/favoritoRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.get("/api/saude", (req, res) => res.json({ status: "ok" }));
app.use("/api/favoritos", favoritoRoutes);

app.use((req, res) => res.status(404).json({ erro: "Rota não encontrada." }));

// Tratamento central de erros: detalhes internos só vão para o log do servidor.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ erro: status < 500 ? err.message : "Erro interno do servidor." });
});

module.exports = app;
