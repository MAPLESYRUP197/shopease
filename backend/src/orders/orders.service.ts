import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CartItem } from '../cart/cart-item.entity';
import { CartService } from '../cart/cart.service';
import { Product } from '../products/product.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderItem } from './order-item.entity';
import { Order } from './order.entity';

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly cart: CartService,
  ) {}

  async create(dto: CreateOrderDto): Promise<Order> {
    const cart = await this.cart.getCart(dto.cartId);
    if (cart.items.length === 0) {
      throw new BadRequestException('Your cart is empty');
    }

    // One transaction: stock check, stock decrement, order insert and cart clear
    // succeed together or not at all
    return this.dataSource.transaction(async (manager) => {
      const productRepo = manager.getRepository(Product);
      const orderItems: OrderItem[] = [];

      for (const line of cart.items) {
        const product = await productRepo.findOne({
          where: { id: line.productId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!product || product.stock < line.quantity) {
          throw new BadRequestException(`Not enough stock for ${line.name}`);
        }
        product.stock -= line.quantity;
        await productRepo.save(product);

        orderItems.push(
          manager.getRepository(OrderItem).create({
            productId: line.productId,
            productName: line.name,
            priceCents: line.priceCents,
            quantity: line.quantity,
          }),
        );
      }

      const order = manager.getRepository(Order).create({
        fullName: dto.fullName,
        address: dto.address,
        city: dto.city,
        postalCode: dto.postalCode,
        totalCents: cart.totalCents,
        items: orderItems,
      });
      const saved = await manager.getRepository(Order).save(order);

      await manager.getRepository(CartItem).delete({ cartId: dto.cartId });
      return saved;
    });
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.dataSource.getRepository(Order).findOne({
      where: { id },
      relations: { items: true },
    });
    if (!order) {
      throw new NotFoundException(`Order ${id} not found`);
    }
    return order;
  }
}
