import { IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CreateDocumentoDto {
  @IsInt()
  CodigoDocumento: number;

  @IsInt()
  CodigoPedido: number;

  @IsString()
  @IsNotEmpty()
  NomeDocumento: string;

  @IsString()
  @IsNotEmpty()
  Documento: string;
}
