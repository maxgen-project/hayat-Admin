import api from "./api.js";

const IPD_BASE = "/ipd";

export const getIpdsCount = async () => {
  const response = await api.get(`${IPD_BASE}/`);
  return response.data.count;
};

export const getIpds = async (params = {}, options = {}) => {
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

  const response = await api.get(`${IPD_BASE}/`, { params: cleanParams, ...axiosConfig });
  const data = response.data;
  let results = Array.isArray(data) ? data : (data.data || data.results || []);

  if (data && data.next && Array.isArray(results)) {
    let page = 2;
    let hasNext = true;
    while (hasNext) {
      if (signal?.aborted) break;
      const res = await api.get(`${IPD_BASE}/`, { params: { ...cleanParams, page }, ...axiosConfig });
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

export const getIpdss = async (params = {}) => {
  try {
    const queryString = new URLSearchParams(params).toString();

    const url = queryString
      ? `${IPD_BASE}/?${queryString}`
      : `${IPD_BASE}/`;

    const response = await api.get(url);

    return response;

  } catch (error) {
    console.error("Error fetching Ipds:", error);
    throw error;
  }
};


export const getIpdById = async (id) => {
  const response = await api.get(`${IPD_BASE}/${id}/`);
  return response.data;
};

export const createIpd = async (payload) => {
  const response = await api.post(`${IPD_BASE}/`, payload);
  return response.data;
};

export const updateIpd = async (id, payload) => {

  console.log(payload, typeof (id), id, "this is my friend  niti")
  const response = await api.patch(`${IPD_BASE}/${Number(id)}/`, payload);
  return response.data;
};

export const deleteIpd = async (id) => {
  await api.delete(`${IPD_BASE}/${id}/`);
  return true;
};

let pastHistoryCache = null;
let isFetchingPastHistory = false;

export const pastHistory = async () => {
  if (pastHistoryCache && pastHistoryCache.length > 0) {
    return pastHistoryCache;
  }

  try {
    const cached = localStorage.getItem("past_history_cache");
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        pastHistoryCache = parsed;
        return parsed;
      }
    }
  } catch (e) {}

  if (isFetchingPastHistory) {
    return new Promise(resolve => {
      const interval = setInterval(() => {
        if (pastHistoryCache && pastHistoryCache.length > 0) {
          clearInterval(interval);
          resolve(pastHistoryCache);
        }
      }, 50);
      setTimeout(() => { clearInterval(interval); resolve(pastHistoryCache || []); }, 5000);
    });
  }

  isFetchingPastHistory = true;
  let allResults = [];

  try {
    const initialPages = [1, 2, 3, 4, 5];
    const responses = await Promise.allSettled(
      initialPages.map(page => api.get(`/past_history/?page=${page}`))
    );

    responses.forEach(res => {
      if (res.status === 'fulfilled' && res.value?.data) {
        const d = res.value.data;
        const list = Array.isArray(d.data) ? d.data : Array.isArray(d.results) ? d.results : [];
        allResults = [...allResults, ...list];
      }
    });

    pastHistoryCache = allResults;
    try {
      localStorage.setItem("past_history_cache", JSON.stringify(allResults));
    } catch (e) {}
    isFetchingPastHistory = false;
    return allResults;
  } catch (error) {
    console.error("Error fetching past history:", error);
    isFetchingPastHistory = false;
    return allResults;
  }
};

export const createPastHistory = async (payload) => {
  const response = await api.post(`/past_history/`, payload);
  return response.data;
};

export const deleteIpdPastHistory = async (ipdId, index) => {
  const response = await api.delete(`/ipd_update/${ipdId}/past_historys/${index}/`);
  return response.data;
};

export const updateIpdPastHistory = async (ipdId, index, payload) => {
  const response = await api.patch(`/ipd_update/${ipdId}/past_historys/${index}/`, payload);
  return response.data;
};

export const updateSystemeticExamination = async (ipdId, index, payload) => {
  const response = await api.patch(`/ipd_update/${ipdId}/systemetic_examination/${index}/`, payload);
  return response.data;
}

export const deleteSystemeticExamination = async (ipdId, index) => {
  const response = await api.delete(`/ipd_update/${ipdId}/systemetic_examination/${index}/`);
  return response.data;
}

export const updateGeneralExamination = async (ipdId, index, payload) => {
  const response = await api.patch(`/ipd_update/${ipdId}/general_examination/${index}/`, payload);
  return response.data;
}

export const deleteGeneralExamination = async (ipdId, index) => {
  const response = await api.delete(`/ipd_update/${ipdId}/general_examination/${index}/`);
  return response.data;
}

export const updateDailyExamination = async (ipdId, index, payload) => {
  const response = await api.patch(`/ipd_update/${ipdId}/daily_examination/${index}/`, payload);
  return response.data;
}

export const deleteDailyExamination = async (ipdId, index) => {
  const response = await api.delete(`/ipd_update/${ipdId}/daily_examination/${index}/`);
  return response.data;
}

let personalHoCache = null;
let isFetchingPersonalHo = false;

export const personalHo = async () => {
  if (personalHoCache && personalHoCache.length > 0) {
    return personalHoCache;
  }

  try {
    const cached = localStorage.getItem("personal_ho_cache");
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        personalHoCache = parsed;
        return parsed;
      }
    }
  } catch (e) {}

  if (isFetchingPersonalHo) {
    return new Promise(resolve => {
      const interval = setInterval(() => {
        if (personalHoCache && personalHoCache.length > 0) {
          clearInterval(interval);
          resolve(personalHoCache);
        }
      }, 50);
      setTimeout(() => { clearInterval(interval); resolve(personalHoCache || []); }, 5000);
    });
  }

  isFetchingPersonalHo = true;
  let allResults = [];

  try {
    const initialPages = [1, 2, 3, 4, 5];
    const responses = await Promise.allSettled(
      initialPages.map(page => api.get(`/personal_ho/?page=${page}`))
    );

    responses.forEach(res => {
      if (res.status === 'fulfilled' && res.value?.data) {
        const d = res.value.data;
        const list = Array.isArray(d.data) ? d.data : Array.isArray(d.results) ? d.results : [];
        allResults = [...allResults, ...list];
      }
    });

    personalHoCache = allResults;
    try {
      localStorage.setItem("personal_ho_cache", JSON.stringify(allResults));
    } catch (e) {}
    isFetchingPersonalHo = false;
    return allResults;
  } catch (error) {
    console.error("Error fetching personal ho:", error);
    isFetchingPersonalHo = false;
    return allResults;
  }
};

