import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Product } from './product.entity';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let service: ProductsService;
  const repo = {
    count: jest.fn(),
    save: jest.fn(),
    create: jest.fn((value) => value),
    find: jest.fn(),
    findOneBy: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: repo },
      ],
    }).compile();
    service = moduleRef.get(ProductsService);
  });

  it('seeds the catalogue when the table is empty', async () => {
    repo.count.mockResolvedValue(0);
    await service.onModuleInit();
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it('does not reseed a populated table', async () => {
    repo.count.mockResolvedValue(6);
    await service.onModuleInit();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('throws NotFound for an unknown product', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
