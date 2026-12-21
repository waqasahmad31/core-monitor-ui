// Rows in the exact shape seen on the live Attendance Record page (21 Dec 2026), as rowsFromTable() returns them.
// Cells: Sr #, Date, Day, Time, Check In/Out, Actual hour(s), Salary hour(s), Extra hour(s)
function p(sr, date, day, time, io, actual, wfh) {
  return { cells: [String(sr), date, day, time, io, actual || '', actual || '', ''], wfh: !!wfh };
}
function note(sr, date, day, text) {
  return { cells: [String(sr), date, day, text], wfh: false }; // approved row: time columns merged
}

export const liveRows = [
  p(28, '12/16/2026', 'Wednesday', '11:02:00', 'In', '08:11:57'),
  p(29, '12/16/2026', 'Wednesday', '19:13:57', 'Out'),
  p(30, '12/17/2026', 'Thursday', '10:58:37', 'In', '08:20:41'),
  p(31, '12/17/2026', 'Thursday', '19:19:18', 'Out'),
  p(32, '12/18/2026', 'Friday', '11:09:45', 'In', '08:00:31'),
  p(33, '12/18/2026', 'Friday', '19:10:16', 'Out'),
  note(34, '12/19/2026', 'Saturday', 'Alternate Saturday - Approved [ Alternate Saturday ]'),
  p(35, '12/21/2026', 'Monday', '11:09:17', 'In'),
  { cells: ['', 'Total', '112:5 (112)', '112:5', '0'], wfh: false }
];

export const specialRows = [
  // short leave day: approved row plus a short session
  note(1, '12/10/2026', 'Thursday', 'Short Leave - Approved [ Short Hours ]'),
  p(2, '12/10/2026', 'Thursday', '14:00:12', 'In', '04:05:31'),
  p(3, '12/10/2026', 'Thursday', '18:05:43', 'Out'),
  // office in the morning, WFH (set-purple) after a break
  p(4, '12/15/2026', 'Tuesday', '10:00:00', 'In', '03:00:00'),
  p(5, '12/15/2026', 'Tuesday', '13:00:00', 'Out'),
  p(6, '12/15/2026', 'Tuesday', '14:00:00', 'In', '04:00:00', true),
  p(7, '12/15/2026', 'Tuesday', '18:00:00', 'Out', '', true),
  // night shift crossing midnight: In on the 16th, Out on the 17th at 02:10
  p(8, '12/16/2026', 'Wednesday', '20:00:00', 'In', '06:10:00'),
  p(9, '12/17/2026', 'Thursday', '02:10:00', 'Out'),
  // missing check-out
  p(10, '12/18/2026', 'Friday', '11:00:00', 'In'),
  // noise the parser must skip
  { cells: ['No Record Found.'], wfh: false },
  p(11, '12/18/2026', 'Friday', 'bad', 'In')
];
