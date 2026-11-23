import React, { useState, useEffect, useCallback, useRef } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import reviews from '../data/reviewsData.json';

export default function ReviewCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: 'start',
    dragFree: true, // Makes manual dragging and continuous auto-scroll feel silky smooth
  });

  const [scrollProgress, setScrollProgress] = useState(0);
  const [thumbWidth, setThumbWidth] = useState(33.33);
  const trackRef = useRef(null);
  const isDraggingRef = useRef(false);
  const isPausedRef = useRef(false);

  const onScroll = useCallback((api) => {
    const rawProgress = api.scrollProgress();
    const wrappedProgress = ((rawProgress % 1) + 1) % 1;
    setScrollProgress(wrappedProgress * 100);
  }, []);

  const updateThumbSize = useCallback((api) => {
    const snapCount = api.scrollSnapList().length;
    if (snapCount > 1) {
      setThumbWidth(Math.max(20, 100 / snapCount));
    } else {
      setThumbWidth(100);
    }
  }, []);

  // Sync scrollbar state with Embla
  useEffect(() => {
    if (!emblaApi) return;

    updateThumbSize(emblaApi);
    onScroll(emblaApi);

    emblaApi
      .on('reInit', updateThumbSize)
      .on('reInit', onScroll)
      .on('scroll', onScroll);

    return () => {
      emblaApi
        .off('reInit', updateThumbSize)
        .off('reInit', onScroll)
        .off('scroll', onScroll);
    };
  }, [emblaApi, onScroll, updateThumbSize]);

  // Continuous infinite self-scroll loop
  useEffect(() => {
    if (!emblaApi) return;

    let animationFrameId;
    const speed = 0.6; // Pixels per frame (~36px/sec at 60fps — increase for faster scroll)

    const autoScroll = () => {
      if (!isPausedRef.current && !isDraggingRef.current) {
        const engine = emblaApi.internalEngine();
        engine.location.add(-speed);
        engine.target.set(engine.location);
        engine.scrollLooper.loop(-1);
        engine.slideLooper.loop();
        engine.translate.to(engine.location);
        onScroll(emblaApi);
      }
      animationFrameId = requestAnimationFrame(autoScroll);
    };

    animationFrameId = requestAnimationFrame(autoScroll);

    return () => cancelAnimationFrame(animationFrameId);
  }, [emblaApi, onScroll]);

  // Click or drag directly on the scrollbar track
  const seekToClientX = useCallback(
    (clientX) => {
      if (!emblaApi || !trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const snapList = emblaApi.scrollSnapList();
      const targetIndex = Math.round(ratio * (snapList.length - 1));
      emblaApi.scrollTo(targetIndex);
    },
    [emblaApi]
  );

  const handlePointerDown = (e) => {
    isDraggingRef.current = true;
    isPausedRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    seekToClientX(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    seekToClientX(e.clientX);
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    isPausedRef.current = false;
  };

  const thumbLeft = (scrollProgress / 100) * (100 - thumbWidth);

  return (
    <section className="w-full py-16 px-6 bg-cream">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Centered Section Header */}
        <div className="text-center">
          <h2 className="font-serif text-4xl md:text-5xl text-espresso">
            customer reviews.
          </h2>
        </div>

        {/* Deep Pink Container Box (pauses auto-scroll on hover/touch) */}
        <div
          onMouseEnter={() => (isPausedRef.current = true)}
          onMouseLeave={() => {
            if (!isDraggingRef.current) isPausedRef.current = false;
          }}
          onTouchStart={() => (isPausedRef.current = true)}
          onTouchEnd={() => (isPausedRef.current = false)}
          className="w-full bg-[#df768f] rounded-[2rem] p-6 md:p-8 shadow-sm overflow-hidden space-y-6"
        >
          {/* Embla Viewport */}
          <div className="overflow-hidden py-2 cursor-grab active:cursor-grabbing" ref={emblaRef}>
            <div className="flex -ml-6">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="pl-6 flex-[0_0_100%] md:flex-[0_0_33.333333%] min-w-0"
                >
                  <div className="bg-cream rounded-[1.5rem] p-8 shadow-sm flex flex-col justify-between min-h-[340px] h-full">
                    <div>
                      {/* Top Row: Name & Stars */}
                      <div className="flex items-center gap-4 mb-6">
                        <h3 className="font-serif text-lg text-espresso font-medium">{rev.name}</h3>
                        <div className="flex gap-0.5 text-stone-300 text-sm">
                          <div className="flex gap-0.5 text-sm">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <span key={i} className={i < rev.rating ? 'text-amber-400' : 'text-stone-300'}>
                                ★
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Review Content */}
                      <div className="space-y-3">
                        <h4 className="font-serif text-rose-btn text-xl">{rev.item}</h4>
                        <p className="text-stone-600 text-sm md:text-base leading-relaxed">
                          {rev.review}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Cream Scrollbar Track & Thumb */}
          {thumbWidth < 100 && (
            <div className="px-2 pt-1">
              <div
                ref={trackRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                role="slider"
                aria-label="Scroll reviews"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(scrollProgress)}
                tabIndex={0}
                className="relative w-full h-2.5 bg-cream/35 rounded-full cursor-pointer touch-none"
              >
                <div
                  className="absolute top-0 h-full bg-cream rounded-full shadow-xs transition-[width] duration-150"
                  style={{
                    width: `${thumbWidth}%`,
                    left: `${thumbLeft}%`,
                  }}
                />
              </div>
            </div>
          )}

        </div>

      </div>
    </section>
  );
}