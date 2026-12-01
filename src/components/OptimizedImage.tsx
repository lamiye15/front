import React, { useState, useEffect } from 'react';
import {
  FALLBACK_VILLA_IMAGE,
  getOptimizedImageUrl,
  getResponsiveImageSrcSet,
} from '../utils/imageOptimizer';

interface OptimizedImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  alt: string;
  targetWidth?: number;
  quality?: number;
  sizes?: string;
  priority?: boolean;
  fallbackSrc?: string;
  wrapperClassName?: string;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  targetWidth = 800,
  quality = 75,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  priority = false,
  fallbackSrc = FALLBACK_VILLA_IMAGE,
  className = '',
  wrapperClassName = '',
  style,
  ...rest
}) => {
  const [resolvedSrc, setResolvedSrc] = useState(() => getOptimizedImageUrl(src, targetWidth, quality));
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setResolvedSrc(getOptimizedImageUrl(src, targetWidth, quality));
    setIsLoaded(false);
  }, [src, targetWidth, quality]);

  const srcSet = getResponsiveImageSrcSet(resolvedSrc, [400, 800, 1200], quality);

  return (
    <div className={`relative h-full w-full overflow-hidden bg-neutral-900 ${wrapperClassName}`}>
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-r from-neutral-900 via-neutral-800/80 to-neutral-900"
        />
      )}
      <img
        {...rest}
        src={resolvedSrc}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        referrerPolicy="no-referrer"
        style={style}
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (resolvedSrc !== fallbackSrc) {
            setResolvedSrc(fallbackSrc);
          } else {
            setIsLoaded(true);
          }
        }}
        className={`${className} transition-opacity duration-500 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};
