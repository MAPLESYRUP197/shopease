import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { CartModule } from './cart/cart.module';
import { OrdersModule } from './orders/orders.module';
import { ProductsModule } from './products/products.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USER ?? 'shopease',
      password: process.env.DB_PASSWORD ?? 'shopease',
      database: process.env.DB_NAME ?? 'shopease',
      ssl: process.env.DB_SSL === 'true',
      autoLoadEntities: true,
      // Schema is created automatically in dev/compose; use migrations for real production schemas
      synchronize: process.env.DB_SYNC === 'true',
    }),
    ProductsModule,
    CartModule,
    OrdersModule,
    UsersModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
