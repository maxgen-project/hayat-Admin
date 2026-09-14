import api from "./api.js";

const LABFORM_BASE = "/labform";

export const getLabFormsCount = async () => {
  const response = await api.get(`${LABFORM_BASE}/`);
  return response.data.count;
};

export const getLabForms = async (params = {}, options = {}) => {
  let actualParams = params;
  let actualOptions = options;
  if (params && (params.signal || params.headers)) {
    actualOptions = params;
    actualParams = {};
  }

  const signal = actualOptions?.signal || null;
  const axiosConfig = signal ? { signal } : {};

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

  const response = await api.get(`${LABFORM_BASE}/`, { params: cleanParams, ...axiosConfig });
  const data = response.data;
  let results = Array.isArray(data) ? data : (data.data || data.results || []);

  if (data && data.next && Array.isArray(results)) {
    let page = 2;
    let hasNext = true;
    while (hasNext) {
      if (signal?.aborted) break;
      const res = await api.get(`${LABFORM_BASE}/`, { params: { ...cleanParams, page }, ...axiosConfig });
      const pageData = res.data;
      const list = Array.isArray(pageData) ? pageData : (pageData.data || pageData.results || []);
      results = [...results, ...list];
      hasNext = pageData.next !== null;
      page++;
      if (page > 1000) break;
    }
  }

  return results;
};


export const createLabForm = async (labData) => {
  const response = await api.post(`${LABFORM_BASE}/`, labData);
  return response.data;
};

export const updateLabForm = async (id, labData) => {
  const response = await api.patch(`${LABFORM_BASE}/${id}/`, labData);
  return response.data;
};

export const deleteLabForm = async (id) => {
  await api.delete(`${LABFORM_BASE}/${id}/`);
  return true;
};
export const addLabPayment = async (labId, payload) => {
  const response = await api.post(`/labform_update/${labId}/payment/`, payload);
  return response.data;
};

export const deleteLabPayment = async (labId, index) => {
  const response = await api.delete(
    `/labform_update/${labId}/update_payment/${index}/`
  );
  return response.data;
};