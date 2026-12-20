import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductsService } from '../products/products.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { CartItem } from './cart-item.entity';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem) private readonly items: Repository<CartItem>,
    private readonly products: ProductsService,
  ) {}

  async getCart(cartId: string) {
    const rows = await this.items.find({
      where: { cartId },
      relations: { product: true },
      order: { createdAt: 'ASC' },
    });
    return this.present(cartId, rows);
  }

  async addItem(cartId: string, dto: AddCartItemDto) {
    const product = await this.products.findOne(dto.productId);
    const existing = await this.items.findOneBy({ cartId, productId: product.id });
    const wanted = (existing?.quantity ?? 0) + dto.quantity;

    if (wanted > product.stock) {
      throw new BadRequestException(`Only ${product.stock} of ${product.name} in stock`);
    }

    if (existing) {
      existing.quantity = wanted;
      await this.items.save(existing);
    } else {
      await this.items.save(
        this.items.create({ cartId, productId: product.id, quantity: dto.quantity }),
      );
    }
    return this.getCart(cartId);
  }

  async updateQuantity(cartId: string, productId: string, quantity: number) {
    const item = await this.findItem(cartId, productId);
    const product = await this.products.findOne(productId);
    if (quantity > product.stock) {
      throw new BadRequestException(`Only ${product.stock} of ${product.name} in stock`);
    }
    item.quantity = quantity;
    await this.items.save(item);
    return this.getCart(cartId);
  }

  async removeItem(cartId: string, productId: string) {
    const item = await this.findItem(cartId, productId);
    await this.items.remove(item);
    return this.getCart(cartId);
  }

  private async findItem(cartId: string, productId: string): Promise<CartItem> {
    const item = await this.items.findOneBy({ cartId, productId });
    if (!item) {
      throw new NotFoundException('That product is not in this cart');
    }
    return item;
  }

  // Shape the response the frontend needs: line items plus totals
  private present(cartId: string, rows: CartItem[]) {
    const items = rows.map((row) => ({
      productId: row.productId,
      name: row.product.name,
      priceCents: row.product.priceCents,
      quantity: row.quantity,
      subtotalCents: row.product.priceCents * row.quantity,
    }));
    return {
      cartId,
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      totalCents: items.reduce((sum, i) => sum + i.subtotalCents, 0),
    };
  }
}
