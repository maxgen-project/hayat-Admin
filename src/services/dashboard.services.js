import api from "./api"; // or your axios instance

export async function getDashboardAnalytics() {
  try {
    const response = await api.get("/superadmin_analytics/");
    return response.data.data;
  } catch (error) {
    console.error("Error fetching dashboard analytics:", error);
    throw error;
  }
}