export const createPersonalHo = async (payload) => {
  const response = await api.post(`/personal_ho/`, payload);
  return response.data;
};

export const updatePersonalHo = async (ipdId, index, payload) => {
  const response = await api.patch(`/ipd_update/${ipdId}/personal_H_O/${index}/`, payload);
  return response.data;
}

export const deletePersonalHo = async (ipdId, index) => {
  const response = await api.delete(`/ipd_update/${ipdId}/personal_H_O/${index}/`);
  return response.data;
}

let complaintCache = null;
let isFetchingComplaints = false;

export const complaint = async () => {
  if (complaintCache && complaintCache.length > 0) {
    return complaintCache;
  }

  // Check localStorage for instant response
  try {
    const cached = localStorage.getItem("chief_complaints_cache");
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        complaintCache = parsed;
        return parsed;
      }
    }
  } catch (e) {}

  if (isFetchingComplaints) {
    return new Promise(resolve => {
      const interval = setInterval(() => {
        if (complaintCache && complaintCache.length > 0) {
          clearInterval(interval);
          resolve(complaintCache);
        }
      }, 50);
      setTimeout(() => {
        clearInterval(interval);
        resolve(complaintCache || []);
      }, 5000);
    });
  }

  isFetchingComplaints = true;
  let allResults = [];

  try {
    // Parallel fetch first 10 pages for lightning fast response
    const initialPages = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const initialResponses = await Promise.allSettled(
      initialPages.map(page => api.get(`/complaint/?page=${page}`))
    );

    let hasMore = false;
    initialResponses.forEach(res => {
      if (res.status === 'fulfilled' && res.value?.data) {
        const data = res.value.data;
        const list = Array.isArray(data.data)
          ? data.data
          : Array.isArray(data.results)
          ? data.results
          : Array.isArray(data)
          ? data
          : [];
        allResults = [...allResults, ...list];
        if (data.next) hasMore = true;
      }
    });

    complaintCache = allResults;
    try {
      localStorage.setItem("chief_complaints_cache", JSON.stringify(allResults));
    } catch (e) {}
    isFetchingComplaints = false;

    // Background fetch next pages if any, without blocking UI
    if (hasMore) {
      (async () => {
        try {
          const nextPages = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
          const nextResponses = await Promise.allSettled(
            nextPages.map(page => api.get(`/complaint/?page=${page}`))
          );
          nextResponses.forEach(res => {
            if (res.status === 'fulfilled' && res.value?.data) {
              const data = res.value.data;
              const list = Array.isArray(data.data)
                ? data.data
                : Array.isArray(data.results)
                ? data.results
                : [];
              allResults = [...allResults, ...list];
            }
          });
          complaintCache = allResults;
          localStorage.setItem("chief_complaints_cache", JSON.stringify(allResults));
        } catch (e) {}
      })();
    }

    return allResults;
  } catch (error) {
    console.error("Error fetching complaints:", error);
    isFetchingComplaints = false;
    return allResults;
  }
};

