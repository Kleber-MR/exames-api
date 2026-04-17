import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { DocumentosService } from './documentos.service';
import { CreateDocumentoDto } from './dto/create-documento.dto';

@Controller('documentos')
export class DocumentosController {
  constructor(private readonly documentosService: DocumentosService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateDocumentoDto) {
    return this.documentosService.create(dto);
  }

  @Get(':codigoPedido')
  findByCodigoPedido(
    @Param('codigoPedido', ParseIntPipe) codigoPedido: number,
  ) {
    return this.documentosService.findByCodigoPedido(codigoPedido);
  }
}
