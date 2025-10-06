import { Injectable, Logger } from "@nestjs/common";
import { StatusInventory } from "@prisma/client";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";

@Injectable()
export class DashboardService {
    private readonly logger = new Logger(DashboardService.name);

    constructor(private tenantPrisma: TenantPrismaService) { }

    /**
     * Obtiene datos optimizados para el dashboard de inventario sin cargar todos los registros
     * @param userId ID del usuario para filtrar datos por usuario si es necesario
     * @param clientId ID del cliente para conectar a la base de datos tenant
     */
    async getInventoryDashboardData(userId: number, clientId: number) {
        try {
            // Obtener conexión a la base de datos del cliente
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // 1. Primero obtenemos el conteo exacto usando COUNT directamente de la base de datos
            const totalItems = await tenantDb.inventory.count();

            this.logger.log(`Total items del inventario: ${totalItems}`);

            // 2. Luego obtenemos los datos completos para calcular valores
            const allInventory = await tenantDb.inventory.findMany({
                select: {
                    id: true,
                    sale_price: true,
                    remainingML: true,
                    status: true,
                    current_cost: true,
                    id_station: true,
                    bottle: {
                        select: {
                            id: true,
                            name: true,
                            milliliters: true,
                            category: true,
                            type: true
                        }
                    }
                }
            });

            // 3. Obtener información de estaciones
            const stations = await tenantDb.typeStation.findMany({
                where: { is_active: true },
                select: {
                    id: true,
                    type: true
                }
            });

            // Crear mapa de estaciones para búsqueda rápida
            const stationMap = {};
            stations.forEach(station => {
                stationMap[station.id] = station.type;
            });

            // 4. Clasificar inventario por categorías
            const categories = {
                Liquor: {
                    items: [],
                    totalInventory: 0,
                    lowStockItems: 0,
                    currentCost: 0
                },
                Beer: {
                    items: [],
                    totalInventory: 0,
                    lowStockItems: 0,
                    currentCost: 0
                },
                Wine: {
                    items: [],
                    totalInventory: 0,
                    lowStockItems: 0,
                    currentCost: 0
                },
                Supplies: {
                    items: [],
                    totalInventory: 0,
                    lowStockItems: 0,
                    currentCost: 0
                }
            };

            // 5. Crear estructura para agrupar botellas por tipo (para statusDistribution)
            const bottleGroups = {};

            // 6. Contar botellas por estación
            const bottlesByStation: Record<string, number> = {};

            // Inicializar contador para todas las estaciones
            stations.forEach(station => {
                bottlesByStation[station.type] = 0;
            });

            // 7. Procesar cada item del inventario
            allInventory.forEach(item => {
                // Determinar categoría
                let category = "Supplies"; // Valor predeterminado cambiado a "Supplies"

                // Categorizar en base a la información de la botella
                const bottleCategory = item.bottle?.category?.toUpperCase() || "";
                const bottleType = item.bottle?.type?.toUpperCase() || "";

                if (bottleCategory.includes("WINE") || bottleType.includes("WINE")) {
                    category = "Wine";
                } else if (bottleCategory.includes("BEER") || bottleType.includes("BEER")) {
                    category = "Beer";
                } else if (
                    bottleCategory.includes("WHISKEY") ||
                    bottleCategory.includes("VODKA") ||
                    bottleCategory.includes("TEQUILA") ||
                    bottleCategory.includes("GIN") ||
                    bottleCategory.includes("RUM") ||
                    bottleCategory.includes("LIQUOR") ||
                    bottleType.includes("WHISKEY") ||
                    bottleType.includes("VODKA") ||
                    bottleType.includes("TEQUILA") ||
                    bottleType.includes("GIN") ||
                    bottleType.includes("RUM") ||
                    bottleType.includes("LIQUOR")
                ) {
                    category = "Liquor";
                } else if (bottleCategory.includes("SUPPLIES") || bottleType.includes("SUPPLIES")) {
                    // Explícitamente identificamos como suministros
                    category = "Supplies";
                }

                // Añadir item a su categoría
                categories[category].items.push(item);
                categories[category].totalInventory++;

                // Calcular valor actual
                const itemPrice = item.sale_price || 0;
                const totalCapacity = item.bottle?.milliliters || 750;
                const remaining = item.remainingML || 0;
                const percentageRemaining = remaining / totalCapacity;

                // Calcular el costo actual basado en el líquido restante
                const currentItemCost = itemPrice * percentageRemaining;
                categories[category].currentCost += currentItemCost;

                // Si el porcentaje es menor a 40%, contar como bajo stock
                if (percentageRemaining < 0.4) {
                    categories[category].lowStockItems++;
                }

                // Agrupar por botella para calcular el status distribution
                const bottleId = item.bottle?.id;
                if (bottleId) {
                    const bottleIdKey = String(bottleId);
                    const bottleName = item.bottle?.name || `Bottle #${bottleIdKey}`;

                    if (!bottleGroups[bottleIdKey]) {
                        bottleGroups[bottleIdKey] = {
                            name: bottleName,
                            totalCapacity: 0,
                            remaining: 0,
                            count: 0
                        };
                    }

                    bottleGroups[bottleIdKey].totalCapacity += totalCapacity;
                    bottleGroups[bottleIdKey].remaining += remaining;
                    bottleGroups[bottleIdKey].count += 1;
                }

                // Contar botellas por estación
                if (item.id_station) {
                    const stationName = stationMap[item.id_station] || "Unknown";
                    if (!bottlesByStation[stationName]) {
                        bottlesByStation[stationName] = 0;
                    }
                    bottlesByStation[stationName]++;
                }
            });

            // Convertir el mapa de botellas por estación a formato de array para la respuesta
            const stationInventory = Object.entries(bottlesByStation).map(([stationName, count]) => ({
                station: stationName,
                bottleCount: Number(count)
            })).sort((a, b) => b.bottleCount - a.bottleCount); // Ordenar por cantidad descendente

            // 8. Calcular la distribución de estado (statusDistribution) exactamente como lo hace el frontend
            let goodLevelCount = 0;
            let lowLevelCount = 0;
            let criticalLevelCount = 0;

            // Procesar cada grupo de botellas para determinar su estado
            Object.values(bottleGroups).forEach(group => {
                const { totalCapacity, remaining } = group as any;
                const percentage = (remaining / totalCapacity) * 100;

                if (percentage < 20) {
                    criticalLevelCount++;
                } else if (percentage < 40) {
                    lowLevelCount++;
                } else {
                    goodLevelCount++;
                }
            });

            // Crear el objeto statusDistribution igual que en el frontend
            const statusDistribution = [
                {
                    name: "Good level",
                    value: goodLevelCount,
                    bottles: goodLevelCount,
                    percentage: goodLevelCount > 0 ?
                        Math.round((goodLevelCount / Object.keys(bottleGroups).length) * 100) : 0,
                    color: "#10b981" // Verde
                },
                {
                    name: "Low level",
                    value: lowLevelCount,
                    bottles: lowLevelCount,
                    percentage: lowLevelCount > 0 ?
                        Math.round((lowLevelCount / Object.keys(bottleGroups).length) * 100) : 0,
                    color: "#f59e0b" // Ámbar
                },
                {
                    name: "Critical level",
                    value: criticalLevelCount,
                    bottles: criticalLevelCount,
                    percentage: criticalLevelCount > 0 ?
                        Math.round((criticalLevelCount / Object.keys(bottleGroups).length) * 100) : 0,
                    color: "#ef4444" // Rojo
                }
            ];

            // 10. Contar estaciones activas
            const stationCount = stations.length;

            // 11. Redondear los current costs
            Object.keys(categories).forEach(cat => {
                categories[cat].currentCost = Math.round(categories[cat].currentCost);
            });

            let totalCurrentCost = 0;
            Object.keys(categories).forEach(cat => {
                categories[cat].currentCost = Math.round(categories[cat].currentCost);
                totalCurrentCost += categories[cat].currentCost;
            });

            // Formatear respuesta con los nuevos datos
            return {
                summary: {
                    totalItems,
                    stationCount,
                    totalCategories: Object.keys(categories).length,
                    currentCost: Math.round(totalCurrentCost)
                },
                statusDistribution,
                categories: {
                    Liquor: {
                        totalInventory: categories.Liquor.totalInventory,
                        lowStockItems: categories.Liquor.lowStockItems,
                        currentCost: categories.Liquor.currentCost
                    },
                    Beer: {
                        totalInventory: categories.Beer.totalInventory,
                        lowStockItems: categories.Beer.lowStockItems,
                        currentCost: categories.Beer.currentCost
                    },
                    Wine: {
                        totalInventory: categories.Wine.totalInventory,
                        lowStockItems: categories.Wine.lowStockItems,
                        currentCost: categories.Wine.currentCost
                    },
                    Supplies: {
                        totalInventory: categories.Supplies.totalInventory,
                        lowStockItems: categories.Supplies.lowStockItems,
                        currentCost: categories.Supplies.currentCost
                    }
                },
                stationInventory,
            };
        } catch (error) {
            this.logger.error(`Error al obtener datos del dashboard: ${error.message}`, error.stack);
            throw error;
        }
    }

