import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateProductDto } from './dto/create-product.dto';
import { Product } from './product.entity';

const SEED_PRODUCTS: Partial<Product>[] = [
  { name: 'Wireless Headphones', priceCents: 4999, accent: 'bg-secondary', stock: 25 },
  { name: 'Smart Watch', priceCents: 8999, accent: 'bg-info', stock: 25 },
  { name: 'Running Shoes', priceCents: 5999, accent: 'bg-success', stock: 25 },
  { name: 'Travel Backpack', priceCents: 3499, accent: 'bg-warning', stock: 25 },
  { name: 'Sunglasses', priceCents: 1999, accent: 'bg-dark', stock: 25 },
  { name: 'Water Bottle', priceCents: 1499, accent: 'bg-danger', stock: 25 },
];

@Injectable()
export class ProductsService implements OnModuleInit {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
  ) {}

  // Seed the catalogue the first time the app starts against an empty database
  async onModuleInit() {
    if ((await this.products.count()) === 0) {
      await this.products.save(this.products.create(SEED_PRODUCTS));
    }
  }

  findAll(): Promise<Product[]> {
    return this.products.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.products.findOneBy({ id });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    return product;
  }

  create(dto: CreateProductDto): Promise<Product> {
    return this.products.save(this.products.create(dto));
  }
}
