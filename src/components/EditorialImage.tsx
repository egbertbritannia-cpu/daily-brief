import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface EditorialImageProps {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
  aspectClass?: string;
}

export function EditorialImage({
  src,
  alt,
  caption,
  className = '',
  aspectClass = 'aspect-[16/10]',
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={`flex flex-col ${className}`}>
      <div
        className={`relative w-full overflow-hidden rounded-sm border border-[#E2E5E9] bg-[#ECEFF3] ${aspectClass}`}
      >
        {!failed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F1F3F5] to-[#E4E8EE] px-6 text-center text-[#5C636E]">
            <BookOpen className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
            <span className="font-serif text-sm text-[#111315]">{alt}</span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2 font-serif text-xs italic text-[#5C636E]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
