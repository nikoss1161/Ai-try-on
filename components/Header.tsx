
import React from 'react';
import { ShoeIcon } from './IconComponents';

export const Header: React.FC = () => {
  return (
    <header className="bg-white shadow-md">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center h-16">
          <div className="flex items-center space-x-3">
             <ShoeIcon />
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800 tracking-tight">
              AI Shoe Virtual Try-On
            </h1>
          </div>
        </div>
      </div>
    </header>
  );
};