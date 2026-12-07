import React from 'react';

interface BentoItemProps {
    className?: string;
    children: React.ReactNode;
    rotation?: string;
}

const BentoItem: React.FC<BentoItemProps> = ({ className = '', children, rotation = '0deg' }) => {
    return (
        <div
            className={`bento-item relative p-6 rounded-3xl bg-white/5 border border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:bg-white/10 hover:shadow-[0_8px_30px_rgba(245,158,11,0.15)] hover:!rotate-0 hover:scale-[1.02] transition-all duration-300 overflow-hidden group hover:z-50 ${className}`}
            style={{ rotate: rotation }}
        >
            <div className="content-wrapper relative z-10 h-full w-full flex flex-col">
                {children}
            </div>
        </div>
    );
};

export default BentoItem;
