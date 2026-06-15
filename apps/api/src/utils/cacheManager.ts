import NodeCache from 'node-cache';

// Cache configuration
const cacheConfig = {
  stdTTL: 300, // 5 minutes default TTL
  checkperiod: 120, // Check for expired keys every 2 minutes
  useClones: false, // Don't clone objects for better performance
};

// Create cache instances for different data types
export const employeeCache = new NodeCache(cacheConfig);
export const excludeCache = new NodeCache({ ...cacheConfig, stdTTL: 600 }); // 10 minutes for exclude data
export const costCentreCache = new NodeCache({ ...cacheConfig, stdTTL: 1800 }); // 30 minutes for cost centre data
export const responseCache = new NodeCache({ ...cacheConfig, stdTTL: 300 }); // 5 minutes for response cache

// Cache keys
export const CACHE_KEYS = {
  EMPLOYEE: 'employee',
  EXCLUDE_STAFF: 'exclude_staff',
  EXCLUDE_GRADE: 'exclude_grade',
  EXCLUDE_GROUP: 'exclude_group',
  COST_CENTRE: 'cost_centre',
  RESPONSE: 'response',
} as const;

// Cache utility functions
export class CacheManager {
  // Employee cache operations
  static async getEmployee(employeeId: number): Promise<any> {
    const key = `${CACHE_KEYS.EMPLOYEE}_${employeeId}`;
    return employeeCache.get(key);
  }

  static async setEmployee(employeeId: number, data: any, ttl?: number): Promise<void> {
    const key = `${CACHE_KEYS.EMPLOYEE}_${employeeId}`;
    if (ttl !== undefined) {
      employeeCache.set(key, data, ttl);
    } else {
      employeeCache.set(key, data);
    }
  }

  static async getEmployees(employeeIds: number[]): Promise<Map<number, any>> {
    const keys = employeeIds.map(id => `${CACHE_KEYS.EMPLOYEE}_${id}`);
    const results = employeeCache.mget(keys);
    const employeeMap = new Map<number, any>();

    for (let i = 0; i < employeeIds.length; i++) {
      const key = keys[i];
      if (key === undefined) continue;
      const data = results[key];
      if (data !== undefined) {
        employeeMap.set(employeeIds[i]!, data);
      }
    }

    return employeeMap;
  }

  static async setEmployees(employees: any[], ttl?: number): Promise<void> {
    const operations = ttl !== undefined
      ? employees.map(emp => ({
          key: `${CACHE_KEYS.EMPLOYEE}_${emp.EmployeeId}`,
          val: emp,
          ttl
        }))
      : employees.map(emp => ({
          key: `${CACHE_KEYS.EMPLOYEE}_${emp.EmployeeId}`,
          val: emp
        }));

    employeeCache.mset(operations);
  }

  // Exclude data cache operations
  static async getExcludeData(): Promise<{
    staff: any[];
    grades: any[];
    groups: any[];
  }> {
    const [staff, grades, groups] = await Promise.all([
      //   [],
      // [],
      // []
      excludeCache.get<any[]>(CACHE_KEYS.EXCLUDE_STAFF) ?? [],
      excludeCache.get<any[]>(CACHE_KEYS.EXCLUDE_GRADE) ?? [],
      excludeCache.get<any[]>(CACHE_KEYS.EXCLUDE_GROUP) ?? []
    ]);
    
    return { staff, grades, groups };
  }

  static async setExcludeData(data: {
    staff: any[];
    grades: any[];
    groups: any[];
  }, ttl?: number): Promise<void> {
    const operations = ttl !== undefined
      ? [
          { key: CACHE_KEYS.EXCLUDE_STAFF, val: data.staff, ttl },
          { key: CACHE_KEYS.EXCLUDE_GRADE, val: data.grades, ttl },
          { key: CACHE_KEYS.EXCLUDE_GROUP, val: data.groups, ttl }
        ]
      : [
          { key: CACHE_KEYS.EXCLUDE_STAFF, val: data.staff },
          { key: CACHE_KEYS.EXCLUDE_GRADE, val: data.grades },
          { key: CACHE_KEYS.EXCLUDE_GROUP, val: data.groups }
        ];

    excludeCache.mset(operations);
  }

  // Cost centre cache operations
  static async getCostCentre(costCentreCode: string): Promise<any> {
    const key = `${CACHE_KEYS.COST_CENTRE}_${costCentreCode}`;
    return costCentreCache.get(key);
  }

  static async setCostCentre(costCentreCode: string, data: any, ttl?: number): Promise<void> {
    const key = `${CACHE_KEYS.COST_CENTRE}_${costCentreCode}`;
    if (ttl !== undefined) {
      costCentreCache.set(key, data, ttl);
    } else {
      costCentreCache.set(key, data);
    }
  }

  // Cache invalidation
  static invalidateEmployee(employeeId: number): void {
    const key = `${CACHE_KEYS.EMPLOYEE}_${employeeId}`;
    employeeCache.del(key);
  }

  static invalidateAllEmployees(): void {
    const keys = employeeCache.keys().filter(key => key.startsWith(CACHE_KEYS.EMPLOYEE));
    employeeCache.del(keys);
  }

  static invalidateExcludeData(): void {
    excludeCache.del([CACHE_KEYS.EXCLUDE_STAFF, CACHE_KEYS.EXCLUDE_GRADE, CACHE_KEYS.EXCLUDE_GROUP]);
  }

  static invalidateCostCentre(costCentreCode: string): void {
    const key = `${CACHE_KEYS.COST_CENTRE}_${costCentreCode}`;
    costCentreCache.del(key);
  }

  // Response cache operations
  static async getResponse(cacheKey: string): Promise<any> {
    return responseCache.get(cacheKey);
  }

  static async setResponse(cacheKey: string, data: any, ttl?: number): Promise<void> {
    if (ttl !== undefined) {
      responseCache.set(cacheKey, data, ttl);
    } else {
      responseCache.set(cacheKey, data);
    }
  }

  static invalidateResponse(cacheKey: string): void {
    responseCache.del(cacheKey);
  }

  static invalidateAllResponses(): void {
    const keys = responseCache.keys().filter(key => key.startsWith(CACHE_KEYS.RESPONSE));
    responseCache.del(keys);
  }

  // Cache statistics
  static getCacheStats() {
    return {
      employee: employeeCache.getStats(),
      exclude: excludeCache.getStats(),
      costCentre: costCentreCache.getStats(),
      response: responseCache.getStats()
    };
  }
}