export const createComplaint = async (payload) => {
  const response = await api.post(`/complaint/`, payload);
  return response.data;
};

export const deleteMasterComplaint = async (id) => {
  const response = await api.delete(`/complaint/${id}/`);
  if (complaintCache && Array.isArray(complaintCache)) {
    complaintCache = complaintCache.filter(c => c.id !== id);
  }
  return response.data;
};

export const deleteIpdComplaint = async (ipdId, index) => {
  const response = await api.delete(`/ipd_update/${ipdId}/daily_chief_complaints/${index}/`);
  return response.data;
};

export const updateIpdChiefComplaint = async (ipdId, index, payload) => {
  const response = await api.patch(`/ipd_update/${ipdId}/daily_chief_complaints/${index}/`, payload);
  return response.data;
};

let medicineCache = null;
let isFetchingMedicine = null;

export const medicine = async (type = "All") => {
  if (medicineCache && Array.isArray(medicineCache) && medicineCache.length > 500) {
    return medicineCache;
  }

  if (isFetchingMedicine) {
    return isFetchingMedicine;
  }

  isFetchingMedicine = (async () => {
    try {
      // Call unpaginated endpoint returning all 800+ medicines
      const response = await api.get(`/medicine/`);
      const data = response?.data;
      const list = Array.isArray(data)
        ? data
        : (Array.isArray(data?.data) ? data.data : (Array.isArray(data?.results) ? data.results : []));

      if (Array.isArray(list) && list.length > 0) {
        medicineCache = list;
        try {
          localStorage.setItem("ipd_medicine_cache", JSON.stringify(list));
        } catch (e) {}
        return list;
      }
    } catch (error) {
      console.error("Error fetching all medicines:", error);
    } finally {
      isFetchingMedicine = null;
    }

    if (medicineCache && Array.isArray(medicineCache) && medicineCache.length > 0) {
      return medicineCache;
    }

    try {
      const cached = localStorage.getItem("ipd_medicine_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          medicineCache = parsed;
          return parsed;
        }
      }
    } catch (e) {}

    return [];
  })();

  return isFetchingMedicine;
};

export const deleteMasterMedicine = async (id) => {
  const response = await api.delete(`/medicine/${id}/`);
  return response.data;
};

export const createMedicine = async (payload) => {
  const response = await api.post(`/medicine/`, payload);
  return response.data;
}

export const updateIpdMedicine = async (opdId, index, payload) => {
  const response = await api.patch(`/ipd_update/${opdId}/daily_given_treatment/${index}/`, payload);
  return response.data;
}

export const deleteIpddMedicine = async (opdId, index) => {
  const response = await api.delete(`/ipd_update/${opdId}/daily_given_treatment/${index}/`);
  return response.data;
}

let diagnosisCache = null;
let isFetchingDiagnosis = false;

