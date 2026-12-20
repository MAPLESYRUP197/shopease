import { IsEmail, Length, MaxLength, MinLength } from 'class-validator';

export class SignupDto {
  @Length(2, 80)
  name: string;

  @IsEmail()
  email: string;

  // bcrypt only uses the first 72 bytes, so cap the length
  @MinLength(8)
  @MaxLength(72)
  password: string;
}
