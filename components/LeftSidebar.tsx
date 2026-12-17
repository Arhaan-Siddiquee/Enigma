"use client";

import { useMemo } from "react";
import Image from "next/image";
import { Layers } from "lucide-react";

import { getShapeInfo } from "@/lib/utils";

const LeftSidebar = ({ allShapes }: { allShapes: Array<any> }) => {
  // The layer list changes when canvas objects are added or removed.
  const memoizedShapes = useMemo(
    () => (
      <section
        className='editor-panel editor-layers max-sm:hidden'
        aria-label='Layers'
      >
        <h3 className='editor-heading'>
          <Layers size={17} aria-hidden='true' /> Layers
          <span>{allShapes.length}</span>
        </h3>
        {allShapes.length === 0 && (
          <div className='editor-empty'>
            <Image
              src='/landing/layers.webp'
              alt=''
              width={100}
              height={100}
              unoptimized
            />
            <strong>No layers yet</strong>
            <p>Draw a shape or add text to see it here.</p>
          </div>
        )}
        <div className='editor-layer-list'>
          {allShapes?.map((shape: any) => {
            const info = getShapeInfo(shape[1]?.type);

            return (
              <div key={shape[1]?.objectId}>
                <Image src={info?.icon} alt='Layer' width={16} height={16} />
                <h3 className='capitalize'>{info.name}</h3>
              </div>
            );
          })}
        </div>
      </section>
    ),
    [allShapes?.length]
  );

  return memoizedShapes;
};

export default LeftSidebar;
