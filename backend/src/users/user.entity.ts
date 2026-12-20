import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 80 })
  name: string;

  @Column({ length: 255, unique: true })
  email: string;

  // Never returned to clients: hashed with bcrypt and excluded from default selects
  @Column({ name: 'password_hash', select: false })
  passwordHash: string;

  @CreateDateColumn()
  createdAt: Date;
}
