import { useEffect, useState } from "react";
import { getIpdById } from "../services/ipd.services";

export default function IpdFooterSummary({ id }) {
  const [ipd, setIpd] = useState(null);

  useEffect(() => {
    fetchIpd();
    window.addEventListener('ipd_info_updated', fetchIpd);
    return () => window.removeEventListener('ipd_info_updated', fetchIpd);
  }, [id]);

  const fetchIpd = async () => {
    try {
      const res = await getIpdById(id);
      const ipdData = Array.isArray(res.data) ? res.data[0] : res.data;
      setIpd(ipdData);
    } catch (error) {
      console.error("Error fetching IPD for summary:", error);
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'occupied': return 'text-red-600 bg-red-50';
      case 'available':
      case 'vacant': return 'text-green-600 bg-green-50';
      case 'reserved': return 'text-yellow-600 bg-yellow-50';
      case 'maintenance': return 'text-gray-600 bg-gray-50';
      default: return 'text-blue-600 bg-blue-50';
    }
  };

  if (!ipd) return null;

  return (
    <div className="space-y-2 mt-2 mb-4 max-w-5xl">
      {/* Services Card */}
      {ipd.service_id && ipd.service_id.length > 0 && (
        <div className="bg-white rounded-lg shadow-2xs border border-gray-200 p-2.5">
          <div className="flex justify-between items-center mb-2 pb-1 border-b border-gray-100">
            <h4 className="font-bold text-xs text-gray-700 uppercase tracking-wider">
              Selected Services ({ipd.service_id.length})
            </h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {ipd.service_id.map((service, index) => (
              <div
                key={service.id || index}
                className="flex items-center gap-2 bg-blue-50/60 rounded-md px-2.5 py-1 border border-blue-200"
              >
                <span className="text-xs font-bold text-blue-950 uppercase">
                  {service.service_name || "Service"}
                </span>
                <span className="text-xs font-black text-blue-700">
                  ₹{service.service_price || "0"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
