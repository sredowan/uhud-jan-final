import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useScrollProgress } from '../lib/motion';

// x and y are the centre of each room on the 2000 by 1500 drawing in /images/street/plan-tour.webp.
const STOPS = [
  { title: 'Step inside before it is built', size: '', text: 'This is a two-bedroom home at Uhud Hafeez Palace. Keep scrolling to walk through it, room by room.', x: 1020, y: 640, zoom: 1 },
  { title: 'Living room', size: '13 ft 7 in by 12 ft', text: 'The front door opens here, so guests are welcomed without walking through the rest of your home.', x: 1520, y: 340, zoom: 2.3 },
  { title: 'Dining', size: '10 ft by 12 ft', text: 'The centre of the home, drawn with a table for eight. There is room for family at iftar and on Eid.', x: 1085, y: 590, zoom: 2.3 },
  { title: 'Kitchen', size: '8 ft 2 in by 8 ft 1 in', text: 'A few steps from the table, with its own window.', x: 1180, y: 1000, zoom: 2.6 },
  { title: 'Main bedroom', size: '13 ft 9 in by 12 ft', text: 'It has its own bathroom, a built-in wardrobe and a private veranda.', x: 640, y: 900, zoom: 2.1 },
  { title: 'Second bedroom', size: '13 ft 9 in by 10 ft 8 in', text: 'Windows on two sides bring in light and a cross breeze.', x: 640, y: 400, zoom: 2.2 },
];

const PlanTour: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  useScrollProgress(ref, 'pin', p => setStep(Math.min(STOPS.length - 1, Math.floor(p * STOPS.length))));
  const stop = STOPS[step];

  return (
    <section ref={ref} aria-label="Floor plan tour" className="tour" style={{ height: `${STOPS.length * 75 + 40}vh` }}>
      <div className="tour-stage">
        <div className="tour-text">
          {STOPS.map((s, i) => (
            <div key={s.title} className={`tour-step ${i === step ? 'is-active' : ''}`} aria-hidden={i !== step}>
              <h2 className="display text-[clamp(2.2rem,4.2vw,4rem)] text-bottle">{s.title}</h2>
              {s.size && <p className="mt-2 text-xl font-semibold text-primary sm:text-2xl">{s.size}</p>}
              <p className="mt-3 max-w-md text-lg text-muted sm:text-xl">{s.text}</p>
              {i === STOPS.length - 1 && projectId && (
                <Link to={`/projects/${projectId}`} tabIndex={i === step ? 0 : -1} className="btn btn-primary mt-6">Compare both plans</Link>
              )}
            </div>
          ))}
        </div>
        <div className="tour-frame">
          <img
            src="/images/street/plan-tour.webp"
            alt="Floor plan of a two-bedroom apartment at Uhud Hafeez Palace, with the size of each room"
            style={{ transform: `scale(${stop.zoom}) translate(${50 - stop.x / 20}%, ${50 - stop.y / 15}%)` }}
          />
        </div>
      </div>
    </section>
  );
};

export default PlanTour;
