import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '../../components/ui/icons';
import { Vehicle } from '../../components/road/Vehicle';
import { DemoButton } from './DemoButton';
import { Drawing } from './Drawing';
import { Foreground, Shore } from './Foreground';
import { Overhead } from './Overhead';
import { Stretch } from './Stretch';
import { FoodStop, GhatStop, RouteStop, SakhaStop, StayStop, TripSummary } from './stops';
import type { Choices } from './stops';
import { useReading } from './reading';
import { useDrive } from './useDrive';
import './front.css';

/** The public page: one road from Mumbai to Nashik, driven by scrolling. */
export default function FrontPage() {
  const { page, car, trip } = useDrive();
  const arrived = useReading(({ km }) => km === 0);
  const [choices, setChoices] = useState<Choices>({ mode: '4W', plate: 'MH 12 AB 1234', stops: [], stay: '' });
  const onChoose = (change: Partial<Choices>) => setChoices((old) => ({ ...old, ...change }));

  return (
    <div className="front day">
      <Overhead />
      <main ref={page} className="front-road">
        {trip && <Drawing trip={trip} />}
        {trip && <Foreground trees={trip.trees} />}
        <div ref={car} className="front-car" aria-hidden="true">
          <Vehicle mode={choices.mode} heading="down" />
        </div>

        <section data-field="dawn" className="leg">
          <Shore />
          <Stretch road={[0.56, 0.72]} phone={[0.5, 0.94]} km={170} className="start">
            <h1 className="start-title" data-solid>Plan the road trip, then just drive.</h1>
            <div data-solid className="start-more on-dark">
              <p>TripSync is a trip planner for Indian roads. It works out the route, finds petrol, food and a place to stay, and guides you there.</p>
              <DemoButton className="btn btn-primary start-demo" />
              <p className="start-hint">Scroll to see how, on a drive to Nashik.</p>
            </div>
          </Stretch>
        </section>

        <RouteStop choices={choices} onChoose={onChoose} />
        <FoodStop choices={choices} onChoose={onChoose} />
        <GhatStop />
        <StayStop choices={choices} onChoose={onChoose} />
        <SakhaStop />

        <section className="leg dark on-dark" aria-labelledby="stop-end">
          <Stretch road={[0.5, 1.1]} phone={[0.5, 1.1]} className="arrival">
            <p className="arrival-name" lang="mr">नाशिक</p>
            <div className="arrival-lanes">
              <div>
                <h2 id="stop-end" className="leg-title">You’re in Nashik. That was the easy one.</h2>
                <TripSummary choices={choices} />
              </div>
              <div data-park data-km="0" data-road="0.5,1.1" data-road-phone="0.5,1.1" className="arrival-park" />
            </div>
            <Link to="/signup" className="start-line arrival-go">
              Start your own trip
              <ArrowRightIcon className="size-9 shrink-0" aria-hidden="true" />
            </Link>
          </Stretch>
        </section>
      </main>

      <footer className="front-foot dark on-dark">
        <p>A student project. Maps by Mappls, search and routes from OpenStreetMap contributors and OSRM. Distances on this page are approximate.</p>
        <a href="https://github.com/pushpam2404/Trip-Sync">Source on GitHub</a>
      </footer>
      <DemoButton className="phone-demo" quiet={arrived} />
    </div>
  );
}
