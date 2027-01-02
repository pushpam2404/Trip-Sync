import { useCallback, useEffect, useRef, useState } from 'react';
import { stopSteps } from '../components/map/driveSteps';
import { NOT_STARTED, advance, measureTrack, nextStep, shouldReroute, stopsAhead } from '../components/map/progress';
import type { Fix, Progress, Reroute, Track } from '../components/map/progress';
import { getDirections } from '../services/mapService';
import type { RouteResult } from '../services/mapService';
import type { WaypointStop } from '../types';

export interface DrivePlan {
  route: RouteResult;
  track: Track;
  /** The trip's starting place when this route was worked out. */
  origin: string;
  /** The stops this route goes through. */
  stops: Array<WaypointStop>;
  /** Every stop asked for when it was worked out, which lags behind the list while a new route loads. */
  asked: Array<WaypointStop>;
  /** Driven before this route began, when it was worked out on the road. */
  before: { distance: number; duration: number } | null;
}

/** The route, how far along it the driver is, and new routes from the road when stops change or a turn is missed. */
export function useDriveRoute(origin: string, destination: string, waypoints: Array<WaypointStop>, fix: Fix | null) {
  const [plan, setPlan] = useState<DrivePlan | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress>(NOT_STARTED);
  const [request, setRequest] = useState(0);
  const now = useRef<{ plan: DrivePlan | null; progress: Progress; fix: Fix | null; passed: Set<WaypointStop>; driving: boolean; loading: boolean; last: Reroute | null }>({
    plan: null, progress: NOT_STARTED, fix: null, passed: new Set(), driving: false, loading: false, last: null,
  });

  useEffect(() => {
    let cancelled = false;
    const drive = now.current;
    const { plan: old, progress: { along }, driving, fix: here, passed } = drive;
    const stops = waypoints.filter((stop) => !passed.has(stop));
    const fromHere = driving && here !== null;
    const edited = old === null || old.asked !== waypoints;

    // Taking a stop you have already passed off the list changes nothing ahead.
    if (old && edited && stops.length === old.stops.filter((stop) => !passed.has(stop)).length && stops.every((stop) => old.stops.includes(stop))) {
      drive.plan = { ...old, asked: waypoints };
      setPlan(drive.plan);
      setRouteError(null);
      return;
    }

    drive.loading = true;
    if (edited) { setRouteError(null); }
    void getDirections(fromHere ? here : origin, destination, stops).then((route) => {
      if (cancelled) { return; }
      drive.loading = false;
      if (!route) {
        // A new route after a missed turn is a bonus. If it does not come, the old directions stay.
        if (edited || !fromHere) { setRouteError('Couldn’t find a route between these places. Check the names and try again.'); }
        return;
      }
      const share = old && along !== null ? along / Math.max(1, old.track.along.at(-1) ?? 1) : 0;
      const before = fromHere && old
        ? { distance: (old.before?.distance ?? 0) + old.route.distance * share, duration: (old.before?.duration ?? 0) + old.route.duration * share }
        : null;
      drive.plan = { route, track: measureTrack(route), origin, stops, asked: waypoints, before };
      drive.progress = NOT_STARTED;
      setPlan(drive.plan);
      setProgress(NOT_STARTED);
      setRouteError(null);
    });
    return () => {
      cancelled = true;
      drive.loading = false;
    };
  }, [origin, destination, waypoints, request]);

  useEffect(() => {
    now.current.fix = fix;
    if (!plan || !fix) { return; }
    const next = advance(now.current.progress, plan.track, fix);
    now.current.progress = next;
    setProgress(next);
    if (next.along !== null) {
      now.current.driving = true;
      const stopAt = stopSteps(plan.route, plan.stops.length).map((step) => plan.track.stepAt[step]);
      const ahead = stopsAhead(plan.stops, stopAt, next.along, fix);
      for (const stop of plan.stops) { if (!ahead.includes(stop)) { now.current.passed.add(stop); } }
    }

    if (now.current.driving && !now.current.loading && shouldReroute(next.astray, fix, now.current.last, Date.now())) {
      now.current.last = { at: Date.now(), from: fix };
      setRequest((n) => n + 1);
    }
  }, [plan, fix]);

  const retry = useCallback(() => setRequest((n) => n + 1), []);
  const along = progress.along ?? 0;
  return { plan, routeError, retry, progress, stepIndex: plan ? nextStep(plan.track, along) : 0 };
}
