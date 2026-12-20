import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Order } from './order.entity';

// Snapshot of the product at purchase time, so later price changes don't alter past orders
@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  order: Order;

  @Column('uuid')
  productId: string;

  @Column({ length: 120 })
  productName: string;

  @Column({ type: 'int' })
  priceCents: number;

  @Column({ type: 'int' })
  quantity: number;
}
