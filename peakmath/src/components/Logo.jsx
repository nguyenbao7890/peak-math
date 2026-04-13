import React from 'react';

// Bảo hãy thay 'image_299aa2.png' bằng đường dẫn thực tế trong thư mục assets của bạn
// Ví dụ: import logoImg from '../assets/logo.png';

export default function Logo({ className = "h-12" }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <img 
        src="/logo.png" 
        alt="PeakMath Logo" 
        className="h-full object-contain"
      />
    </div>
  );
}