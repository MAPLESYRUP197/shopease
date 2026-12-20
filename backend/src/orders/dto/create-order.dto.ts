import { IsUUID, Length, Matches } from 'class-validator';

export class CreateOrderDto {
  @IsUUID()
  cartId: string;

  @Length(2, 100)
  fullName: string;

  @Length(5, 200)
  address: string;

  @Length(2, 80)
  city: string;

  @Matches(/^[A-Za-z0-9 -]{3,10}$/, { message: 'postalCode must be 3-10 letters, digits, spaces or dashes' })
  postalCode: string;
}
