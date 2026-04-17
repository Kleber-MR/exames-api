-- CreateTable
CREATE TABLE "Pedido" (
    "id" SERIAL NOT NULL,
    "codigoPedido" INTEGER NOT NULL,
    "nomePaciente" TEXT NOT NULL,
    "dataNascimento" TEXT NOT NULL,
    "sexo" TEXT NOT NULL,
    "codUnidade" INTEGER NOT NULL,
    "integrado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Exame" (
    "id" SERIAL NOT NULL,
    "accessionNumber" TEXT NOT NULL,
    "nomePaciente" TEXT NOT NULL,
    "modalidade" TEXT NOT NULL,
    "status" TEXT NOT NULL,

    CONSTRAINT "Exame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoExame" (
    "id" SERIAL NOT NULL,
    "codigoItemPedido" INTEGER NOT NULL,
    "nomeProcedimento" TEXT NOT NULL,
    "pedidoId" INTEGER NOT NULL,
    "exameId" INTEGER NOT NULL,

    CONSTRAINT "PedidoExame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Documento" (
    "id" SERIAL NOT NULL,
    "codigoDocumento" INTEGER NOT NULL,
    "codigoPedido" INTEGER NOT NULL,
    "nomeDocumento" TEXT NOT NULL,
    "documento" TEXT NOT NULL,
    "integrado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Documento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_codigoPedido_key" ON "Pedido"("codigoPedido");

-- CreateIndex
CREATE UNIQUE INDEX "Exame_accessionNumber_key" ON "Exame"("accessionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "PedidoExame_codigoItemPedido_pedidoId_key" ON "PedidoExame"("codigoItemPedido", "pedidoId");

-- CreateIndex
CREATE UNIQUE INDEX "Documento_codigoDocumento_codigoPedido_key" ON "Documento"("codigoDocumento", "codigoPedido");

-- AddForeignKey
ALTER TABLE "PedidoExame" ADD CONSTRAINT "PedidoExame_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PedidoExame" ADD CONSTRAINT "PedidoExame_exameId_fkey" FOREIGN KEY ("exameId") REFERENCES "Exame"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Documento" ADD CONSTRAINT "Documento_codigoPedido_fkey" FOREIGN KEY ("codigoPedido") REFERENCES "Pedido"("codigoPedido") ON DELETE RESTRICT ON UPDATE CASCADE;