export const diagnosis = async () => {
  if (diagnosisCache && diagnosisCache.length > 0) {
    return diagnosisCache;
  }

  try {
    const cached = localStorage.getItem("diagnosis_cache");
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        diagnosisCache = parsed;
        return parsed;
      }
    }
  } catch (e) {}

  if (isFetchingDiagnosis) {
    return new Promise(resolve => {
      const interval = setInterval(() => {
        if (diagnosisCache && diagnosisCache.length > 0) {
          clearInterval(interval);
          resolve(diagnosisCache);
        }
      }, 50);
      setTimeout(() => { clearInterval(interval); resolve(diagnosisCache || []); }, 5000);
    });
  }

  isFetchingDiagnosis = true;
  let allResults = [];

  try {
    const initialPages = [1, 2, 3, 4, 5];
    const responses = await Promise.allSettled(
      initialPages.map(page => api.get(`/diagnosis/?page=${page}`))
    );

    responses.forEach(res => {
      if (res.status === 'fulfilled' && res.value?.data) {
        const d = res.value.data;
        const list = Array.isArray(d.data) ? d.data : Array.isArray(d.results) ? d.results : [];
        allResults = [...allResults, ...list];
      }
    });

    diagnosisCache = allResults;
    try {
      localStorage.setItem("diagnosis_cache", JSON.stringify(allResults));
    } catch (e) {}
    isFetchingDiagnosis = false;
    return allResults;
  } catch (error) {
    console.error("Error fetching diagnosis:", error);
    isFetchingDiagnosis = false;
    return allResults;
  }
};

export const createDiagnosis = async (payload) => {
  const response = await api.post(`/diagnosis/`, payload);
  const created = response.data?.data || response.data || response;
  if (created && (created.id || created.diagnosis_name)) {
    if (diagnosisCache && Array.isArray(diagnosisCache)) {
      diagnosisCache.push(created);
    }
    try {
      const cached = localStorage.getItem("diagnosis_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          parsed.push(created);
          localStorage.setItem("diagnosis_cache", JSON.stringify(parsed));
          diagnosisCache = parsed;
        }
      }
    } catch (e) {}
  }
  return response.data;
};

export const deleteMasterDiagnosis = async (id) => {
  const response = await api.delete(`/diagnosis/${id}/`);
  if (diagnosisCache && Array.isArray(diagnosisCache)) {
    diagnosisCache = diagnosisCache.filter(d => Number(d.id) !== Number(id));
  }
  try {
    const cached = localStorage.getItem("diagnosis_cache");
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed)) {
        const updated = parsed.filter(d => Number(d.id) !== Number(id));
        localStorage.setItem("diagnosis_cache", JSON.stringify(updated));
        diagnosisCache = updated;
      }
    }
  } catch (e) {}
  return response.data;
};

export const updateIpdDiagnosis = async (ipdId, index, payload) => {
  const response = await api.patch(`/ipd_update/${ipdId}/provisional_diagnosis/${index}/`, payload);
  return response.data;
};

export const deleteIpdDiagnosis = async (ipdid, index) => {
  const response = await api.delete(`/ipd_update/${ipdid}/provisional_diagnosis/${index}/`);
  return response.data;
};

export const updateInvestigation = async (ipdId, index, payload) => {
  const response = await api.patch(`ipd_update/${ipdId}/investigation_chart/${index}/`, payload)
  return response.data;
}

export const deleteInvestigation = async (ipdid, index) => {
  const response = await api.delete(`ipd_update/${ipdid}/investigation_chart/${index}/`);
  return response.data
}

export const updateSugarChart = async (ipdId, index, payload) => {
  const response = await api.patch(`ipd_update/${ipdId}/bp_sugar_chart/${index}/`, payload)
  return response.data;
}

export const deleteSugarChart = async (ipdid, index) => {
  const response = await api.delete(`ipd_update/${ipdid}/bp_sugar_chart/${index}/`);
  return response.data
}

export const updateTreatmentChart = async (ipdId, index, payload) => {
  const response = await api.patch(`ipd_update/${ipdId}/treatment_chart/${index}/`, payload)
  return response.data;
}

export const deleteTreatmentChart = async (ipdid, index) => {
  const response = await api.delete(`ipd_update/${ipdid}/treatment_chart/${index}/`);
  return response.data
}

export const updatePaymentDetail = async (ipdId, payload) => {
  const response = await api.post(`ipd_update/${ipdId}/payment/`, payload)
  return response.data
}

export const updatePayments = async (ipdId, index, payload) => {
  const response = await api.patch(`ipd_update/${ipdId}/update_payment/${index}/`, payload)
  return response.data;
}

