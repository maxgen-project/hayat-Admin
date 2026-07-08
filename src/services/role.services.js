// src/services/role.services.js
import api from "./api.js";

const ROLE_BASE = "/admin_register";

/**
 * Fetches all registered roles (admin registers).
 * Handles pagination recursively if next page exists.
 */
export const getRoles = async () => {
  let allResults = [];
  let page = 1;
  let hasNext = true;

  try {
    while (hasNext) {
      const response = await api.get(`${ROLE_BASE}/?page=${page}`);
      const data = response.data;

      // Handle cases where data is paginated or not
      const list = Array.isArray(data.data) 
        ? data.data 
        : Array.isArray(data.results) 
        ? data.results 
        : Array.isArray(data) 
        ? data 
        : [];

      allResults = [...allResults, ...list];

      // If next url is present and we actually got results back, continue.
      // Otherwise stop to prevent infinite loops.
      hasNext = data.next !== null && data.next !== undefined && list.length > 0;
      page++;
      
      // If the response is not paginated at all (no 'next' field), stop.
      if (data.next === undefined) {
        break;
      }
    }
    return allResults;
  } catch (error) {
    // Fallback if pagination query fails, try direct fetch
    if (page > 1) {
      return allResults;
    }
    const response = await api.get(`${ROLE_BASE}/`);
    const data = response.data;
    return Array.isArray(data.data) 
      ? data.data 
      : Array.isArray(data.results) 
      ? data.results 
      : Array.isArray(data) 
      ? data 
      : [];
  }
};

/**
 * Create a new admin register (Role)
 */
export const createRole = async (roleData) => {
  const response = await api.post(`${ROLE_BASE}/`, roleData);
  return response.data;
};

/**
 * Update an existing admin register (Role)
 */
export const updateRole = async (id, roleData) => {
  const response = await api.patch(`${ROLE_BASE}/${id}/`, roleData);
  return response.data;
};

/**
 * Delete an admin register (Role)
 */
export const deleteRole = async (id) => {
  await api.delete(`${ROLE_BASE}/${id}/`);
  return true;
};
