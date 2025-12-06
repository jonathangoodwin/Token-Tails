import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
}

export const PixelButton: React.FC<ButtonProps> = ({ children, variant = 'primary', className = '', ...props }) => {
  const baseStyles = "px-4 py-2 text-xl transition-transform active:scale-95 border-b-4 border-r-4 focus:outline-none";
  
  const variants = {
    primary: "bg-indigo-500 text-white border-indigo-700 hover:bg-indigo-400",
    secondary: "bg-pink-300 text-indigo-900 border-pink-500 hover:bg-pink-200",
    danger: "bg-red-400 text-white border-red-600 hover:bg-red-300",
  };

  return (
    <button className={`${baseStyles} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export const PixelCard: React.FC<{ children: React.ReactNode; className?: string; title?: string }> = ({ children, className = '', title }) => {
  return (
    <div className={`bg-white border-4 border-indigo-200 p-4 pixel-shadow ${className}`}>
      {title && (
        <div className="bg-indigo-100 -mx-4 -mt-4 mb-4 p-2 border-b-4 border-indigo-200">
          <h3 className="text-xl font-bold text-indigo-800 uppercase tracking-wider">{title}</h3>
        </div>
      )}
      {children}
    </div>
  );
};

export const PixelBadge: React.FC<{ status: 'active' | 'pending' }> = ({ status }) => {
  const styles = {
    active: "bg-yellow-200 text-yellow-800 border-yellow-400", // Updated to Cat Yellow
    pending: "bg-amber-100 text-amber-700 border-amber-300"
  };

  return (
    <span className={`px-2 py-1 text-lg font-bold uppercase border-2 ${styles[status]}`}>
      {status === 'active' ? 'Shelters Live' : 'Shelters Coming Soon'}
    </span>
  );
};

export const LoadingSpinner: React.FC = () => (
  <div className="flex justify-center items-center p-4">
    <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent"></div>
    <span className="ml-3 text-lg">Processing bits...</span>
  </div>
);