export const deletePayment = async (ipdid, index) => {
  const response = await api.delete(`ipd_update/${ipdid}/update_payment/${index}/`);
  return response.data;
};

export const hospitalServices = async () => {
  let allResults = [];
  let page = 1;
  let hasNext = true;

  while (hasNext) {
    const response = await api.get(`hospital_service/?page=${page}`);
    const data = response.data;

    if (Array.isArray(data.data)) {
      allResults = [...allResults, ...data.data];
    }

    hasNext = data.next !== null; // Django pagination
    page++;
  }
  return allResults;
}

export const createHospitalServices = async (payload) => {
  const response = await api.post(`hospital_service/`, payload);
  return response.data;
}

export const ipdDailyRound = async () => {
  let allResults = [];
  let page = 1;
  let hasNext = true;

  while (hasNext) {
    const response = await api.get(`ipd_daily_round/?page=${page}`);
    const data = response.data;

    if (Array.isArray(data.data)) {
      allResults = [...allResults, ...data.data];
    }

    hasNext = data.next !== null; // Django pagination
    page++;
  }
  return allResults;
}

export const getIpdDailyRoundById = async (id) => {
  let allResults = [];
  let page = 1;
  let hasNext = true;

  while (hasNext) {
    try {
      const response = await api.get(`ipd_daily_round/ipd_id/${id}/?page=${page}`);
      const resData = response.data;

      if (Array.isArray(resData)) {
        return { data: resData };
      }

      const items = Array.isArray(resData?.data)
        ? resData.data
        : Array.isArray(resData?.results)
          ? resData.results
          : [];

      allResults = [...allResults, ...items];

      if (resData?.next && items.length > 0) {
        page++;
      } else {
        hasNext = false;
      }
    } catch (error) {
      if (page === 1) {
        try {
          const fallback = await api.get(`ipd_daily_round/ipd_id/${id}/`);
          const fallbackData = fallback.data;
          if (Array.isArray(fallbackData)) return { data: fallbackData };
          if (Array.isArray(fallbackData?.data)) return { data: fallbackData.data };
          if (Array.isArray(fallbackData?.results)) return { data: fallbackData.results };
          return { data: [fallbackData].filter(Boolean) };
        } catch (fbErr) {
          console.error("Error fetching daily rounds by IPD ID:", fbErr);
          throw fbErr;
        }
      }
      hasNext = false;
    }
  }

  return { data: allResults };
};

export const createIpdDailyRound = async (payload) => {
  const response = await api.post(`ipd_daily_round/`, payload);
  return response.data;
};

export const updateIpdDailyRound = async (id, payload) => {
  const response = await api.patch(`ipd_daily_round/${id}/`, payload);
  return response.data;
};

export const deleteIpdDailyRound = async (id) => {
  try {
    const response = await api.delete(`ipd_daily_round/${id}/`);
    return response.data;
  } catch (err) {
    const response = await api.patch(`ipd_daily_round/${id}/`, { is_delete: true });
    return response.data;
  }
};

export const deleteIpdDailyRoundChiefComplaint = async (ipdId, index) => {
  const response = await api.delete(`/ipd_daily_round_update/${ipdId}/daily_chief_complaints/${index}/`);
  return response.data;
};

export const updateIpdDailyRoundChiefComplaint = async (ipdId, index, payload) => {
  const response = await api.patch(`/ipd_daily_round_update/${ipdId}/daily_chief_complaints/${index}/`, payload);
  return response.data;
};

export const updateIpdDailyRoundDailyExamination = async (ipdId, index, payload) => {
  const response = await api.patch(`/ipd_daily_round_update/${ipdId}/daily_examination/${index}/`, payload);
  return response.data;
}

export const deleteIpdDailyRoundDailyExamination = async (ipdId, index) => {
  const response = await api.delete(`/ipd_daily_round_update/${ipdId}/daily_examination/${index}/`);
  return response.data;
}

export const updateIpdDailyRoundMedicine = async (opdId, index, payload) => {
  const response = await api.patch(`/ipd_daily_round_update/${opdId}/daily_given_treatment/${index}/`, payload);
  return response.data;
}

export const deleteIpdDailyRounddMedicine = async (opdId, index) => {
  const response = await api.delete(`/ipd_daily_round_update/${opdId}/daily_given_treatment/${index}/`);
  return response.data;
}

