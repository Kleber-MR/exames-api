import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { PedidosModule } from './modules/pedidos/pedidos.module';
import { DocumentosModule } from './modules/documentos/documentos.module';
import { ExamesModule } from './modules/exames/exames.module';

@Module({
  imports: [PrismaModule, PedidosModule, DocumentosModule, ExamesModule],
})
export class AppModule {}
