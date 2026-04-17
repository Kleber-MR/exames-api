import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { DocumentosService } from './documentos.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateDocumentoDto } from './dto/create-documento.dto';

const mockPrismaService = {
  documento: {
    findUnique: jest.fn(),
    create: jest.fn(),
    findMany: jest.fn(),
    updateMany: jest.fn(),
  },
  pedido: {
    findUnique: jest.fn(),
  },
};

const dtoDocumento: CreateDocumentoDto = {
  CodigoDocumento: 251,
  CodigoPedido: 616,
  NomeDocumento: 'PEDIDO',
  Documento: 'base64',
};

describe('DocumentosService', () => {
  let service: DocumentosService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentosService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<DocumentosService>(DocumentosService);
    prisma = module.get(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ─── Cenário 3: Documento para pedido não integrado ─────────────────────────
  describe('Cenário 3 — Documento para pedido não integrado', () => {
    it('deve salvar documento com integrado=false quando pedido não está integrado', async () => {
      prisma.documento.findUnique.mockResolvedValue(null);
      prisma.pedido.findUnique.mockResolvedValue({
        id: 1,
        codigoPedido: 616,
        integrado: false,
        exames: [],
      });
      prisma.documento.create.mockResolvedValue({
        id: 1,
        ...dtoDocumento,
        codigoDocumento: dtoDocumento.CodigoDocumento,
        codigoPedido: dtoDocumento.CodigoPedido,
        nomeDocumento: dtoDocumento.NomeDocumento,
        documento: dtoDocumento.Documento,
        integrado: false,
      });

      const result = await service.create(dtoDocumento);

      expect(result.integrado).toBe(false);
    });
  });

  // ─── Documento para pedido já integrado ────────────────────────────────────
  describe('Documento para pedido já integrado', () => {
    it('deve salvar documento com integrado=true quando pedido já está integrado', async () => {
      prisma.documento.findUnique.mockResolvedValue(null);
      prisma.pedido.findUnique.mockResolvedValue({
        id: 1,
        codigoPedido: 616,
        integrado: true,
        exames: [{ id: 1, exame: { accessionNumber: '930' } }],
      });
      prisma.documento.create.mockResolvedValue({
        id: 1,
        integrado: true,
      });

      const result = await service.create(dtoDocumento);

      expect(result.integrado).toBe(true);
    });
  });

  // ─── Cenário 6: Documento duplicado ─────────────────────────────────────────
  describe('Cenário 6 — Documento duplicado', () => {
    it('deve lançar ConflictException quando documento já existe', async () => {
      prisma.documento.findUnique.mockResolvedValue({
        id: 1,
        codigoDocumento: 251,
        codigoPedido: 616,
      });

      await expect(service.create(dtoDocumento)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.documento.create).not.toHaveBeenCalled();
    });

    it('deve lançar NotFoundException quando pedido não existe', async () => {
      prisma.documento.findUnique.mockResolvedValue(null);
      prisma.pedido.findUnique.mockResolvedValue(null);

      await expect(service.create(dtoDocumento)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ─── findByCodigoPedido ──────────────────────────────────────────────────────
  describe('findByCodigoPedido', () => {
    it('deve retornar lista de documentos do pedido', async () => {
      const documentos = [{ id: 1, codigoPedido: 616 }];
      prisma.documento.findMany.mockResolvedValue(documentos);

      const result = await service.findByCodigoPedido(616);

      expect(prisma.documento.findMany).toHaveBeenCalledWith({
        where: { codigoPedido: 616 },
      });
      expect(result).toEqual(documentos);
    });
  });
});
