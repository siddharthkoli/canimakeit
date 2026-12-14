// Official 2027 office holiday calendar, per office location.
// These days are locked in the app (office closed). Saturday ones block Office marking; Sunday ones are ignored.

export interface Holiday {
  date: string // YYYY-MM-DD
  name: string
}

export type LocationId = 'pune' | 'chennai'

export const LOCATIONS: { id: LocationId; name: string }[] = [
  { id: 'pune', name: 'Pune' },
  { id: 'chennai', name: 'Chennai' },
]

export const DEFAULT_LOCATION: LocationId = 'pune'

export function isLocationId(v: unknown): v is LocationId {
  return LOCATIONS.some((l) => l.id === v)
}

export const HOLIDAYS_BY_LOCATION: Record<LocationId, Holiday[]> = {
  pune: [
    { date: '2027-01-01', name: "New Year's Day" },
    { date: '2027-01-26', name: 'Republic Day' },
    { date: '2027-03-10', name: 'Ramzan (Id-ul-Fitr)' },
    { date: '2027-03-23', name: 'Holi' },
    { date: '2027-03-26', name: 'Good Friday' },
    { date: '2027-04-15', name: 'Ram Navami' },
    { date: '2027-04-19', name: 'Mahavir Jayanti' },
    { date: '2027-05-01', name: 'May Day' },
    { date: '2027-05-17', name: 'Id-ul-Adha (Bakrid)' },
    { date: '2027-06-16', name: 'Muharram' },
    { date: '2027-08-15', name: 'Independence Day' },
    { date: '2027-10-02', name: 'Gandhi Jayanti' },
    { date: '2027-10-29', name: 'Diwali' },
  ],
  chennai: [
    { date: '2027-01-01', name: "New Year's Day" },
    { date: '2027-01-15', name: 'Pongal' },
    { date: '2027-01-26', name: 'Republic Day' },
    { date: '2027-03-10', name: 'Ramzan (Id-ul-Fitr)' },
    { date: '2027-03-26', name: 'Good Friday' },
    { date: '2027-04-15', name: 'Ram Navami' },
    { date: '2027-04-19', name: 'Mahavir Jayanti' },
    { date: '2027-05-01', name: 'May Day' },
    { date: '2027-05-17', name: 'Id-ul-Adha (Bakrid)' },
    { date: '2027-06-16', name: 'Muharram' },
    { date: '2027-08-15', name: 'Independence Day' },
    { date: '2027-10-02', name: 'Gandhi Jayanti' },
    { date: '2027-10-29', name: 'Diwali' },
  ],
}

export function holidaysFor(location: LocationId): Holiday[] {
  return HOLIDAYS_BY_LOCATION[location] ?? HOLIDAYS_BY_LOCATION[DEFAULT_LOCATION]
}

/** Default list (Pune), kept for callers that don't pass a location. */
export const HOLIDAYS: Holiday[] = HOLIDAYS_BY_LOCATION[DEFAULT_LOCATION]
