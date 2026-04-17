import { Test, TestingModule } from '@nestjs/testing';
import { PedidosService } from './pedidos.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePedidoDto } from './dto/create-pedido.dto';

// ─── Mock do PrismaService ────────────────────────────────────────────────────
const mockPrismaService = {
  pedido: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  exame: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  pedidoExame: {
    create: jest.fn(),
    findFirst: jest.fn(),
  },
};

// ─── Fixtures ─────────────────────────────────────────────────────────────────
const dtoPedido: CreatePedidoDto = {
  CodigoPedido: 616,
  NomePaciente: 'ALEFHER MONTONI DE ALMEIDA',
  DataNascimento: '19970601',
  Sexo: 'M',
  CodUnidade: 104,
  Exames: [
    {
      CodigoItemPedido: 930,
      AccessionNumber: '930',
      Modalidade: 'CR',
      NomeProcedimento: 'RX ANTEBRACO ESQUERDO',
    },
  ],
};

const pedidoCriado = {
  id: 1,
  codigoPedido: 616,
  nomePaciente: 'ALEFHER MONTONI DE ALMEIDA',
  dataNascimento: '19970601',
  sexo: 'M',
  codUnidade: 104,
  integrado: false,
  exames: [],
};

// ─── Suite ────────────────────────────────────────────────────────────────────
describe('PedidosService', () => {
  let service: PedidosService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PedidosService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<PedidosService>(PedidosService);
    prisma = module.get(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ─── Cenário 1: Pedido novo sem exame correspondente ────────────────────────
  describe('Cenário 1 — Pedido novo sem exame correspondente', () => {
    it('deve criar pedido com integrado=false quando não existe exame', async () => {
      prisma.pedido.findUnique.mockResolvedValue(null);
      prisma.exame.findMany.mockResolvedValue([]);
      prisma.pedido.create.mockResolvedValue({
        ...pedidoCriado,
        integrado: false,
      });

      const result = await service.create(dtoPedido);

      expect(prisma.pedido.findUnique).toHaveBeenCalledWith({
        where: { codigoPedido: 616 },
        include: { exames: true },
      });
      expect(prisma.pedido.create).toHaveBeenCalled();
      expect(result.integrado).toBe(false);
    });
  });

  // ─── Cenário 2: Pedido novo com exame já existente ──────────────────────────
  describe('Cenário 2 — Pedido novo com exame já existente', () => {
    it('deve criar pedido com integrado=true quando exame já existe', async () => {
      const exameExistente = {
        id: 1,
        accessionNumber: '930',
        nomePaciente: 'ALEFHER MONTONI DE ALMEIDA',
        modalidade: 'CR',
        status: 'NOVO',
      };

      prisma.pedido.findUnique.mockResolvedValue(null);
      prisma.exame.findMany.mockResolvedValue([exameExistente]);
      prisma.pedido.create.mockResolvedValue({
        ...pedidoCriado,
        integrado: true,
      });

      const result = await service.create(dtoPedido);

      expect(prisma.exame.findMany).toHaveBeenCalledWith({
        where: { accessionNumber: { in: ['930'] } },
      });
      expect(result.integrado).toBe(true);
    });
  });

  // ─── Cenário 5: Pedido existente com novo exame ─────────────────────────────
  describe('Cenário 5 — Pedido existente recebe novo exame', () => {
    it('deve adicionar apenas o exame novo sem duplicar os existentes', async () => {
      const pedidoExistente = {
        ...pedidoCriado,
        exames: [{ codigoItemPedido: 930, exameId: 1 }],
      };

      const dtoComDoisExames: CreatePedidoDto = {
        ...dtoPedido,
        Exames: [
          ...dtoPedido.Exames,
          {
            CodigoItemPedido: 931,
            AccessionNumber: '931',
            Modalidade: 'CR',
            NomeProcedimento: 'RX TORAX',
          },
        ],
      };

      prisma.pedido.findUnique
        .mockResolvedValueOnce(pedidoExistente) // primeira chamada: pedido existe
        .mockResolvedValueOnce({
          // segunda chamada: findOne no final
          ...pedidoExistente,
          exames: [{ codigoItemPedido: 930 }, { codigoItemPedido: 931 }],
        });

      prisma.exame.findUnique.mockResolvedValue(null);
      prisma.exame.create.mockResolvedValue({ id: 2, accessionNumber: '931' });
      prisma.pedidoExame.create.mockResolvedValue({});

      await service.create(dtoComDoisExames);

      // Apenas 1 novo exame deve ter sido criado (CodigoItemPedido=931)
      expect(prisma.pedidoExame.create).toHaveBeenCalledTimes(1);
      expect(prisma.pedidoExame.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ codigoItemPedido: 931 }),
        }),
      );
    });

    it('não deve criar nenhum exame quando todos já existem no pedido', async () => {
      const pedidoExistente = {
        ...pedidoCriado,
        exames: [{ codigoItemPedido: 930, exameId: 1 }],
      };

      prisma.pedido.findUnique.mockResolvedValue(pedidoExistente);

      const result = await service.create(dtoPedido);

      expect(prisma.pedidoExame.create).not.toHaveBeenCalled();
      expect(result).toEqual(pedidoExistente);
    });
  });

  // ─── findOne ────────────────────────────────────────────────────────────────
  describe('findOne', () => {
    it('deve retornar pedido com exames e documentos', async () => {
      const pedidoCompleto = {
        ...pedidoCriado,
        exames: [{ id: 1, exame: { accessionNumber: '930' } }],
        documentos: [],
      };

      prisma.pedido.findUnique.mockResolvedValue(pedidoCompleto);

      const result = await service.findOne(616);

      expect(prisma.pedido.findUnique).toHaveBeenCalledWith({
        where: { codigoPedido: 616 },
        include: {
          exames: { include: { exame: true } },
          documentos: true,
        },
      });
      expect(result).toEqual(pedidoCompleto);
    });
  });
});
