const LoadingSpinner = ({ size = 'md', fullPage = false }) => {
  const sizeClass = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-12 h-12' : 'w-8 h-8';

  if (fullPage) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="text-center">
        <div className={`${sizeClass} border-gray-700 border-t-blue-500 rounded-full animate-spin mx-auto mb-4`} style={{ borderWidth: '3px' }} />
        <p className="text-gray-500 text-sm font-medium">Loading...</p>
      </div>
    </div>
  );

  return (
    <div className="flex items-center justify-center py-12">
      <div className={`${sizeClass} border-gray-700 border-t-blue-500 rounded-full animate-spin`} style={{ borderWidth: '3px' }} />
    </div>
  );
};

export default LoadingSpinner;
