import React, { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { StudioItemConfig } from '../data/studioItems';
import { ProjectCardVisual } from './ProjectCardVisual';

interface PhysicsItemsLayerProps {
  items: StudioItemConfig[];
  draggingId: string | null;
  registerElement: (id: string, el: HTMLDivElement | null) => void;
  onSelectProject: (item: StudioItemConfig) => void;
  onSelectBuoy: () => void;
}

const CLICK_MAX_DISTANCE = 6.5;
const CLICK_MAX_DURATION_MS = 380;

export const PhysicsItemsLayer: React.FC<PhysicsItemsLayerProps> = ({
  items,
  draggingId,
  registerElement,
  onSelectProject,
  onSelectBuoy,
}) => {
  const pointerDownRef = useRef<{
    id: string;
    x: number;
    y: number;
    time: number;
  } | null>(null);

  const handlePointerDown = (id: string, e: React.PointerEvent) => {
    pointerDownRef.current = {
      id,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
  };

  const handlePointerUp = (item: StudioItemConfig, e: React.PointerEvent) => {
    const start = pointerDownRef.current;
    pointerDownRef.current = null;
    if (!start || start.id !== item.id) return;

    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    const elapsed = performance.now() - start.time;

    if (dist <= CLICK_MAX_DISTANCE && elapsed <= CLICK_MAX_DURATION_MS) {
      if (item.kind === 'project') {
        onSelectProject(item);
      } else if (item.kind === 'buoy') {
        onSelectBuoy();
      }
    }
  };

  return (
    <div className="physics-items-layer" aria-label="Interactive portfolio items">
      {items.map((item) => {
        const isDragging = draggingId === item.id;

        if (item.kind === 'project' && item.project) {
          return (
            <div
              key={item.id}
              ref={(el) => registerElement(item.id, el)}
              className={`phys-item phys-project-card ${isDragging ? 'is-dragging' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`Open ${item.title} details. Drag to move in water.`}
              onPointerDown={(e) => handlePointerDown(item.id, e)}
              onPointerUp={(e) => handlePointerUp(item, e)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectProject(item);
                }
              }}
            >
              <div className="project-card-preview">
                <ProjectCardVisual theme={item.project.visualTheme} />
                <span className="project-open-chip" aria-hidden="true">
                  <ArrowUpRight size={13} />
                </span>
              </div>
              <div className="project-card-body">
                <h3>{item.title}</h3>
                <p>{item.subtitle}</p>
              </div>
            </div>
          );
        }

        if (item.kind === 'buoy') {
          return (
            <div
              key={item.id}
              ref={(el) => registerElement(item.id, el)}
              className={`phys-item phys-buoy ${isDragging ? 'is-dragging' : ''}`}
              role="button"
              tabIndex={0}
              aria-label="Contact Yahya El Gzouli"
              onPointerDown={(e) => handlePointerDown(item.id, e)}
              onPointerUp={(e) => handlePointerUp(item, e)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectBuoy();
                }
              }}
            >
              <div className="buoy-stripe buoy-stripe--top" aria-hidden="true" />
              <div className="buoy-center">
                <span className="buoy-title">{item.title}</span>
              </div>
              <div className="buoy-stripe buoy-stripe--bottom" aria-hidden="true" />
            </div>
          );
        }

        return (
          <div
            key={item.id}
            ref={(el) => registerElement(item.id, el)}
            className={`phys-item phys-skill-pill ${item.isHeavy ? 'is-heavy' : 'is-buoyant'} ${
              isDragging ? 'is-dragging' : ''
            }`}
          >
            <span className="pill-dot" aria-hidden="true" />
            <span className="pill-label">{item.title}</span>
          </div>
        );
      })}
    </div>
  );
};