export const createDischargeIpd = async (payload) => {
  const response = await api.post(`discharge_ipd/`, payload);
  return response.data;
};

export const updateDischargeIpd = async (id, payload) => {
  const response = await api.patch(`discharge_ipd/${id}/`, payload);
  return response.data;
};

// Delete a specific treatment_chart item from a discharge record by item index
export const deleteDischargeIpdTreatment = async (dischargeId, index) => {
  const response = await api.delete(`/discharge_ipd_update/${dischargeId}/treatment_chart/${index}/`);
  return response.data;
};

// Delete a specific Rx item from a discharge record by item index
export const deleteDischargeIpdRx = async (dischargeId, index) => {
  const response = await api.delete(`/discharge_ipd_update/${dischargeId}/Rx/${index}/`);
  return response.data;
};

export const getDischargeByIpdId = async (ipdId) => {
  const response = await api.get(`discharge_ipd/${ipdId}/`);
  return response.data;
};

export const getDischargeByIpdRecordId = async (ipdId, patientName = "") => {
  if (!ipdId) return null;
  try {
    if (patientName && String(patientName).trim()) {
      try {
        const searchRes = await api.get(`/discharge_ipd/`, {
          params: { search: String(patientName).trim() }
        });
        const list = Array.isArray(searchRes.data)
          ? searchRes.data
          : (searchRes.data?.data || searchRes.data?.results || []);
        const matched = list.find(r => {
          const rIpd = typeof r.ipd_data === "object" ? r.ipd_data?.id : r.ipd_data;
          return Number(rIpd) === Number(ipdId);
        });
        if (matched) return matched;
      } catch (e) {
        // Fallback to full list lookup if search fails
      }
    }

    const response = await api.get(`/discharge_ipd/`, {
      params: { page_size: "all" }
    });
    const records = Array.isArray(response.data)
      ? response.data
      : (response.data?.data || response.data?.results || []);

    const record = records.find(r => {
      const rIpd = typeof r.ipd_data === "object" ? r.ipd_data?.id : r.ipd_data;
      return Number(rIpd) === Number(ipdId);
    });
    return record || null;
  } catch (error) {
    console.error('Error finding discharge record by IPD ID:', error);
    return null;
  }
};

export const checkDischargeExists = async (ipdId, patientName = "") => {
  return await getDischargeByIpdRecordId(ipdId, patientName);
};

const formatApiErrorMessage = (data, fallback = "Bulk delete request failed") => {
  if (!data || typeof data !== "object") return fallback;
  if (typeof data.message === "string" && data.message.trim()) return data.message;
  if (typeof data.detail === "string" && data.detail.trim()) return data.detail;
  if (data.errors) {
    if (typeof data.errors === "string") return data.errors;
    if (typeof data.errors === "object") {
      const parts = Object.entries(data.errors).map(([k, v]) => {
        const val = Array.isArray(v) ? v.join(", ") : (typeof v === "object" ? JSON.stringify(v) : String(v));
        return `${k}: ${val}`;
      });
      if (parts.length > 0) return parts.join(" | ");
    }
  }
  if (data.status && data.status !== "success") {
    return String(data.status);
  }
  return fallback;
};

const assertBulkDeleteSuccess = (data) => {
  if (!data || typeof data !== "object") {
    const err = new Error("Unexpected response from server");
    err.apiData = data;
    throw err;
  }
  if (data.status !== "success") {
    const err = new Error(formatApiErrorMessage(data));
    err.apiStatus = data.status;
    err.apiData = data;
    throw err;
  }
  return data;
};

export const previewBulkDeleteIpd = async (startDate, endDate, options = {}) => {
  const axiosConfig = options?.signal ? { signal: options.signal } : {};
  const response = await api.get(`${IPD_BASE}/bulk_delete/`, {
    params: {
      start_date: startDate,
      end_date: endDate,
    },
    ...axiosConfig,
  });
  return assertBulkDeleteSuccess(response.data);
};

export const executeBulkDeleteIpd = async (startDate, endDate, confirmCount) => {
  const response = await api.post(`${IPD_BASE}/bulk_delete/`, {
    start_date: startDate,
    end_date: endDate,
    confirm_count: confirmCount,
  });
  return assertBulkDeleteSuccess(response.data);
};