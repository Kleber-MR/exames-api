import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePedidoDto } from './dto/create-pedido.dto';

@Injectable()
export class PedidosService {
  private readonly logger = new Logger(PedidosService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePedidoDto) {
    this.logger.log(`Recebendo pedido CodigoPedido=${dto.CodigoPedido}`);

    const pedidoExistente = await this.prisma.pedido.findUnique({
      where: { codigoPedido: dto.CodigoPedido },
      include: { exames: true },
    });

    if (pedidoExistente) {
      return this.adicionarNovosExames(pedidoExistente, dto);
    }

    return this.criarNovoPedido(dto);
  }

  async findOne(codigoPedido: number) {
    return this.prisma.pedido.findUnique({
      where: { codigoPedido },
      include: {
        exames: {
          include: { exame: true },
        },
        documentos: true,
      },
    });
  }

  // ─── Privados ────────────────────────────────────────────────────────────

  private async criarNovoPedido(dto: CreatePedidoDto) {
    // Verifica se já existe exame com algum AccessionNumber do pedido
    const accessionNumbers = dto.Exames.map((e) => e.AccessionNumber);

    const examesExistentes = await this.prisma.exame.findMany({
      where: { accessionNumber: { in: accessionNumbers } },
    });

    const exameMap = new Map(
      examesExistentes.map((e) => [e.accessionNumber, e]),
    );

    const integrado = examesExistentes.length > 0;

    const pedido = await this.prisma.pedido.create({
      data: {
        codigoPedido: dto.CodigoPedido,
        nomePaciente: dto.NomePaciente,
        dataNascimento: dto.DataNascimento,
        sexo: dto.Sexo,
        codUnidade: dto.CodUnidade,
        integrado,
        exames: {
          create: dto.Exames.map((exame) => {
            const exameExistente = exameMap.get(exame.AccessionNumber);
            return {
              codigoItemPedido: exame.CodigoItemPedido,
              nomeProcedimento: exame.NomeProcedimento,
              exame: exameExistente
                ? { connect: { id: exameExistente.id } }
                : {
                    create: {
                      accessionNumber: exame.AccessionNumber,
                      nomePaciente: dto.NomePaciente,
                      modalidade: exame.Modalidade,
                      status: 'PENDENTE',
                    },
                  },
            };
          }),
        },
      },
      include: { exames: { include: { exame: true } } },
    });

    this.logger.log(
      `Pedido ${pedido.codigoPedido} criado. Integrado=${pedido.integrado}`,
    );

    return pedido;
  }

  private async adicionarNovosExames(
    pedidoExistente: any,
    dto: CreatePedidoDto,
  ) {
    const codigosExistentes = new Set(
      pedidoExistente.exames.map((pe: any) => pe.codigoItemPedido),
    );

    const novosExames = dto.Exames.filter(
      (e) => !codigosExistentes.has(e.CodigoItemPedido),
    );

    if (novosExames.length === 0) {
      this.logger.log(
        `Pedido ${dto.CodigoPedido} já possui todos os exames. Nenhum adicionado.`,
      );
      return pedidoExistente;
    }

    for (const exame of novosExames) {
      let exameDb = await this.prisma.exame.findUnique({
        where: { accessionNumber: exame.AccessionNumber },
      });

      if (!exameDb) {
        exameDb = await this.prisma.exame.create({
          data: {
            accessionNumber: exame.AccessionNumber,
            nomePaciente: dto.NomePaciente,
            modalidade: exame.Modalidade,
            status: 'PENDENTE',
          },
        });
      }

      await this.prisma.pedidoExame.create({
        data: {
          codigoItemPedido: exame.CodigoItemPedido,
          nomeProcedimento: exame.NomeProcedimento,
          pedidoId: pedidoExistente.id,
          exameId: exameDb.id,
        },
      });
    }

    this.logger.log(
      `Pedido ${dto.CodigoPedido}: ${novosExames.length} novo(s) exame(s) adicionado(s).`,
    );

    return this.findOne(dto.CodigoPedido);
  }
}
