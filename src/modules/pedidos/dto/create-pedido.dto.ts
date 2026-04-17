import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ExamePedidoDto {
  @IsInt()
  CodigoItemPedido: number;

  @IsString()
  @IsNotEmpty()
  AccessionNumber: string;

  @IsString()
  @IsNotEmpty()
  Modalidade: string;

  @IsString()
  @IsNotEmpty()
  NomeProcedimento: string;
}

export class CreatePedidoDto {
  @IsInt()
  CodigoPedido: number;

  @IsString()
  @IsNotEmpty()
  NomePaciente: string;

  @IsString()
  @IsNotEmpty()
  DataNascimento: string;

  @IsString()
  @IsNotEmpty()
  Sexo: string;

  @IsInt()
  CodUnidade: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExamePedidoDto)
  Exames: ExamePedidoDto[];
}
