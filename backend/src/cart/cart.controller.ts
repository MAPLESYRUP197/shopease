import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartService } from './cart.service';

@Controller('cart/:cartId')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  get(@Param('cartId', ParseUUIDPipe) cartId: string) {
    return this.cart.getCart(cartId);
  }

  @Post('items')
  add(@Param('cartId', ParseUUIDPipe) cartId: string, @Body() dto: AddCartItemDto) {
    return this.cart.addItem(cartId, dto);
  }

  @Patch('items/:productId')
  update(
    @Param('cartId', ParseUUIDPipe) cartId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cart.updateQuantity(cartId, productId, dto.quantity);
  }

  @Delete('items/:productId')
  remove(
    @Param('cartId', ParseUUIDPipe) cartId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return this.cart.removeItem(cartId, productId);
  }
}
