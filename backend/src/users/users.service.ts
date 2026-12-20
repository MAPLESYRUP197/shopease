import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { LoginDto } from './dto/login.dto';
import { SignupDto } from './dto/signup.dto';
import { User } from './user.entity';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  async signup(dto: SignupDto): Promise<PublicUser> {
    const email = dto.email.toLowerCase();
    if (await this.users.findOneBy({ email })) {
      throw new ConflictException('An account with this email already exists');
    }
    const user = await this.users.save(
      this.users.create({
        name: dto.name,
        email,
        passwordHash: await bcrypt.hash(dto.password, 10),
      }),
    );
    return this.toPublic(user);
  }

  async login(dto: LoginDto): Promise<PublicUser> {
    const user = await this.users.findOne({
      where: { email: dto.email.toLowerCase() },
      select: { id: true, name: true, email: true, passwordHash: true },
    });
    // Same message for unknown email and wrong password, to avoid account enumeration
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.toPublic(user);
  }

  private toPublic(user: User): PublicUser {
    return { id: user.id, name: user.name, email: user.email };
  }
}
