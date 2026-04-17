import { Test, TestingModule } from '@nestjs/testing';
import { DocumentosController } from './documentos.controller';
import { DocumentosService } from './documentos.service';
import { CreateDocumentoDto } from './dto/create-documento.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';

const mockDocumentosService = {
  create: jest.fn(),
  findByCodigoPedido: jest.fn(),
};

const dtoDocumento: CreateDocumentoDto = {
  CodigoDocumento: 251,
  CodigoPedido: 616,
  NomeDocumento: 'PEDIDO',
  Documento: 'base64',
};

const documentoResposta = {
  id: 1,
  codigoDocumento: 251,
  codigoPedido: 616,
  nomeDocumento: 'PEDIDO',
  documento: 'base64',
  integrado: false,
};

describe('DocumentosController', () => {
  let controller: DocumentosController;
  let service: typeof mockDocumentosService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentosController],
      providers: [
        { provide: DocumentosService, useValue: mockDocumentosService },
      ],
    }).compile();

    controller = module.get<DocumentosController>(DocumentosController);
    service = module.get(DocumentosService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('POST /documentos', () => {
    it('deve chamar service.create com o DTO e retornar o resultado', async () => {
      mockDocumentosService.create.mockResolvedValue(documentoResposta);

      const result = await controller.create(dtoDocumento);

      expect(service.create).toHaveBeenCalledWith(dtoDocumento);
      expect(service.create).toHaveBeenCalledTimes(1);
      expect(result).toEqual(documentoResposta);
    });

    it('deve propagar ConflictException quando documento é duplicado', async () => {
      mockDocumentosService.create.mockRejectedValue(
        new ConflictException('Documento já existe'),
      );

      await expect(controller.create(dtoDocumento)).rejects.toThrow(
        ConflictException,
      );
    });

    it('deve propagar NotFoundException quando pedido não existe', async () => {
      mockDocumentosService.create.mockRejectedValue(
        new NotFoundException('Pedido não encontrado'),
      );

      await expect(controller.create(dtoDocumento)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('GET /documentos/:codigoPedido', () => {
    it('deve chamar service.findByCodigoPedido e retornar lista', async () => {
      const documentos = [documentoResposta];
      mockDocumentosService.findByCodigoPedido.mockResolvedValue(documentos);

      const result = await controller.findByCodigoPedido(616);

      expect(service.findByCodigoPedido).toHaveBeenCalledWith(616);
      expect(service.findByCodigoPedido).toHaveBeenCalledTimes(1);
      expect(result).toEqual(documentos);
    });

    it('deve retornar lista vazia quando não há documentos', async () => {
      mockDocumentosService.findByCodigoPedido.mockResolvedValue([]);

      const result = await controller.findByCodigoPedido(999);

      expect(result).toEqual([]);
    });
  });
});
