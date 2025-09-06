import { Injectable } from '@nestjs/common';
import { PaginatedResponse } from '../../interfaces/pagination-service';
import { PaginationService } from '../pagination.service';
import { FilterRoleDto } from 'src/roles/dto/filter-role.dto';

/**
 * Servicio específico para la paginación de roles
 */
@Injectable()
export class PaginationRoleService {
    constructor(private readonly paginationService: PaginationService) { }

    /**
     * Pagina los registros de roles con opciones específicas
     */
    async paginateRole<T>(options: {
        prisma: any;
        page?: number;
        limit?: number;
        filters?: FilterRoleDto;
        activatePaginated?: boolean;
    }): Promise<PaginatedResponse<T>> {
        try {
            const {
                prisma,
                page = 1,
                limit = 10,
                filters,
                activatePaginated = true,
            } = options;

            // Extraer activatePaginated del filtro si está definido
            const finalActivatePaginated =
                filters?.activatePaginated !== undefined
                    ? filters.activatePaginated
                    : activatePaginated;

            // Usar el servicio genérico de paginación
            const paginatedResult: any = await this.paginationService.paginateEntity<T>({
                prisma,
                entity: 'role',
                page,
                limit,
                filters,
                include: {
                    // user: {
                    //     select: {
                    //         id: true,
                    //         name: true,
                    //         email: true,
                    //     },
                    // },
                    permissions: {
                        select: {
                            permission: {
                                select: {
                                    id: true,
                                    action: true,
                                    resource: true,
                                    isActive: true,
                                },
                            },
                        },
                    },
                },
                orderBy: {
                    updatedAt: 'desc',
                },
                activatePaginated: finalActivatePaginated,
                buildWhereClause: (filters) => this.buildRoleWhereClause(filters),
            });
            // "permissions": [
            //     {
            //         "permission": {
            //             "id": 2,
            //             "action": "read",
            //             "resource": "inventory",
            //             "isActive": true
            //         }
            //     },
            //     {
            //         "permission": {
            //             "id": 3,
            //             "action": "checkin",
            //             "resource": "inventory",
            //             "isActive": true
            //         }
            //     },
            // ]

            //           const formattedRoles = roles.map((role) => {
            //     const formattedPermissions = role.permissions.map((p) => {
            //       return p.permission;
            //     });
            //     return { ...role, permissions: formattedPermissions };
            //   });

            const formattedPaginationResult: PaginatedResponse<T> = {
                ...paginatedResult,
                items: paginatedResult.items.map(item => ({
                    ...item,
                    permissions: item.permissions.map(p => p.permission),
                })),
            };

            return formattedPaginationResult;
        } catch (error) {
            console.error('Error paginating roles:', error);
            throw new Error(`Error paginating roles: ${error.message}`);
        }
    }


    /**
     * Construye la cláusula where para el rol compatible con MySQL
     */
    private buildRoleWhereClause(filters?: FilterRoleDto): any {
        const whereClause: any = {};

        if (!filters) return whereClause;

        // aceptar explícitamente true/false (no usar truthiness)
        // if (filters.isActive !== undefined) {
        //     whereClause.isActive = filters.isActive;
        // }

        if (filters.scope) {
            whereClause.scope = filters.scope;
        }

        // Filtro de búsqueda - IMPORTANTE: cambio de sintaxis para MySQL
        if (filters.search && filters.search.trim() !== '') {
            const searchTerm = filters.search.trim();

            // Alternativa: usar contains (funciona con MySQL en Prisma)
            whereClause.OR = [
                { name: { contains: searchTerm } },
            ];
        }

        return whereClause;
    }
}
