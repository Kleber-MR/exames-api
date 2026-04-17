import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateExameDto } from './dto/create-exame.dto';

@Injectable()
export class ExamesService {
  private readonly logger = new Logger(ExamesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateExameDto) {
    this.logger.log(`Chegada de exame AccessionNumber=${dto.AccessionNumber}`);

    // Upsert: cria ou atualiza o exame
    const exame = await this.prisma.exame.upsert({
      where: { accessionNumber: dto.AccessionNumber },
      update: { status: dto.Status, nomePaciente: dto.NomePaciente },
      create: {
        accessionNumber: dto.AccessionNumber,
        nomePaciente: dto.NomePaciente,
        modalidade: dto.Modalidade,
        status: dto.Status,
      },
    });

    // Busca pedidoExame com mesmo AccessionNumber
    const pedidoExame = await this.prisma.pedidoExame.findFirst({
      where: { exameId: exame.id },
      include: { pedido: { include: { documentos: true } } },
    });

    if (!pedidoExame) {
      this.logger.log(
        `Nenhum pedido encontrado para AccessionNumber=${dto.AccessionNumber}`,
      );
      return exame;
    }

    const pedido = pedidoExame.pedido;

    // Marca pedido como integrado
    await this.prisma.pedido.update({
      where: { id: pedido.id },
      data: { integrado: true },
    });

    this.logger.log(`Pedido ${pedido.codigoPedido} marcado como integrado.`);

    // Vincula documentos pendentes
    const documentosPendentes = pedido.documentos.filter((d) => !d.integrado);

    if (documentosPendentes.length > 0) {
      await this.prisma.documento.updateMany({
        where: {
          codigoPedido: pedido.codigoPedido,
          integrado: false,
        },
        data: { integrado: true },
      });

      this.logger.log(
        `${documentosPendentes.length} documento(s) vinculado(s) ao pedido ${pedido.codigoPedido}.`,
      );
    }

    return exame;
  }

  async findOne(accessionNumber: string) {
    const exame = await this.prisma.exame.findUnique({
      where: { accessionNumber },
      include: {
        pedidos: {
          include: { pedido: true },
        },
      },
    });

    if (!exame) {
      throw new NotFoundException(
        `Exame com AccessionNumber=${accessionNumber} não encontrado.`,
      );
    }

    return exame;
  }
}
