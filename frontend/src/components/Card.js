import React from 'react';

export default function Card({children, className=''}){
  return (
    <div className={`rounded-card bg-white shadow-sm p-4 ${className}`}>{children}</div>
  );
}
