import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCocktailMenuDto } from './dto/create-cocktail-menu.dto';
import { UpdateCocktailMenuDto } from './dto/update-cocktail-menu.dto';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { Status } from '@prisma/client';
import { ImagesService } from 'src/images/images.service';

@Injectable()
export class CocktailMenuService {
  constructor(
    private tenantService: TenantPrismaService,
    private imagesService: ImagesService
  ) { }
  async create(createCocktailMenuDto: CreateCocktailMenuDto, clientId: number, photoFile?: Express.Multer.File): Promise<any> {
    try {
      const tenantDb = await this.tenantService.getClientDbConnection(clientId);

      let photoUrl = createCocktailMenuDto.photo || 'default-photo.png';


      // Extraer arrays de relaciones
      const { bottles, supplies, ...cocktailData } = createCocktailMenuDto;

      // Aplicar valor por defecto para status si no se proporciona
      if (!cocktailData.status) {
        cocktailData.status = Status.ACTIVE;
      }

      // Crear cóctel y sus relaciones en una sola transacción
      const result = await tenantDb.$transaction(async (tx) => {
        // 1. Crear el cóctel base
        const cocktail = await tx.cocktailMenu.create({
          data: {
            ...cocktailData,
            photo: cocktailData.photo || '', // Asegurar que photo no sea null
          },
        });

        // 2. Crear relaciones con botellas si existen
        if (bottles && bottles.length > 0) {
          await Promise.all(
            bottles.map(bottle =>
              tx.detailtCocktailBottle.create({
                data: {
                  id_bottle: bottle.id_bottle,
                  id_cocktail: cocktail.id,
                  amount_ml: bottle.amount_ml
                }
              })
            )
          );
        }

        // 3. Crear relaciones con suministros si existen
        if (supplies && supplies.length > 0) {
          await Promise.all(
            supplies.map(supply =>
              tx.detailtCocktailSupplies.create({
                data: {
                  id_supplies: supply.id_supplies,
                  id_cocktail: cocktail.id
                }
              })
            )
          );
        }

        // 3.1 Manejar subida de foto si se proporciona
        if (photoFile) {
          const imageUploadResult = await this.imagesService.handleUpload(photoFile, cocktail.id, "cocktails");
          photoUrl = imageUploadResult.url;

          // Actualizar el cóctel con la URL de la foto subida
          await tx.cocktailMenu.update({
            where: { id: cocktail.id },
            data: { photo: photoUrl },
          });
        }

        // 4. Retornar el cóctel con sus relaciones
        return tx.cocktailMenu.findUnique({
          where: { id: cocktail.id },
          include: {
            DetailtCocktailBottle: {
              include: {
                bottle: true
              }
            },
            DetailtCocktailSupplies: {
              include: {
                supplies: true
              }
            }
          }
        });
      });

      return result;
    } catch (error) {
      if (error.code === 'P2003') {
        return { message: `Foreign key constraint ${error.meta?.constraint}`, status: 409 };
      }
      console.error('Error creating cocktail menu', error);
      throw error;
    }
  }


  async findAll(clientId: number, filters: any = {}): Promise<any> {
    try {
      const tenantDb = await this.tenantService.getClientDbConnection(clientId);

      // Construir filtros para la búsqueda
      const where = {};

      // Aplicar filtros si se proporcionan
      if (filters.name) where['name'] = { contains: filters.name };
      if (filters.category) where['category'] = filters.category;
      if (filters.status) where['status'] = filters.status;
      if (filters.isAlcoholic !== undefined) where['isAlcoholic'] = filters.isAlcoholic;

      const cocktails = await tenantDb.cocktailMenu.findMany({
        where,
        include: {
          DetailtCocktailBottle: {
            include: {
              bottle: {
                select: {
                  id: true,
                  name: true,
                  type: true,
                  category: true
                }
              }
            }
          },
          DetailtCocktailSupplies: {
            include: {
              supplies: {
                select: {
                  id: true,
                  name: true,
                  type: true
                }
              }
            }
          }
        },
        orderBy: { name: 'asc' }
      });

      return cocktails;
    } catch (error) {
      console.error('Error fetching cocktail menu', error);
      throw error;
    }
  }