    /**
     * Obtiene datos para el dashboard de administrador (Super Admin)
     * Este método usa la base de datos principal, no la del tenant
     */
    async getAdminDashboardData() {
        try {
            // Para el admin usamos PrismaService directo, no TenantPrismaService
            const [
                totalClients,
                activeClients,
                totalPqrs,
                totalBottles
            ] = await Promise.all([
                // Estas consultas deberían realizarse con PrismaService
                // Se implementarán cuando se conecte con el servicio principal
                0, 0, 0, 0
            ]);

            return {
                totalClients: String(totalClients),
                activeClients: String(activeClients),
                totalPqrs: String(totalPqrs),
                totalBottles: String(totalBottles)
            };
        } catch (error) {
            this.logger.error(`Error al obtener datos del dashboard admin: ${error.message}`);
            return {
                totalClients: "—",
                activeClients: "—",
                totalPqrs: "—",
                totalBottles: "—"
            };
        }
    }

    /**
     * Obtiene métricas adicionales para el dashboard como análisis de ventas
     */
    async getAdditionalMetrics(userId: number, clientId: number) {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // Obtener datos de ventas recientes
            const recentSales = await tenantDb.sale.findMany({
                where: { id_user: userId },
                orderBy: { date: 'desc' },
                take: 5,
                include: {
                    customer: true,
                    station: true,
                    SaleDetail: {
                        include: { drink: true }
                    }
                }
            });

            // Calcular ventas por estación
            const salesByStation = await tenantDb.$queryRaw`
        SELECT 
          t.type as station_name,
          COUNT(*) as sales_count,
          SUM(s.total) as total_sales
        FROM Sale s
        JOIN TypeStation t ON s.id_station = t.id
        WHERE s.id_user = ${userId}
        GROUP BY t.type
        ORDER BY total_sales DESC
      `;

            // Calcular bebidas más vendidas
            const topSellingDrinks = await tenantDb.$queryRaw`
        SELECT 
          d.name as drink_name,
          SUM(sd.quantity) as total_quantity,
          SUM(sd.total) as total_sales
        FROM SaleDetail sd
        JOIN Drink d ON sd.id_drink = d.id
        JOIN Sale s ON sd.id_sale = s.id
        WHERE s.id_user = ${userId}
        GROUP BY d.name
        ORDER BY total_quantity DESC
        LIMIT 5
      `;

            return {
                recentSales: recentSales.map(sale => ({
                    id: sale.id,
                    date: sale.date,
                    customer: sale.customer?.name || "Unknown",
                    station: sale.station?.type || "Unknown",
                    total: sale.total,
                    paymentMethod: sale.payment_method,
                    items: sale.SaleDetail.length
                })),
                salesByStation,
                topSellingDrinks
            };
        } catch (error) {
            this.logger.error(`Error al obtener métricas adicionales: ${error.message}`);
            return {
                recentSales: [],
                salesByStation: [],
                topSellingDrinks: []
            };
        }
    }
}