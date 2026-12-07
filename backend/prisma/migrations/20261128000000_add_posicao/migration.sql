-- AlterTable
ALTER TABLE "favoritos" ADD COLUMN "posicao" INTEGER NOT NULL DEFAULT 0;

-- Preserva a ordem em que os favoritos já salvos foram criados
UPDATE "favoritos" SET "posicao" = "id";
