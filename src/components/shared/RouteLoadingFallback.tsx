import React from 'react';
import ListSkeleton from '@/components/shared/ListSkeleton';

/**
 * Mens en side hentes: en tynd linje i Polygon-blå glider over toppen, og skelettet holder pladsen,
 * så siden ikke hopper, når den kommer.
 */
const RouteLoadingFallback: React.FC = () => {
  return (
    <div className="min-h-dvh bg-background" aria-busy="true">
      <div role="progressbar" aria-label="Indlæser" className="fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden bg-primary/15">
        <span className="facet-route-progress block h-full w-1/3 rounded-full bg-primary" />
      </div>
      <ListSkeleton />
    </div>
  );
};

export default RouteLoadingFallback;
