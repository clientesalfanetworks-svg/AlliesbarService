import { Injectable } from '@nestjs/common';

export interface BottleLevelResult {
  level: 'good' | 'low' | 'critical';
  percentage: number;
}

@Injectable()
export class BottleLevelService {
  /**
   * Calcula el nivel de una botella basado en su capacidad y líquido restante
   * @param bottleCapacity Capacidad total de la botella en mililitros
   * @param remainingML Cantidad restante de líquido en mililitros
   * @returns Objeto con el nivel calculado y el porcentaje
   */
  calculateBottleLevel(bottleCapacity: number, remainingML: number): BottleLevelResult {
    // Evitar división por cero
    if (bottleCapacity <= 0) {
      return { level: 'critical', percentage: 0 };
    }
    
    // Calcular porcentaje de llenado
    const percentage = (remainingML / bottleCapacity) * 100;
    
    // Aplicar criterios de nivel
    if (percentage < 20) {
      return { level: 'critical', percentage };
    } else if (percentage < 40) {
      return { level: 'low', percentage };
    } else {
      return { level: 'good', percentage };
    }
  }

  /**
   * Filtra una lista de items por nivel
   * @param items Lista de items con propiedades bottle.milliliters y remainingML
   * @param levelFilter Nivel por el que filtrar ('good', 'low', o 'critical')
   * @returns Lista filtrada de items que coinciden con el nivel especificado
   */
  filterItemsByLevel<T extends { bottle?: { milliliters?: number }; remainingML?: number }>(
    items: T[],
    levelFilter: 'good' | 'low' | 'critical'
  ): T[] {
    return items.filter(item => {
      const bottleCapacity = Number(item.bottle?.milliliters || 0);
      const remaining = Number(item.remainingML || 0);
      const { level } = this.calculateBottleLevel(bottleCapacity, remaining);
      return level === levelFilter;
    });
  }

  /**
   * Obtiene estadísticas de niveles para un conjunto de items
   * @param items Lista de items con propiedades bottle.milliliters y remainingML
   * @returns Objeto con conteo de items por nivel
   */
  getLevelStats<T extends { bottle?: { milliliters?: number }; remainingML?: number }>(
    items: T[]
  ): { good: number; low: number; critical: number; total: number } {
    let good = 0, low = 0, critical = 0;
    
    items.forEach(item => {
      const bottleCapacity = Number(item.bottle?.milliliters || 0);
      const remaining = Number(item.remainingML || 0);
      const { level } = this.calculateBottleLevel(bottleCapacity, remaining);
      
      if (level === 'good') good++;
      else if (level === 'low') low++;
      else if (level === 'critical') critical++;
    });
    
    return {
      good,
      low,
      critical,
      total: items.length
    };
  }
}