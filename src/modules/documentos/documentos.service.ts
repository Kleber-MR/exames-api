import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateDocumentoDto } from './dto/create-documento.dto';

@Injectable()
export class DocumentosService {
  private readonly logger = new Logger(DocumentosService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateDocumentoDto) {
    this.logger.log(
      `Recebendo documento CodigoDocumento=${dto.CodigoDocumento} para CodigoPedido=${dto.CodigoPedido}`,
    );

    // Regra: não permitir duplicidade
    const duplicado = await this.prisma.documento.findUnique({
      where: {
        codigoDocumento_codigoPedido: {
          codigoDocumento: dto.CodigoDocumento,
          codigoPedido: dto.CodigoPedido,
        },
      },
    });

    if (duplicado) {
      throw new ConflictException(
        `Documento ${dto.CodigoDocumento} já existe para o pedido ${dto.CodigoPedido}.`,
      );
    }

    const pedido = await this.prisma.pedido.findUnique({
      where: { codigoPedido: dto.CodigoPedido },
      include: { exames: { include: { exame: true } } },
    });

    if (!pedido) {
      throw new NotFoundException(`Pedido ${dto.CodigoPedido} não encontrado.`);
    }

    const documento = await this.prisma.documento.create({
      data: {
        codigoDocumento: dto.CodigoDocumento,
        codigoPedido: dto.CodigoPedido,
        nomeDocumento: dto.NomeDocumento,
        documento: dto.Documento,
        integrado: pedido.integrado,
      },
    });

    if (pedido.integrado) {
      this.logger.log(
        `Pedido ${dto.CodigoPedido} já integrado. Documento ${dto.CodigoDocumento} vinculado automaticamente.`,
      );
    } else {
      this.logger.log(
        `Pedido ${dto.CodigoPedido} ainda não integrado. Documento ${dto.CodigoDocumento} salvo como pendente.`,
      );
    }

    return documento;
  }

  async findByCodigoPedido(codigoPedido: number) {
    return this.prisma.documento.findMany({
      where: { codigoPedido },
    });
  }
}
