import api from "./api.js";

const COMPLAINT_BASE = "/complaint";

/**
 * Progressively fetch complaints in parallel batches.
 * Calls onChunkReceived(accumulatedData) as soon as data arrives,
 * allowing instant UI rendering without waiting for all pages.
 */
export const getComplaintsProgressive = async (onChunkReceived) => {
  let allResults = [];
  const seenIds = new Set();

  const addItems = (items) => {
    if (!Array.isArray(items)) return;
    let newItemsAdded = false;
    items.forEach((item) => {
      const id = item?.id || item?._id || item?.name;
      if (id && !seenIds.has(id)) {
        seenIds.add(id);
        allResults.push(item);
        newItemsAdded = true;
      }
    });
    if (newItemsAdded && onChunkReceived) {
      onChunkReceived([...allResults]);
    }
  };

  try {
    // Phase 1: Fetch pages 1 to 5 in parallel for INSTANT display
    const initialPages = [1, 2, 3, 4, 5];
    const initialResponses = await Promise.allSettled(
      initialPages.map((p) => api.get(`${COMPLAINT_BASE}/?page=${p}`))
    );

    let hasMorePages = false;

    initialResponses.forEach((res) => {
      if (res.status === "fulfilled") {
        const data = res.value.data;
        const list = Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.results)
          ? data.results
          : Array.isArray(data)
          ? data
          : [];
        addItems(list);
        if (data?.next) {
          hasMorePages = true;
        }
      }
    });

    // Fallback if initial parallel batch returned no items
    if (allResults.length === 0) {
      const fallback = await api.get(`${COMPLAINT_BASE}/`);
      const list = Array.isArray(fallback.data?.data)
        ? fallback.data.data
        : Array.isArray(fallback.data?.results)
        ? fallback.data.results
        : Array.isArray(fallback.data)
        ? fallback.data
        : [];
      addItems(list);
      return allResults;
    }

    // Phase 2: Fetch remaining pages in parallel batches of 5 in background
    if (hasMorePages) {
      let currentStartPage = 6;
      let continueFetching = true;

      while (continueFetching && currentStartPage <= 100) {
        const batchPages = [
          currentStartPage,
          currentStartPage + 1,
          currentStartPage + 2,
          currentStartPage + 3,
          currentStartPage + 4,
        ];
        const batchResponses = await Promise.allSettled(
          batchPages.map((p) => api.get(`${COMPLAINT_BASE}/?page=${p}`))
        );

        let batchHasNext = false;
        let successfulFetch = false;

        batchResponses.forEach((res) => {
          if (res.status === "fulfilled") {
            successfulFetch = true;
            const data = res.value.data;
            const list = Array.isArray(data?.data)
              ? data.data
              : Array.isArray(data?.results)
              ? data.results
              : [];
            if (list.length > 0) {
              addItems(list);
            }
            if (data?.next) {
              batchHasNext = true;
            }
          }
        });

        if (!successfulFetch || !batchHasNext) {
          continueFetching = false;
        } else {
          currentStartPage += 5;
        }
      }
    }

    return allResults;
  } catch (error) {
    console.error("Error in getComplaintsProgressive:", error);
    return allResults;
  }
};

export const getComplaints = async () => {
  return getComplaintsProgressive();
};

export const createComplaint = async (payload) => {
  const response = await api.post(`${COMPLAINT_BASE}/`, payload);
  return response.data;
};

export const updateComplaint = async (id, payload) => {
  const response = await api.patch(`${COMPLAINT_BASE}/${id}/`, payload);
  return response.data;
};

export const deleteComplaint = async (id) => {
  await api.delete(`${COMPLAINT_BASE}/${id}/`);
  return true;
};
