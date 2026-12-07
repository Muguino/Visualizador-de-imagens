const { Router } = require("express");
const controller = require("../controllers/favoritoController");

const router = Router();

router.get("/", controller.listar);
router.post("/", controller.criar);
router.delete("/", controller.removerTodos);
router.put("/ordem", controller.reordenar);

// "/lote" precisa vir antes de "/:id", senão "lote" seria lido como um id.
router.post("/lote", controller.criarLote);
router.delete("/lote", controller.removerLote);
router.delete("/:id", controller.remover);

module.exports = router;
