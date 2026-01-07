import React from 'react';

interface ContainerProps {
	children: React.ReactNode;
	className?: string;
}

const Container: React.FC<ContainerProps> = ({ children, className = '' }) => {
	return (
		<div className={`w-full px-4 sm:px-6 lg:px-8 ${className}`}>
			<div className="max-w-7xl mx-auto">
				{children}
			</div>
		</div>
	);
};

export default Container;

