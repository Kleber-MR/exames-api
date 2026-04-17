import { Test, TestingModule } from '@nestjs/testing';
import { ExamesController } from './exames.controller';
import { ExamesService } from './exames.service';
import { CreateExameDto } from './dto/create-exame.dto';
import { NotFoundException } from '@nestjs/common';

const mockExamesService = {
  create: jest.fn(),
  findOne: jest.fn(),
};

const dtoExame: CreateExameDto = {
  AccessionNumber: '930',
  NomePaciente: 'ALEFHER MONTONI DE ALMEIDA',
  Modalidade: 'CR',
  Status: 'NOVO',
};

const exameResposta = {
  id: 1,
  accessionNumber: '930',
  nomePaciente: 'ALEFHER MONTONI DE ALMEIDA',
  modalidade: 'CR',
  status: 'NOVO',
};

describe('ExamesController', () => {
  let controller: ExamesController;
  let service: typeof mockExamesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExamesController],
      providers: [{ provide: ExamesService, useValue: mockExamesService }],
    }).compile();

    controller = module.get<ExamesController>(ExamesController);
    service = module.get(ExamesService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('POST /exames', () => {
    it('deve chamar service.create com o DTO e retornar o resultado', async () => {
      mockExamesService.create.mockResolvedValue(exameResposta);

      const result = await controller.create(dtoExame);

      expect(service.create).toHaveBeenCalledWith(dtoExame);
      expect(service.create).toHaveBeenCalledTimes(1);
      expect(result).toEqual(exameResposta);
    });

    it('deve propagar erro lançado pelo service', async () => {
      mockExamesService.create.mockRejectedValue(new Error('Erro interno'));

      await expect(controller.create(dtoExame)).rejects.toThrow('Erro interno');
    });
  });

  describe('GET /exames/:accessionNumber', () => {
    it('deve chamar service.findOne e retornar o exame', async () => {
      mockExamesService.findOne.mockResolvedValue(exameResposta);

      const result = await controller.findOne('930');

      expect(service.findOne).toHaveBeenCalledWith('930');
      expect(service.findOne).toHaveBeenCalledTimes(1);
      expect(result).toEqual(exameResposta);
    });

    it('deve propagar NotFoundException quando exame não existe', async () => {
      mockExamesService.findOne.mockRejectedValue(
        new NotFoundException('Exame não encontrado'),
      );

      await expect(controller.findOne('999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
