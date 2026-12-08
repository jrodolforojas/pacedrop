export type RoutePoint = {
  id: 1 | 2 | 3;
  label: string;
  distance: string;
  x: number;
  y: number;
};

export const ROUTE_POINTS: RoutePoint[] = [
  { id: 1, label: "el punto 1", distance: "0.6 km", x: 36, y: 158 },
  { id: 2, label: "el punto 2", distance: "1.8 km", x: 140, y: 95 },
  { id: 3, label: "el punto 3", distance: "2.9 km", x: 236, y: 60 },
];

export const routePoint = (id: number) =>
  ROUTE_POINTS.find((point) => point.id === id) ?? ROUTE_POINTS[1];
