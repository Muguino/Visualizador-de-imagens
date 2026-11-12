const { PrismaClient } = require("@prisma/client");

// Instância única do client, reutilizada por todos os controllers.
module.exports = new PrismaClient();
