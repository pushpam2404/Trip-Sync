/** What TripSync does, shown at the town where you would need it. Sample data, no network calls. */
import { useState } from 'react';
import { Plate } from '../../components/ui/Plate';
import { RouteLine } from '../../components/ui/RouteLine';
import { TurnOff } from '../../components/road/TurnOff';
import { ArrowRightIcon, BikeIcon, CarIcon, CheckIcon, PlusIcon, TurnLeftIcon, TurnRightIcon } from '../../components/ui/icons';
import { RailBridge, Ridge } from './Foreground';
import { Stretch, Town } from './Stretch';
import { useReading } from './reading';

export interface Choices {
  mode: '4W' | '2W';
  plate: string;
  stops: Array<string>;
  stay: string;
}

interface StopProps {
  choices: Choices;
  onChoose: (change: Partial<Choices>) => void;
}

const MODES = [
  { mode: '4W', label: 'Car', icon: CarIcon },
  { mode: '2W', label: 'Bike', icon: BikeIcon },
] as const;

export function RouteStop({ choices, onChoose }: StopProps) {
  return (
    <section data-field="morning" className="leg" aria-labelledby="stop-route">
      <Town name="Thane" road={[0.5, 0.36]} km={145} />
      <Stretch road={[0.5, 0.36]} className="route-stop">
        <div data-solid className="parcel">
          <h2 id="stop-route" className="leg-title">Enter your route and vehicle</h2>
          <p className="leg-text">You can also pick train or walking. Your number plate is saved for next time.</p>
        </div>
        <div data-solid className="paper">
          <RouteLine from="Mumbai" to="Nashik" />
          <div className="mt-5 grid grid-cols-2 gap-3" role="group" aria-label="Vehicle on this page">
            {MODES.map(({ mode, label, icon: Icon }) => (
              <button key={mode} type="button" className="mode-tile" aria-pressed={choices.mode === mode} onClick={() => onChoose({ mode })}>
                <Icon className="size-7" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
          <label htmlFor="front-plate" className="field-label mt-5">Number plate</label>
          <input
            id="front-plate"
            className="input uppercase"
            value={choices.plate}
            maxLength={13}
            autoComplete="off"
            onChange={(event) => onChoose({ plate: event.target.value.toUpperCase() })}
          />
          <p className="field-hint">Nothing you change on this page is saved.</p>
        </div>
      </Stretch>
    </section>
  );
}

const NEARBY = [
  { kind: 'Petrol', places: [['Highway petrol pump', '1.2 km'], ['Pump before the ghat', '6.5 km']] },
  { kind: 'Food', places: [['Truckers’ dhaba', '800 m'], ['Vada pav and chai stall', '2.1 km']] },
  { kind: 'ATM', places: [['ATM by the bus stand', '1.6 km']] },
  { kind: 'EV charging', places: [['Food court charger', '3.4 km']] },
] as const;

export function FoodStop({ choices, onChoose }: StopProps) {
  const [open, setOpen] = useState<string>('Food');
  return (
    <section data-field="noon" className="leg" aria-labelledby="stop-food">
      <Town name="Shahapur" road={[0.2, 0.34]} km={95} />
      <Stretch road={[0.2, 0.34]} className="food-stop">
        <div data-solid className="food-intro">
          <h2 id="stop-food" className="leg-title">Find petrol, food or an ATM nearby</h2>
          <p className="leg-text">Tap Add stop during a trip to see the closest ones.</p>
        </div>
        <ul className="turnoffs food-turnoffs" data-solid>
          {NEARBY.map(({ kind, places }) => (
            <li key={kind}>
              <TurnOff to={kind} aria-expanded={open === kind} onClick={() => setOpen(open === kind ? '' : kind)} />
              {open === kind && (
                <ul className="food-places rows">
                  {places.map(([name, away]) => {
                    const added = choices.stops.includes(name);
                    return (
                      <li key={name} className="flex items-center gap-4 py-2.5">
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{name}</span>
                          <span className="tnum block text-sm">{away}</span>
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          aria-pressed={added}
                          aria-label={`${added ? 'Remove' : 'Add'} ${name}`}
                          onClick={() => onChoose({ stops: added ? choices.stops.filter((stop) => stop !== name) : [...choices.stops, name] })}
                        >
                          {added ? <CheckIcon className="size-4" aria-hidden="true" /> : <PlusIcon className="size-4" aria-hidden="true" />}
                          {added ? 'Added' : 'Add'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ul>
        <p className="leg-note food-note">These are sample places.</p>
      </Stretch>
    </section>
  );
}

const HAIRPINS = ['right', 'left', 'right', 'left', 'right'] as const;
const TURN_ICONS = { left: TurnLeftIcon, right: TurnRightIcon };

function Hairpins() {
  const turned = useReading((reading) => reading.turned);
  const turning = useReading(({ bend }) => bend !== null);
  return (
    <ol className="hairpins">
      {HAIRPINS.map((turn, i) => {
        const Icon = TURN_ICONS[turn];
        return (
          <li key={i} data-now={turning && turned === i} data-past={i < turned}>
            <Icon className="size-8 shrink-0" aria-hidden="true" />
            <span>Hairpin {turn}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function GhatStop() {
  return (
    <section data-field="ghat" className="leg dark ghat" aria-labelledby="stop-ghat">
      <Town name="Kasara" road={[0.5, 0.3]} km={64} />
      <RailBridge />
      <div className="ghat-climb">
        <div className="ghat-words parcel" data-solid="column" data-road-phone="0.085,0.17">
          <h2 id="stop-ghat" className="leg-title"><span className="whitespace-nowrap">Turn-by-turn</span> directions</h2>
          <p className="leg-text">If the map doesn’t load, you still get all the turns as a list.</p>
          <Hairpins />
        </div>
        <div
          className="ghat-road"
          data-road="0.5,0.1"
          data-road-phone="0.5,0.17"
          data-bends="0.5,0.86,0.42,0.9,0.4,0.88,0.7"
          data-bends-phone="0.085,0.84,0.16,0.84,0.16,0.84,0.4"
        />
      </div>
      <Ridge />
    </section>
  );
}

const STAYS = ['Hill View Lodge', 'Station Road Hotel', 'Lakeside Homestay'];

export function StayStop({ choices, onChoose }: StopProps) {
  return (
    <section data-field="dusk" className="leg dark" aria-labelledby="stop-stay">
      <Town name="Igatpuri" road={[0.76, 0.4]} km={46} />
      <Stretch road={[0.76, 0.4]} className="stay-stop">
        <div data-solid className="parcel">
          <h2 id="stop-stay" className="leg-title">Find a place to stay</h2>
          <ul className="stay-list" aria-label="Sample stays">
            {STAYS.map((name) => (
              <li key={name}>
                <button type="button" className="stay" aria-pressed={choices.stay === name} onClick={() => onChoose({ stay: choices.stay === name ? '' : name })}>
                  <span>{name}</span>
                  {choices.stay === name && <CheckIcon className="size-8 shrink-0" aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
          <p className="leg-text">These three are made up. The planner finds real ones near your destination, and places to visit from there.</p>
        </div>
      </Stretch>
    </section>
  );
}

// Real replies from the live model, trimmed of greetings and sign-offs.
const CHATS = [
  {
    ask: 'From Nashik to Sula Vineyards',
    reply: 'A vineyard trip sounds lovely and relaxing. The drive from Nashik city out to the vineyards is short and scenic, usually taking around thirty to forty minutes depending on traffic. Enjoy the rolling green hills along Gangapur Road. Tap Add stop on your TripSync navigation screen for local spots nearby.',
    route: true,
  },
  {
    ask: 'Any good dhaba for dinner?',
    reply: 'Nothing beats a hot meal at a roadside dhaba on an Indian highway! Look out for places buzzing with trucks, as they always serve fresh, tasty food. Try local dal tadka, fresh tandoori rotis, and paneer bhurji. Since I cannot check live spots, just tap Add stop on your TripSync navigation screen to find great dhabas nearby!',
    route: false,
  },
  {
    ask: 'Will there be fog?',
    reply: 'I cannot check live weather or fog conditions right now. Depending on the winter season, early mornings and late nights on Indian highways can get quite foggy, especially through the northern plains. Drive slow, use your fog lamps, and keep a safe distance from other vehicles.',
    route: false,
  },
];

export function SakhaStop() {
  const [chat, setChat] = useState(CHATS[0]);
  return (
    <section data-field="night" className="leg dark" aria-labelledby="stop-sakha">
      <Stretch road={[0.6, 0.6]} className="sakha-stop">
        <div className="sakha-words parcel" data-solid>
          <h2 id="stop-sakha" className="leg-title">Ask Sakha, the chat assistant</h2>
          <p className="leg-text">Tell it where you’re going and it sets up the route.</p>
          <ul className="sakha-asks" aria-label="Ask Sakha">
            {CHATS.map((c) => (
              <li key={c.ask}>
                <button type="button" aria-pressed={chat === c} onClick={() => setChat(c)}>
                  {c.ask}
                  <ArrowRightIcon className="size-5 shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <p className="leg-note">On the live site Sakha runs on fixed rules, without an AI model. These are its real replies.</p>
        </div>
        <div className="sakha-chat" data-solid aria-live="polite">
          <p className="bubble bubble-you">{chat.ask}</p>
          <div className="bubble">
            <p>{chat.reply}</p>
            {chat.route && <div className="mt-4 border-t border-line pt-4"><RouteLine from="Nashik" to="Sula Vineyards" /></div>}
          </div>
        </div>
      </Stretch>
    </section>
  );
}

export function TripSummary({ choices }: { choices: Choices }) {
  const lines = [
    'About 170 km',
    choices.stops.length > 0 ? choices.stops.join(', ') : 'No stops added',
    choices.stay ? `Staying at ${choices.stay}` : 'No stay picked',
  ];
  return (
    <div className="arrival-facts">
      {choices.plate.trim() && <Plate reg={choices.plate.trim()} />}
      <ul>{lines.map((line) => <li key={line}>{line}</li>)}</ul>
    </div>
  );
}
