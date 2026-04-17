import { IsNotEmpty, IsString } from 'class-validator';

export class CreateExameDto {
  @IsString()
  @IsNotEmpty()
  AccessionNumber: string;

  @IsString()
  @IsNotEmpty()
  NomePaciente: string;

  @IsString()
  @IsNotEmpty()
  Modalidade: string;

  @IsString()
  @IsNotEmpty()
  Status: string;
}
