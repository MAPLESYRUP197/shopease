import { IsInt, IsNotEmpty, IsString, Length, Min } from 'class-validator';

export class CreateProductDto {
  @IsString()
  @Length(2, 120)
  name: string;

  @IsInt()
  @Min(1)
  priceCents: number;

  @IsString()
  @IsNotEmpty()
  accent: string;

  @IsInt()
  @Min(0)
  stock: number;
}
