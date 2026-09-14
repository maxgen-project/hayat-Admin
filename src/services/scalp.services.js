import api from "./api.js";

const SCALP_BASE = "/scalp";

export const getScalps = async (params = {}, options = {}) => {
  let actualParams = params;
  let actualOptions = options;
  if (params && (params.signal || params.headers)) {
    actualOptions = params;
    actualParams = {};
  }

  const signal = actualOptions?.signal || null;
  const axiosConfig = signal ? { signal } : {};

  try {
    const cleanParams = {};
    if (typeof actualParams === "object" && actualParams !== null) {
      for (const [key, value] of Object.entries(actualParams)) {
        if (value !== undefined && value !== null && value !== "" && key !== "signal") {
          cleanParams[key] = value;
        }
      }
    }

    cleanParams.all = true;
    cleanParams.page_size = "all";

    const response = await api.get(`${SCALP_BASE}/`, { params: cleanParams, ...axiosConfig });
    const data = response.data;
    let results = Array.isArray(data) ? data : (data.data || data.results || []);

    if (data && data.next && Array.isArray(results)) {
      let page = 2;
      let hasNext = true;
      while (hasNext) {
        if (signal?.aborted) break;
        const res = await api.get(`${SCALP_BASE}/`, { params: { ...cleanParams, page }, ...axiosConfig });
        const pageData = res.data;
        const list = Array.isArray(pageData) ? pageData : (pageData.data || pageData.results || []);
        results = [...results, ...list];
        hasNext = pageData.next !== null;
        page++;
        if (page > 1000) break;
      }
    }

    return results;
  } catch (error) {
    if (error?.name === "CanceledError" || error?.name === "AbortError" || error?.code === "ERR_CANCELED") {
      throw error;
    }
    console.error("Error fetching scalps:", error);
    throw error;
  }
};