// PLACEHOLDER holiday list — replace with the official office holiday calendar.
// Holidays that fall on a Saturday or Sunday are ignored in all calculations and in the grid.

export interface Holiday {
  date: string // YYYY-MM-DD
  name: string
}

export const HOLIDAYS: Holiday[] = [
  { date: '2027-01-26', name: 'Republic Day' },
  { date: '2027-03-22', name: 'Holi' },
  { date: '2027-05-01', name: 'Maharashtra Day' },
  { date: '2027-08-15', name: 'Independence Day' },
  { date: '2027-10-02', name: 'Gandhi Jayanti' },
  { date: '2027-10-29', name: 'Diwali' },
  { date: '2027-12-25', name: 'Christmas' },
]
