import { Injectable, Logger } from "@nestjs/common";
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

            // 1. Primero obtenemos el conteo exacto usando COUNT directamente de la base de datos (excluyendo abandonadas)
            const totalItems = await tenantDb.inventory.count({
                where: {
                    status: {
                        not: 'ABANDONED'
                    }
                }
            });

            this.logger.log(`Total items del inventario: ${totalItems}`);

            // 2. Luego obtenemos los datos completos para calcular valores (excluyendo botellas abandonadas)
            const allInventory = await tenantDb.inventory.findMany({
                where: {
                    status: {
                        not: 'ABANDONED'
                    }
                },
                select: {
                    id: true,
                    sale_price: true,
                    remainingML: true,
                    status: true,
                    current_cost: true,
                    id_station: true,
                    id_bottle: true,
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

            // 3.1 Obtener configuraciones de stock mínimo para cada botella y estación
            const bottleStationConfigs = await tenantDb.bottleConfigStation.findMany({
                where: {min_stock: { not: 0 }},
                select: {
                    id_bottle_client: true,
                    id_type_station: true,
                    min_stock: true
                }
            });

            // Crear un mapa para acceso rápido a las configuraciones
            const minStockMap = {};
            bottleStationConfigs.forEach(config => {
                const key = `${config.id_bottle_client}-${config.id_type_station}`;
                // Guardamos exactamente el min_stock; no usar valor por defecto.
                // Si no existe una entrada en este mapa, significa que NO hay configuración
                // y debemos omitir esa combinación botella-estación.
                minStockMap[key] = config.min_stock;
            });

            // 3.2 Contar botellas por tipo y estación para verificar stock bajo
            const bottleStationStockMap = {};

            // Inicializar contadores
            stations.forEach(station => {
                bottleStationStockMap[station.id] = {};
            });

            // Contar botellas por tipo y estación
            allInventory.forEach(item => {
                if (item.id_bottle && item.id_station &&
                    ['NEW', 'CHECK_IN', 'CHECK_OUT'].includes(item.status)) {
                    
                    // Verificar que la estación exista en el mapa
                    if (!bottleStationStockMap[item.id_station]) {
                        bottleStationStockMap[item.id_station] = {};
                    }
                    
                    if (!bottleStationStockMap[item.id_station][item.id_bottle]) {
                        bottleStationStockMap[item.id_station][item.id_bottle] = 0;
                    }

                    bottleStationStockMap[item.id_station][item.id_bottle]++;
                }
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

            // 6. Contar botellas por estación y botellas con stock bajo por estación
            const bottlesByStation: {
                [id_station: number]: {
                    id_station: number;
                    station: string;
                    bottleCount: number;
                    lowStockCount: number; // Nuevo campo para contar botellas con stock bajo
                    // Campos nuevos para niveles por estación
                    goodLevelCount?: number;
                    lowLevelCount?: number;
                    criticalLevelCount?: number;
                    levelDistribution?: { name: string; value: number; percentage: number; color: string }[];
                };
            } = {};

            // Inicializar contador para todas las estaciones
            stations.forEach(station => {
                bottlesByStation[station.id] = {
                    id_station: station.id,
                    station: station.type,
                    bottleCount: 0,
                    lowStockCount: 0 // Inicializar contador de stock bajo
                };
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
                if (item.id_station && bottlesByStation[item.id_station]) {
                    bottlesByStation[item.id_station].bottleCount++;
                }
            });

            // --- Agrupar por estación y botella para calcular niveles por estación ---
            const stationBottleGroups: { [stationId: number]: { [bottleId: number]: { totalCapacity: number; remaining: number; count: number } } } = {};
            allInventory.forEach(item => {
                const sid = item.id_station;
                const bid = item.bottle?.id;
                if (!sid || !bid) return;
                if (!stationBottleGroups[sid]) stationBottleGroups[sid] = {};
                if (!stationBottleGroups[sid][bid]) stationBottleGroups[sid][bid] = { totalCapacity: 0, remaining: 0, count: 0 };

                const totalCapacity = item.bottle?.milliliters || 0;
                const remaining = item.remainingML || 0;
                stationBottleGroups[sid][bid].totalCapacity += totalCapacity;
                stationBottleGroups[sid][bid].remaining += remaining;
                stationBottleGroups[sid][bid].count += 1;
            });

            // Calcular niveles (Good / Low / Critical) por estación para BOTELLAS INDIVIDUALES
            Object.keys(bottlesByStation).forEach(sidStr => {
                const sid = Number(sidStr);
                
                // Inicializar contadores para esta estación
                let good = 0, low = 0, critical = 0;
                
                // Filtrar el inventario para esta estación
                const stationItems = allInventory.filter(item => item.id_station === sid);
                const totalBottlesInStation = stationItems.length;
                
                // Contar botellas individuales por nivel
                stationItems.forEach(item => {
                    const bottleCapacity = Number(item.bottle?.milliliters || 0);
                    const remaining = Number(item.remainingML || 0);
                    
                    // Evitar división por cero
                    if (bottleCapacity <= 0) return;
                    
                    // Calcular porcentaje de llenado para cada botella individual
                    const percentage = (remaining / bottleCapacity) * 100;
                    
                    // Aplicar criterios de nivel
                    if (percentage < 20) {
                        critical++;
                    } else if (percentage < 40) {
                        low++;
                    } else {
                        good++;
                    }
                });
                
                // Actualizar los contadores de la estación
                bottlesByStation[sid].goodLevelCount = good;
                bottlesByStation[sid].lowLevelCount = low;
                bottlesByStation[sid].criticalLevelCount = critical;
                
                // Calcular porcentajes basados en el total de botellas individuales
                bottlesByStation[sid].levelDistribution = [
                    {
                        name: "Good level",
                        value: good,
                        percentage: totalBottlesInStation > 0 ? Math.round((good / totalBottlesInStation) * 100) : 0,
                        color: "#10b981"
                    },
                    {
                        name: "Low level",
                        value: low,
                        percentage: totalBottlesInStation > 0 ? Math.round((low / totalBottlesInStation) * 100) : 0,
                        color: "#f59e0b"
                    },
                    {
                        name: "Critical level",
                        value: critical,
                        percentage: totalBottlesInStation > 0 ? Math.round((critical / totalBottlesInStation) * 100) : 0,
                        color: "#ef4444"
                    }
                ];
            });

            // 7.1 Verificar botellas con stock bajo según configuración
            let totalLowStockItems = 0;

            // Para cada estación y tipo de botella, verificar stock bajo
            Object.keys(bottleStationStockMap).forEach(stationId => {
                const stationIdNum = parseInt(stationId);
                Object.keys(bottleStationStockMap[stationId]).forEach(bottleId => {
                    const bottleIdNum = parseInt(bottleId);
                    const currentStock = bottleStationStockMap[stationId][bottleId] || 0;
                    const configKey = `${bottleIdNum}-${stationIdNum}`;
                    // Sólo procesar si existe min_stock configurado para esta combinación
                    if (!(configKey in minStockMap)) {
                        return; // omitir combinación sin configuración
                    }
                    const minStock = minStockMap[configKey];
                    // Si el stock actual es menor que el mínimo configurado
                    if (currentStock <= minStock) {
                        // Incrementar contador global
                        totalLowStockItems++;

                        // Incrementar contador por estación
                        if (bottlesByStation[stationIdNum]) {
                            bottlesByStation[stationIdNum].lowStockCount++;
                        }

                        // Determinar categoría de la botella para incrementar su contador
                        const bottleItems = allInventory.filter(item =>
                            item.id_bottle === bottleIdNum && item.id_station === stationIdNum);

                        if (bottleItems.length > 0) {
                            const item = bottleItems[0];
                            let category = "Supplies";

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
                            }

                            // Incrementar contador específico de la categoría
                            categories[category].lowStockItems++;
                        }
                    }
                });
            });

            // Convertir el mapa de botellas por estación a formato de array para la respuesta
            const stationInventory = Object.values(bottlesByStation)
                .sort((a, b) => b.bottleCount - a.bottleCount); // Ordenar por cantidad descendente

            // 8. Calcular la distribución de estado (statusDistribution) por cada BOTELLA INDIVIDUAL
            let goodLevelCount = 0;
            let lowLevelCount = 0;
            let criticalLevelCount = 0;

            // Procesar CADA BOTELLA INDIVIDUALMENTE en lugar de por grupos
            allInventory.forEach(item => {
                // Evitar botellas sin capacidad o sin datos
                const bottleCapacity = Number(item.bottle?.milliliters || 0);
                const remaining = Number(item.remainingML || 0);
                
                // Evitar división por cero
                if (bottleCapacity <= 0) return;
                
                // Calcular porcentaje de llenado para cada botella individual
                const percentage = (remaining / bottleCapacity) * 100;
                
                // Aplicar criterios de nivel
                if (percentage < 20) {
                    criticalLevelCount++;
                } else if (percentage < 40) {
                    lowLevelCount++;
                } else {
                    goodLevelCount++;
                }
            });

            // Crear el objeto statusDistribution mostrando el conteo TOTAL de botellas por nivel
            const statusDistribution = [
                {
                    name: "Good level",
                    value: goodLevelCount,
                    bottles: goodLevelCount,
                    percentage: goodLevelCount > 0 ?
                        Math.round((goodLevelCount / allInventory.length) * 100) : 0,
                    color: "#10b981" // Verde
                },
                {
                    name: "Low level",
                    value: lowLevelCount,
                    bottles: lowLevelCount,
                    percentage: lowLevelCount > 0 ?
                        Math.round((lowLevelCount / allInventory.length) * 100) : 0,
                    color: "#f59e0b" // Ámbar
                },
                {
                    name: "Critical level",
                    value: criticalLevelCount,
                    bottles: criticalLevelCount,
                    percentage: criticalLevelCount > 0 ?
                        Math.round((criticalLevelCount / allInventory.length) * 100) : 0,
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

            // Obtener análisis de PAR levels
            const parAnalysis = await this.getParLevelAnalysis(clientId);

            // Formatear respuesta con los nuevos datos
            return {
                summary: {
                    totalItems,
                    stationCount,
                    totalCategories: Object.keys(categories).length,
                    currentCost: Math.round(totalCurrentCost),
                    totalLowStockItems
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
                stationInventory, // Ahora incluye lowStockCount para cada estación
                parAnalysis // Nueva sección con análisis de PAR levels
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

    /**
     * Obtiene análisis de PAR levels basado en consumo histórico de los últimos 30 días
     * Calcula stock actual, consumo promedio, días de cobertura y estado del PAR
     * @param clientId ID del cliente para conectar a la base de datos tenant
     */
    async getParLevelAnalysis(clientId: number) {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // Ejecutar la consulta completa con CTEs para análisis de PAR levels
            const parAnalysis = await tenantDb.$queryRaw<Array<{
                bottle_id: number;
                name: string;
                category: string;
                stock_units: number;
                avg_units_per_day: number;
                par_7_units: number;
                coverage_days_units: number | null;
                par_status: 'BELOW_PAR' | 'ON_TRACK' | 'NO_CONSUMPTION_HISTORY';
            }>>`
                WITH current_stock AS (
                    SELECT
                        i.id_bottle AS bottle_id,
                        COUNT(*) AS stock_units
                    FROM Inventory i
                    WHERE i.status IN ('NEW', 'CHECK_OUT')
                    GROUP BY i.id_bottle
                ),
                finished_30d AS (
                    SELECT
                        i.id_bottle AS bottle_id,
                        COUNT(*) AS finished_units_30d
                    FROM InventoryAction ia
                    JOIN Inventory i ON i.id = ia.id_inventory
                    WHERE ia.action_type = 'FINISHED'
                        AND ia.movement_date >= (CURRENT_DATE - INTERVAL 30 DAY)
                    GROUP BY i.id_bottle
                ),
                rates AS (
                    SELECT
                        bc.id AS bottle_id,
                        COALESCE(f30.finished_units_30d, 0) AS finished_units_30d,
                        COALESCE(f30.finished_units_30d, 0) / 30.0 AS avg_units_per_day
                    FROM BottleClient bc
                    LEFT JOIN finished_30d f30 ON f30.bottle_id = bc.id
                )
                SELECT
                    bc.id AS bottle_id,
                    bc.name,
                    bc.category,
                    COALESCE(cs.stock_units, 0) AS stock_units,
                    r.avg_units_per_day,
                    r.avg_units_per_day * 7 AS par_7_units,
                    CASE
                        WHEN r.avg_units_per_day = 0 THEN NULL
                        ELSE ROUND(COALESCE(cs.stock_units, 0) / r.avg_units_per_day, 1)
                    END AS coverage_days_units,
                    CASE
                        WHEN r.avg_units_per_day = 0 THEN 'NO_CONSUMPTION_HISTORY'
                        WHEN COALESCE(cs.stock_units, 0) < r.avg_units_per_day * 7 THEN 'BELOW_PAR'
                        ELSE 'ON_TRACK'
                    END AS par_status
                FROM BottleClient bc
                LEFT JOIN current_stock cs ON cs.bottle_id = bc.id
                LEFT JOIN rates r ON r.bottle_id = bc.id
                WHERE
                    COALESCE(cs.stock_units, 0) > 0
                    OR r.avg_units_per_day > 0
                ORDER BY
                    CASE par_status
                        WHEN 'BELOW_PAR' THEN 1
                        WHEN 'ON_TRACK' THEN 2
                        ELSE 3
                    END,
                    CASE WHEN coverage_days_units IS NULL THEN 1 ELSE 0 END,
                    coverage_days_units
            `;

            // Calcular resumen de PAR levels
            const summary = {
                totalBottles: parAnalysis.length,
                belowPar: parAnalysis.filter(item => item.par_status === 'BELOW_PAR').length,
                onTrack: parAnalysis.filter(item => item.par_status === 'ON_TRACK').length,
                noHistory: parAnalysis.filter(item => item.par_status === 'NO_CONSUMPTION_HISTORY').length
            };

            return {
                summary,
                bottles: parAnalysis.map(item => ({
                    bottleId: item.bottle_id,
                    name: item.name,
                    category: item.category,
                    stockUnits: Number(item.stock_units),
                    avgUnitsPerDay: Number(item.avg_units_per_day).toFixed(2),
                    par7Units: Number(item.par_7_units).toFixed(2),
                    coverageDays: item.coverage_days_units ? Number(item.coverage_days_units).toFixed(1) : null,
                    parStatus: item.par_status
                }))
            };
        } catch (error) {
            this.logger.error(`Error al obtener análisis de PAR levels: ${error.message}`, error.stack);
            return {
                summary: {
                    totalBottles: 0,
                    belowPar: 0,
                    onTrack: 0,
                    noHistory: 0
                },
                bottles: []
            };
        }
    }
}