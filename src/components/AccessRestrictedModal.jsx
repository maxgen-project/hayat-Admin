import React from "react";
import { ShieldAlert, X, Lock } from "lucide-react";

export default function AccessRestrictedModal({
  isOpen,
  onClose,
  title = "Access Restricted",
  message = "You do not have permission to perform this action.",
  actionText = "Understood",
}) {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-red-100 transform transition-all duration-300 scale-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Decorative Gradient Header */}
        <div className="h-3 bg-gradient-to-r from-red-500 via-rose-500 to-pink-500" />
        
        {/* Close Icon Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          title="Close"
        >
          <X size={18} />
        </button>

        <div className="p-6 sm:p-8 text-center flex flex-col items-center">
          {/* Icon Badge */}
          <div className="relative mb-5 flex items-center justify-center w-20 h-20 rounded-full bg-red-50 border border-red-100 shadow-inner">
            <div className="absolute inset-0 rounded-full bg-red-400/10 animate-ping" />
            <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-red-500/30">
              <ShieldAlert size={28} />
            </div>
            <div className="absolute -bottom-1 -right-1 bg-white p-1 rounded-full shadow-md border border-gray-100">
              <Lock size={12} className="text-red-600" />
            </div>
          </div>

          {/* Title */}
          <h3 className="text-2xl font-bold text-gray-900 tracking-tight mb-2">
            {title}
          </h3>

          {/* Message */}
          <p className="text-sm text-gray-600 leading-relaxed max-w-sm mb-6">
            {message}
          </p>

          {/* Action Button */}
          <button
            onClick={onClose}
            className="w-full py-3 px-6 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-semibold text-sm shadow-lg shadow-red-500/25 transition-all duration-200 hover:shadow-xl hover:shadow-red-500/40 active:scale-95"
          >
            {actionText}
          </button>
        </div>
      </div>
    </div>
  );
}
