import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ExamesService } from './exames.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateExameDto } from './dto/create-exame.dto';

const mockPrismaExames = {
  exame: {
    upsert: jest.fn(),
    findUnique: jest.fn(),
  },
  pedidoExame: {
    findFirst: jest.fn(),
  },
  pedido: {
    update: jest.fn(),
  },
  documento: {
    updateMany: jest.fn(),
  },
};

const dtoExame: CreateExameDto = {
  AccessionNumber: '930',
  NomePaciente: 'ALEFHER MONTONI DE ALMEIDA',
  Modalidade: 'CR',
  Status: 'NOVO',
};

describe('ExamesService', () => {
  let service: ExamesService;
  let prisma: typeof mockPrismaExames;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExamesService,
        { provide: PrismaService, useValue: mockPrismaExames },
      ],
    }).compile();

    service = module.get<ExamesService>(ExamesService);
    prisma = module.get(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ─── Cenário 4: Exame chega e vincula pedido + documentos ───────────────────
  describe('Cenário 4 — Exame chega referente a pedido existente', () => {
    it('deve marcar pedido como integrado e vincular documentos pendentes', async () => {
      const exame = { id: 1, accessionNumber: '930' };
      const pedido = {
        id: 1,
        codigoPedido: 616,
        integrado: false,
        documentos: [{ id: 1, integrado: false }],
      };

      prisma.exame.upsert.mockResolvedValue(exame);
      prisma.pedidoExame.findFirst.mockResolvedValue({
        exameId: 1,
        pedido,
      });
      prisma.pedido.update.mockResolvedValue({ ...pedido, integrado: true });
      prisma.documento.updateMany.mockResolvedValue({ count: 1 });

      await service.create(dtoExame);

      expect(prisma.pedido.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { integrado: true },
      });

      expect(prisma.documento.updateMany).toHaveBeenCalledWith({
        where: { codigoPedido: 616, integrado: false },
        data: { integrado: true },
      });
    });

    it('não deve atualizar documentos se não houver pendentes', async () => {
      const exame = { id: 1, accessionNumber: '930' };
      const pedido = {
        id: 1,
        codigoPedido: 616,
        integrado: false,
        documentos: [], // nenhum documento pendente
      };

      prisma.exame.upsert.mockResolvedValue(exame);
      prisma.pedidoExame.findFirst.mockResolvedValue({ exameId: 1, pedido });
      prisma.pedido.update.mockResolvedValue({ ...pedido, integrado: true });

      await service.create(dtoExame);

      expect(prisma.documento.updateMany).not.toHaveBeenCalled();
    });
  });

  // ─── Exame chega sem pedido correspondente ───────────────────────────────────
  describe('Exame chega sem pedido correspondente', () => {
    it('deve retornar exame sem alterar pedidos', async () => {
      const exame = { id: 1, accessionNumber: '930' };

      prisma.exame.upsert.mockResolvedValue(exame);
      prisma.pedidoExame.findFirst.mockResolvedValue(null);

      const result = await service.create(dtoExame);

      expect(prisma.pedido.update).not.toHaveBeenCalled();
      expect(result).toEqual(exame);
    });
  });

  // ─── findOne ─────────────────────────────────────────────────────────────────
  describe('findOne', () => {
    it('deve retornar exame com pedidos relacionados', async () => {
      const exame = {
        id: 1,
        accessionNumber: '930',
        pedidos: [{ pedido: { codigoPedido: 616 } }],
      };

      prisma.exame.findUnique.mockResolvedValue(exame);

      const result = await service.findOne('930');

      expect(result).toEqual(exame);
    });

    it('deve lançar NotFoundException quando exame não existe', async () => {
      prisma.exame.findUnique.mockResolvedValue(null);

      await expect(service.findOne('999')).rejects.toThrow(NotFoundException);
    });
  });
});
