import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 120 })
  name: string;

  // Money is stored as integer cents to avoid floating point errors
  @Column({ type: 'int' })
  priceCents: number;

  // Bootstrap background class used for the product tile
  @Column({ length: 60 })
  accent: string;

  @Column({ type: 'int', default: 0 })
  stock: number;
}
