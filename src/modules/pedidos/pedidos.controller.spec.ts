import { Test, TestingModule } from '@nestjs/testing';
import { PedidosController } from './pedidos.controller';
import { PedidosService } from './pedidos.service';
import { CreatePedidoDto } from './dto/create-pedido.dto';

// ─── Mock do PedidosService ───────────────────────────────────────────────────
const mockPedidosService = {
  create: jest.fn(),
  findOne: jest.fn(),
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

const pedidoResposta = {
  id: 1,
  codigoPedido: 616,
  nomePaciente: 'ALEFHER MONTONI DE ALMEIDA',
  integrado: false,
  exames: [],
  documentos: [],
};

// ─── Suite ────────────────────────────────────────────────────────────────────
describe('PedidosController', () => {
  let controller: PedidosController;
  let service: typeof mockPedidosService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PedidosController],
      providers: [{ provide: PedidosService, useValue: mockPedidosService }],
    }).compile();

    controller = module.get<PedidosController>(PedidosController);
    service = module.get(PedidosService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // ─── POST /pedidos ───────────────────────────────────────────────────────────
  describe('POST /pedidos', () => {
    it('deve chamar service.create com o DTO e retornar o resultado', async () => {
      mockPedidosService.create.mockResolvedValue(pedidoResposta);

      const result = await controller.create(dtoPedido);

      expect(service.create).toHaveBeenCalledWith(dtoPedido);
      expect(service.create).toHaveBeenCalledTimes(1);
      expect(result).toEqual(pedidoResposta);
    });

    it('deve propagar erro lançado pelo service', async () => {
      mockPedidosService.create.mockRejectedValue(new Error('Erro interno'));

      await expect(controller.create(dtoPedido)).rejects.toThrow(
        'Erro interno',
      );
    });
  });

  // ─── GET /pedidos/:codigoPedido ──────────────────────────────────────────────
  describe('GET /pedidos/:codigoPedido', () => {
    it('deve chamar service.findOne com o codigoPedido e retornar o resultado', async () => {
      mockPedidosService.findOne.mockResolvedValue(pedidoResposta);

      const result = await controller.findOne(616);

      expect(service.findOne).toHaveBeenCalledWith(616);
      expect(service.findOne).toHaveBeenCalledTimes(1);
      expect(result).toEqual(pedidoResposta);
    });

    it('deve retornar null quando pedido não existe', async () => {
      mockPedidosService.findOne.mockResolvedValue(null);

      const result = await controller.findOne(999);

      expect(result).toBeNull();
    });
  });
});