  async findOne(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantService.getClientDbConnection(clientId);

      const cocktail = await tenantDb.cocktailMenu.findUnique({
        where: { id },
        include: {
          DetailtCocktailBottle: {
            include: {
              bottle: {
                select: {
                  id: true,
                  name: true,
                  type: true,
                  category: true
                }
              }
            }
          },
          DetailtCocktailSupplies: {
            include: {
              supplies: {
                select: {
                  id: true,
                  name: true,
                  type: true
                }
              }
            }
          }
        }
      });

      if (!cocktail) {
        throw new NotFoundException(`Cocktail with ID ${id} not found`);
      }

      return cocktail;
    } catch (error) {
      console.error(`Error fetching cocktail with id ${id}`, error);
      throw error;
    }
  }

  async update(id: number, updateCocktailMenuDto: UpdateCocktailMenuDto, clientId: number, photoFile?: Express.Multer.File): Promise<any> {
    try {
      const tenantDb = await this.tenantService.getClientDbConnection(clientId);

      // Verificar si el cóctel existe
      const existingCocktail = await tenantDb.cocktailMenu.findUnique({
        where: { id },
      });

      if (!existingCocktail) {
        throw new NotFoundException(`Cocktail with ID ${id} not found`);
      }

      // Extraer arrays de relaciones
      const { bottles, supplies, ...cocktailData } = updateCocktailMenuDto;

      // Actualizar en una transacción para garantizar integridad
      return await tenantDb.$transaction(async (tx) => {
        // 1. Actualizar datos básicos del cóctel
        const updatedCocktail = await tx.cocktailMenu.update({
          where: { id },
          data: cocktailData,
        });

        // 2. Actualizar relaciones con botellas si se proporcionan
        if (bottles !== undefined) {
          // Eliminar relaciones existentes
          await tx.detailtCocktailBottle.deleteMany({
            where: { id_cocktail: id }
          });

          // Crear nuevas relaciones
          if (bottles.length > 0) {
            await Promise.all(
              bottles.map(bottle =>
                tx.detailtCocktailBottle.create({
                  data: {
                    id_bottle: bottle.id_bottle,
                    id_cocktail: id,
                    amount_ml: bottle.amount_ml
                  }
                })
              )
            );
          }
        }

        // 3. Actualizar relaciones con suministros si se proporcionan
        if (supplies !== undefined) {
          // Eliminar relaciones existentes
          await tx.detailtCocktailSupplies.deleteMany({
            where: { id_cocktail: id }
          });

          // Crear nuevas relaciones
          if (supplies.length > 0) {
            await Promise.all(
              supplies.map(supply =>
                tx.detailtCocktailSupplies.create({
                  data: {
                    id_supplies: supply.id_supplies,
                    id_cocktail: id
                  }
                })
              )
            );
          }
        }

        // 3.1 Manejar subida de foto si se proporciona
        if (photoFile) {
          const namefile = updatedCocktail.photo.split('/').pop();
          if (namefile) {
            await this.imagesService.deleteImage(namefile, "cocktails");
          }
          const imageUploadResult = await this.imagesService.handleUpload(photoFile, id, "cocktails");
          // Actualizar el cóctel con la URL de la foto subida
          await tx.cocktailMenu.update({
            where: { id },
            data: { photo: imageUploadResult.url },
          });
        }

        // 4. Retornar el cóctel actualizado con sus relaciones
        return tx.cocktailMenu.findUnique({
          where: { id },
          include: {
            DetailtCocktailBottle: {
              include: {
                bottle: {
                  select: {
                    id: true,
                    name: true,
                    type: true,
                    category: true
                  }
                }
              }
            },
            DetailtCocktailSupplies: {
              include: {
                supplies: {
                  select: {
                    id: true,
                    name: true,
                    type: true
                  }
                }
              }
            }
          }
        });
      });
    } catch (error) {
      if (error.code === 'P2003') {
        return { message: `Foreign key constraint ${error.meta?.constraint}`, status: 409 };
      }
      console.error(`Error updating cocktail with id ${id}`, error);
      throw error;
    }
  }

  async remove(id: number, clientId: number): Promise<any> {
    try {
      const tenantDb = await this.tenantService.getClientDbConnection(clientId);

      // Verificar si el cóctel existe
      const existingCocktail = await tenantDb.cocktailMenu.findUnique({
        where: { id },
      });

      if (!existingCocktail) {
        throw new NotFoundException(`Cocktail with ID ${id} not found`);
      }

      // Eliminar en una transacción para garantizar integridad
      return await tenantDb.$transaction(async (tx) => {
        // 1. Eliminar relaciones con botellas
        await tx.detailtCocktailBottle.deleteMany({
          where: { id_cocktail: id }
        });

        // 2. Eliminar relaciones con suministros
        await tx.detailtCocktailSupplies.deleteMany({
          where: { id_cocktail: id }
        });

        // 3. Eliminar el cóctel
        return tx.cocktailMenu.delete({
          where: { id }
        });
      });
    } catch (error) {
      console.error(`Error deleting cocktail with id ${id}`, error);
      throw error;
    }
  }
}